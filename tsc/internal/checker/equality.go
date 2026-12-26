package checker

import (
	"fmt"
	"maps"
	"math"
	"slices"
	"strconv"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
	"github.com/microsoft/TypeScript/tsc/internal/diagnostics"
	"github.com/microsoft/TypeScript/tsc/internal/jsnum"
	"github.com/microsoft/TypeScript/tsc/internal/printer"
	"github.com/microsoft/TypeScript/tsc/internal/scanner"
)

// In ts-static, `===` compares contents. A value has exactly the properties of its type, so the runtime can compare two values
// without knowing their types. This file decides which comparisons are errors, and which need more than JavaScript's `===`.
//
// The types matter at runtime only for numbers. A literal type widens as in an assignment, so `3` equals the `double` and the
// `decimal` with this value. Other values of different number types are different. Whether a value comes from a literal type is
// known for each place in a type: a `bigint` does if this side of the comparison has `bigint` literals there, but not `bigint`.
//
// comparer compares the types, which gives a graph that contains itself for recursive types. comparisonPlanner then finds out
// what to emit. All pairs of members of two unions share one comparison, because the runtime doesn't know which of them it
// compares. If one pair needs a literal to widen and another doesn't allow it, a property such as `kind` has to tell them apart.

// A comparison describes two types whose values are compared with `===`.
type comparison struct {
	possible  bool // Two values can be equal
	different [2]*Type
	function  bool  // Both sides can have a function at the same place
	generic   *Type // The type parameter that can stand for a type with functions
	literals  [2]literalComparisons
	kinds     [2]numberKinds
	objects   bool          // Both sides can be an object
	doubles   bool          // Both sides can be `NaN`
	simple    bool          // JavaScript's `==` is right for the values that can be equal
	endless   bool          // The types contain ever larger types, so not all parts are known
	members   []*memberPair // All pairs of members, which decide whether values can be equal
	pairs     []*memberPair // Those that can both be objects, whose contents are compared
}

// A memberPair describes two members of the types in a comparison.
type memberPair struct {
	possible  bool // Two values can be equal, see settle
	never     bool // They can't, whatever the parts are
	different [2]*Type
	function  bool
	generic   *Type
	endless   bool
	parts     map[string]*comparison
	rest      *comparison   // For the elements of an array and the values of a dictionary
	uses      []*comparison // All parts
	required  []*comparison // The parts that both values have
	last      []*comparison // Elements after a rest element, which both values have
	blockers  []*comparison // The parts that both values have and that are never equal
	left      *Type
	right     *Type
	// Compares the constraints instead, if a member is a type parameter. The parameters are for errors about functions.
	constraint *comparison
	parameters []*Type
	// Both values can have either type, so their numbers are compared as those of one type.
	isShared bool
	// One of the members is a constraint. Its undeclared properties are known only as far as the other one declares them.
	isOpen bool
	// Both are, or their contents aren't known at all.
	isOpaque bool
	// One of them is a mapped type over the keys of a type parameter, and literals in the types could widen.
	mayWiden bool
}

// The comparisons of the `bigint` and `double` values of one side with other types of numbers.
type literalComparisons struct {
	bigints, doubles literalComparison
}

// widens reports whether a literal widens, at least for some members or type arguments.
func (l literalComparisons) widens() bool {
	return max(l.bigints, l.doubles) >= literalComparisonLoose
}

func (l literalComparisons) isStrict() bool {
	return l.bigints == literalComparisonStrict || l.doubles == literalComparisonStrict
}

// A literalComparison says whether numbers of one side equal those of another type on the other side.
type literalComparison int32

const (
	literalComparisonNone   literalComparison = iota // The other side has no such number
	literalComparisonStrict                          // They are different
	literalComparisonLoose                           // They come from literals, which widen
	literalComparisonBoth                            // It depends on the members of a union
	literalComparisonOpen                            // It depends on a type argument
)

func (l literalComparison) merge(other literalComparison) literalComparison {
	if l == literalComparisonNone || l == other {
		return other
	}
	if other == literalComparisonNone {
		return l
	}
	return literalComparisonBoth
}

// The numbers that a type can have.
type numberKinds struct {
	double, bigint, decimal bool // Any number of this type
	unknown                 bool // A type parameter can stand for any type
	fixedBigInt             bool // It is `bigint` or `double` for every type argument
	fixedDouble             bool
	varies                  bool // It is part of a constraint, so the type argument can have fewer of these numbers, or only literals
	parameters              []*Type
	literals                []*Type
	others                  bool // Values that are neither numbers nor `null` or `undefined`
	null, undefined         bool
}

func (c *Checker) getNumberKinds(t *Type) numberKinds {
	p := &conversionPlanner{c: c}
	var kinds numberKinds
	var add func(t *Type)
	add = func(t *Type) {
		for _, t := range t.Distributed() {
			switch {
			case t.flags&TypeFlagsAnyOrUnknown != 0:
				kinds.unknown, kinds.fixedBigInt, kinds.fixedDouble = true, true, true
			case t.flags&(TypeFlagsBigIntLiteral|TypeFlagsNumberLiteral) != 0:
				kinds.literals = append(kinds.literals, c.getRegularTypeOfLiteralType(t))
			case t.flags&TypeFlagsNumberLike != 0:
				kinds.double, kinds.fixedDouble = true, true
			case t.flags&TypeFlagsBigIntLike != 0:
				kinds.bigint, kinds.fixedBigInt = true, true
			case t.flags&TypeFlagsNull != 0:
				kinds.null = true
			case t.flags&TypeFlagsVoidLike != 0:
				kinds.undefined = true
			case c.isDecimal(t):
				kinds.decimal = true
			case t.flags&TypeFlagsInstantiable != 0 && t.flags&TypeFlagsStringLike == 0:
				constraint := p.constraintOf(t)
				if base := c.getBaseConstraintOfType(t); constraint == t && base != nil {
					constraint = base
				}
				if constraint == t || constraint.flags&TypeFlagsIndex != 0 || t.flags&TypeFlagsIndex != 0 {
					// Among them are the keys of a record, which are always texts.
					kinds.others = true
					continue
				}
				own := c.getNumberKindsOfConstraint(constraint)
				own.varies = false
				if own.hasNumber() {
					own.parameters = []*Type{c.getTypeBeforeTests(t)}
				}
				kinds = kinds.merge(own)
			default:
				kinds.others = true
			}
		}
	}
	add(t)
	// Next to `double`, a `1.0` is nothing special, so `1.0 | double` has the same numbers as `double`.
	kinds.literals = core.Filter(kinds.literals, func(t *Type) bool {
		return !(kinds.double && kinds.fixedDouble && t.flags&TypeFlagsNumberLiteral != 0 || kinds.bigint && kinds.fixedBigInt && t.flags&TypeFlagsBigIntLiteral != 0)
	})
	return kinds
}

// getNumberKindsOfConstraint returns the numbers of a type that is only a constraint. The type argument can have literals instead,
// which count as literals in `===`.
func (c *Checker) getNumberKindsOfConstraint(constraint *Type) numberKinds {
	k := c.getNumberKinds(constraint)
	k.fixedBigInt, k.fixedDouble, k.varies = false, false, k.hasNumber()
	return k
}

// getTypeBeforeTests returns `T` for `Unmatched<T, undefined>` and `T & {}`. Tests that say nothing about numbers and leave out
// whole members of a union don't change how the other members are compared.
func (c *Checker) getTypeBeforeTests(t *Type) *Type {
	for {
		switch {
		case c.isUnmatchedType(t) && everyType(t.AsConditionalType().extendsType, func(t *Type) bool {
			return t.flags&(TypeFlagsStringLike|TypeFlagsBooleanLike|TypeFlagsNullable|TypeFlagsVoidLike) != 0
		}):
			t = t.AsConditionalType().checkType
		case t.flags&TypeFlagsIntersection != 0:
			others := core.Filter(t.Types(), func(t *Type) bool { return !c.IsEmptyAnonymousObjectType(t) })
			if len(others) != 1 {
				return t
			}
			t = others[0]
		default:
			return t
		}
	}
}

func (k numberKinds) merge(other numberKinds) numberKinds {
	k.double = k.double || other.double
	k.bigint = k.bigint || other.bigint
	k.decimal = k.decimal || other.decimal
	k.unknown = k.unknown || other.unknown
	k.others = k.others || other.others
	k.null = k.null || other.null
	k.undefined = k.undefined || other.undefined
	k.fixedBigInt = k.fixedBigInt || other.fixedBigInt
	k.fixedDouble = k.fixedDouble || other.fixedDouble
	k.varies = k.varies || other.varies
	k.parameters = slices.Clip(k.parameters)
	for _, parameter := range other.parameters {
		k.parameters = core.AppendIfUnique(k.parameters, parameter)
	}
	k.literals = slices.Clip(k.literals)
	for _, literal := range other.literals {
		k.literals = core.AppendIfUnique(k.literals, literal)
	}
	return k
}

func (k *numberKinds) hasLiteral(flags TypeFlags) bool {
	return core.Some(k.literals, func(t *Type) bool { return t.flags&flags != 0 })
}

func (k *numberKinds) hasDouble() bool {
	return k.double || k.unknown || k.hasLiteral(TypeFlagsNumberLiteral)
}

func (k *numberKinds) hasBigInt() bool {
	return k.bigint || k.unknown || k.hasLiteral(TypeFlagsBigIntLiteral)
}

func (k *numberKinds) hasDecimal() bool {
	return k.decimal || k.unknown
}

// isDecimal reports whether all numbers are decimals.
func (k *numberKinds) isDecimal() bool {
	return k.decimal && len(k.literals) == 0 && !k.double && !k.bigint && !k.unknown
}

// hasNumber reports whether a value can be a number.
func (k *numberKinds) hasNumber() bool {
	return k.hasBigInt() || k.hasDouble() || k.decimal
}

func (k *numberKinds) hasSameNumbers(other *numberKinds) bool {
	isSame := func(a []*Type, b []*Type) bool {
		return len(a) == len(b) && core.Every(a, func(t *Type) bool { return slices.Contains(b, t) })
	}
	return k.double == other.double && k.bigint == other.bigint && k.decimal == other.decimal && k.unknown == other.unknown &&
		isSame(k.literals, other.literals) && isSame(k.parameters, other.parameters)
}

// isOpen reports whether the numbers depend on a type argument.
func (k *numberKinds) isOpen() bool {
	return k.varies || len(k.parameters) != 0
}

// mayWidenBigInt reports whether some `bigint` equals a number of another type on the other side if it comes from a literal.
func (c *Checker) mayWidenBigInt(kinds *numberKinds, other *numberKinds) bool {
	isAny := kinds.bigint || kinds.unknown
	if other.hasDecimal() {
		return kinds.hasBigInt()
	}
	hasDouble := func(value func(double jsnum.Number) bool) bool {
		return other.double || other.unknown || core.Some(other.literals, func(t *Type) bool {
			return t.flags&TypeFlagsNumberLiteral != 0 && value(getNumberLiteralValue(t))
		})
	}
	return isAny && hasDouble(func(value jsnum.Number) bool { return value.Remainder(1) == 0 }) ||
		core.Some(kinds.literals, func(t *Type) bool {
			if t.flags&TypeFlagsBigIntLiteral == 0 {
				return false
			}
			double := c.getDoubleOfBigInt(t)
			return double != nil && hasDouble(func(value jsnum.Number) bool { return value == getNumberLiteralValue(double) })
		})
}

// compareLiterals decides how the numbers of one side are compared with those of the other side that have another type. Literals
// in a type argument count as literals.
func (c *Checker) compareLiterals(kinds *numberKinds, other *numberKinds) literalComparisons {
	var result literalComparisons
	// The same type parameters stand for the same types, but two constraints can stand for different ones.
	isSame := kinds.hasSameNumbers(other) && !kinds.varies && !other.varies
	mayBeSame := isSame || kinds.isOpen() || other.isOpen()
	decide := func(isFixed bool, isAny bool, mayWiden bool, isDifferentIfSame bool) literalComparison {
		isStrict := isSame || isFixed || isAny || mayBeSame && isDifferentIfSame
		isLoose := mayWiden && !isSame && !isFixed
		switch {
		case isStrict && isLoose:
			return literalComparisonOpen
		case isStrict:
			return literalComparisonStrict
		case isLoose:
			return literalComparisonLoose
		}
		return literalComparisonNone
	}
	if kinds.hasBigInt() && (other.hasDouble() || other.hasDecimal()) {
		// Nothing widens if both sides have the same numbers. This only matters if they have equal ones of different types.
		isDifferentIfSame := other.hasBigInt() && c.mayWidenBigInt(kinds, kinds) && c.mayWidenBigInt(other, other)
		result.bigints = decide(kinds.fixedBigInt, kinds.bigint || kinds.unknown, c.mayWidenBigInt(kinds, other), isDifferentIfSame)
	}
	if kinds.hasDouble() && other.hasDecimal() {
		result.doubles = decide(kinds.fixedDouble, kinds.double || kinds.unknown, true /*mayWiden*/, kinds.hasDecimal() && other.hasDouble())
		if result.doubles == literalComparisonLoose && kinds.isOpen() && len(kinds.literals) > 1 && core.Some(kinds.literals, isInexactLiteral) {
			// The type argument can tell which literal was written, see planLiterals.
			result.doubles = literalComparisonOpen
		}
	}
	return result
}

// mayWidenTo reports whether a literal on the first side can equal a number of another type on the other side.
func (c *Checker) mayWidenTo(kinds *numberKinds, other *numberKinds) bool {
	return c.mayWidenBigInt(kinds, other) || kinds.hasDouble() && other.hasDecimal()
}

// mayWiden reports whether a literal on one side can equal a number of another type on the other side, for some type arguments.
func (c *Checker) mayWiden(left *numberKinds, right *numberKinds) bool {
	return c.compareLiterals(left, right).widens() || c.compareLiterals(right, left).widens()
}

// isInexactLiteral reports whether a literal is a `double` that differs from the `decimal` with the same digits.
func isInexactLiteral(t *Type) bool {
	return t.flags&TypeFlagsNumberLiteral != 0 && t.AsLiteralType().exactNumber != ""
}

// getComparedType returns the type to which one operand of `===` is converted. A literal becomes a `double` or `decimal` if
// this is the only type of number that the other operand can have, and all its own numbers are literals.
func (c *Checker) getComparedType(t *Type, other *Type) *Type {
	if !c.static || !c.maybeTypeOfKind(t, TypeFlagsBigIntLiteral|TypeFlagsNumberLiteral) {
		return t
	}
	if own := c.getNumberKinds(t); own.double || own.bigint || own.decimal || own.unknown || own.isOpen() {
		// The conversion could make another member of the literal. The comparison widens it instead.
		return t
	}
	kinds := c.getNumberKinds(other)
	return c.mapType(t, func(t *Type) *Type {
		isBigInt := t.flags&TypeFlagsBigIntLiteral != 0
		switch {
		case !isBigInt && t.flags&TypeFlagsNumberLiteral == 0, isBigInt && kinds.hasBigInt():
			return t
		case kinds.hasDouble():
			if isBigInt && !kinds.hasDecimal() {
				if double := c.getDoubleOfBigInt(t); double != nil {
					return double
				}
			}
		case kinds.isDecimal() && c.hasDecimal(t):
			return core.Find(c.getBaseConstraintOrType(other).Distributed(), c.isDecimal)
		}
		return t
	})
}

// A comparedSide says how to read a type on one side of a comparison.
type comparedSide struct {
	// It is the constraint of a type parameter, whose type argument can declare more properties.
	isConstraint bool
	// The values contain no function, because of `Data`.
	isData bool
}

type comparisonPair struct {
	left, right         *Type
	leftSide, rightSide comparedSide
}

type comparer struct {
	c           *Checker
	p           *conversionPlanner
	pairs       map[comparisonPair]*comparison
	comparisons []*comparison
	depth       int
}

// getComparison describes the comparison of the operands of `===`, whose types getComparedType has converted.
func (c *Checker) getComparison(left *Type, right *Type) *comparison {
	r := &comparer{c: c, p: &conversionPlanner{c: c}, pairs: make(map[comparisonPair]*comparison)}
	result := r.compare(left, comparedSide{}, right, comparedSide{})
	r.settle()
	return result
}

func (r *comparer) compare(left *Type, leftSide comparedSide, right *Type, rightSide comparedSide) *comparison {
	c := r.c
	left, right = r.p.normalize(left), r.p.normalize(right)
	key := comparisonPair{left, right, leftSide, rightSide}
	if result := r.pairs[key]; result != nil {
		return result
	}
	result := &comparison{}
	r.pairs[key] = result
	r.comparisons = append(r.comparisons, result)
	if r.depth >= maxConversionDepth || len(r.pairs) > maxConversionPlans {
		result.endless = true
		return result
	}
	r.depth++
	defer func() { r.depth-- }()

	leftKinds, rightKinds := r.getKinds(left, leftSide), r.getKinds(right, rightSide)
	result.kinds = [2]numberKinds{leftKinds, rightKinds}
	result.literals = [2]literalComparisons{c.compareLiterals(&leftKinds, &rightKinds), c.compareLiterals(&rightKinds, &leftKinds)}
	result.doubles = (leftKinds.double || leftKinds.unknown) && (rightKinds.double || rightKinds.unknown)
	result.simple = !leftKinds.others && !rightKinds.others && !leftKinds.unknown && !rightKinds.unknown && !leftKinds.decimal && !rightKinds.decimal &&
		!(leftKinds.null && rightKinds.undefined) && !(leftKinds.undefined && rightKinds.null)
	leftMembers, rightMembers := left.Distributed(), right.Distributed()
	for _, l := range leftMembers {
		for _, m := range rightMembers {
			pair := r.compareMembers(l, leftSide, m, rightSide)
			result.members = append(result.members, pair)
			isObject := r.mayBeObject(l) && r.mayBeObject(m)
			result.objects = result.objects || isObject
			if !isObject || l == m && left == right && r.depth == 1 {
				continue
			}
			if l == m && !leftSide.isConstraint && !rightSide.isConstraint {
				// So far, only its functions were looked for.
				if c.dataTypes[l].grows {
					// No literal widens in it, so its contents only matter next to those of other members.
					pair = &memberPair{endless: true}
				} else {
					pair = r.compareContents(l, leftSide, m, rightSide)
				}
			}
			pair.left, pair.right = l, m
			pair.isShared = slices.Contains(rightMembers, l) && slices.Contains(leftMembers, m)
			pair.isOpen = leftSide.isConstraint || rightSide.isConstraint
			pair.isOpaque = pair.isOpaque || leftSide.isConstraint && rightSide.isConstraint || pair.constraint == nil && (r.isOpenMember(l) || r.isOpenMember(m))
			result.pairs = append(result.pairs, pair)
		}
	}
	return result
}

func (r *comparer) getKinds(t *Type, side comparedSide) numberKinds {
	if side.isConstraint {
		return r.c.getNumberKindsOfConstraint(t)
	}
	return r.c.getNumberKinds(t)
}

// settle decides which values can be equal after all types were compared. Values are finite, so two recursive types only have
// equal values if some of them are equal without looking at the types again. That's why this starts with "never equal".
func (r *comparer) settle() {
	isPossible := func(part *comparison) bool { return part.possible }
	mayBeEqual := func(pair *memberPair) bool {
		return !pair.never && core.Every(pair.required, isPossible) && core.Every(pair.last, isPossible) && (pair.constraint == nil || pair.constraint.possible)
	}
	repeat := func(update func(result *comparison) bool) {
		for changed := true; changed; {
			changed = false
			for _, result := range slices.Backward(r.comparisons) {
				changed = update(result) || changed
			}
		}
	}
	repeat(func(result *comparison) bool {
		if result.possible || !result.endless && !core.Some(result.members, mayBeEqual) {
			return false
		}
		result.possible = true
		return true
	})
	for _, result := range slices.Backward(r.comparisons) {
		for _, pairs := range [][]*memberPair{result.members, result.pairs} {
			for _, pair := range pairs {
				pair.possible = mayBeEqual(pair)
				pair.blockers = core.Filter(pair.required, func(part *comparison) bool { return !part.possible })
				if pair.constraint != nil && !pair.possible {
					pair.different = pair.constraint.different
				}
				if result.different[0] == nil {
					result.different = pair.different
				}
			}
		}
	}
	// Parts of values that are never equal aren't compared, so their functions don't matter.
	repeat(func(result *comparison) bool {
		before := [3]bool{result.function, result.endless, result.generic != nil}
		for _, pair := range result.members {
			if !pair.possible {
				continue
			}
			r.findFunctions(pair)
			result.function = result.function || pair.function
			result.endless = result.endless || pair.endless
			result.generic = core.OrElse(result.generic, pair.generic)
		}
		for _, pair := range result.pairs {
			if pair.possible {
				r.findFunctions(pair)
			}
		}
		return before != [3]bool{result.function, result.endless, result.generic != nil}
	})
}

// findFunctions adds what is known about the parts of two members.
func (r *comparer) findFunctions(pair *memberPair) {
	for _, part := range pair.uses {
		if part.possible {
			pair.function = pair.function || part.function
			pair.endless = pair.endless || part.endless
			pair.generic = core.OrElse(pair.generic, part.generic)
		}
	}
	if constraint := pair.constraint; constraint != nil {
		pair.endless = pair.endless || constraint.endless
		pair.generic = core.OrElse(pair.generic, constraint.generic)
		if constraint.function && pair.generic == nil && !pair.function {
			r.requireDataOfParameters(pair)
		}
	}
}

func (r *comparer) mayBeObject(t *Type) bool {
	return !everyType(r.p.constraintOf(t), isPrimitiveConversionType)
}

func (c *Checker) isNumericLiteral(t *Type) bool {
	return t.flags&(TypeFlagsBigIntLiteral|TypeFlagsNumberLiteral) != 0
}

// isOpenMember reports whether a type depends on a type parameter, except for a tuple that contains `...T`, whose elements are
// compared like those of other tuples.
func (r *comparer) isOpenMember(t *Type) bool {
	return r.p.isGeneric(t) && !r.c.isArrayOrTupleType(t)
}

// compareMembers compares two types that aren't unions.
func (r *comparer) compareMembers(left *Type, leftSide comparedSide, right *Type, rightSide comparedSide) *memberPair {
	c := r.c
	isNullish := func(t *Type) bool { return t.flags&(TypeFlagsNullable|TypeFlagsVoidLike) != 0 }
	leftOpen, rightOpen := r.isOpenMember(left), r.isOpenMember(right)
	mayHaveFunction := !leftSide.isData && !rightSide.isData
	switch {
	case (left.flags|right.flags)&TypeFlagsNever != 0:
		return &memberPair{never: true}
	case (left == right || leftOpen && rightOpen && c.isTypeIdenticalTo(c.getTypeBeforeTests(left), c.getTypeBeforeTests(right))) && (leftOpen || !leftSide.isConstraint && !rightSide.isConstraint):
		result := &memberPair{}
		if mayHaveFunction {
			r.requireData(result, left)
		}
		return result
	case leftOpen || rightOpen:
		return r.compareConstraints(left, leftSide, right, rightSide)
	case isNullish(left) || isNullish(right):
		return &memberPair{never: (left.flags|right.flags)&TypeFlagsAnyOrUnknown == 0 && (!isNullish(left) || !isNullish(right) || left.flags&TypeFlagsNull != right.flags&TypeFlagsNull)}
	}
	isLeftUnknown, isRightUnknown := isUnknownType(left), isUnknownType(right)
	switch {
	case isLeftUnknown && isRightUnknown:
		return &memberPair{function: mayHaveFunction, isOpaque: true}
	case isPrimitiveConversionType(left) || isPrimitiveConversionType(right):
		return &memberPair{never: !isLeftUnknown && !isRightUnknown && !r.mayBeSamePrimitive(left, leftSide, right, rightSide)}
	}
	if other := core.IfElse(isLeftUnknown, right, left); (isLeftUnknown || isRightUnknown) && c.isData(other) && c.dataTypes[other].grows {
		// Its parts never end, but none is a function. The type argument decides whether a literal widens in one of them.
		return &memberPair{isOpaque: true, mayWiden: r.mayWidenInside(left, leftSide, right, rightSide)}
	}
	if (isLeftUnknown || r.p.kindOf(left) == valueKindFunction) && (isRightUnknown || r.p.kindOf(right) == valueKindFunction) {
		return &memberPair{never: !mayHaveFunction, function: true}
	}
	return r.compareContents(left, leftSide, right, rightSide)
}

// compareConstraints compares two types of which at least one depends on a type parameter. Its values are those of all types that
// the constraint allows.
func (r *comparer) compareConstraints(left *Type, leftSide comparedSide, right *Type, rightSide comparedSide) *memberPair {
	c := r.c
	result := &memberPair{}
	isKnown := true
	resolve := func(t *Type, side comparedSide) (*Type, comparedSide) {
		if !r.isOpenMember(t) {
			return t, side
		}
		isData := side.isData || c.isData(t)
		if !isData {
			result.parameters = append(result.parameters, t)
		}
		constraint := c.withoutData(r.p.constraintOf(t))
		isKnown = isKnown && !someType(constraint, r.isOpenMember) && (!c.isGenericMappedType(t) || r.p.getConstraintOfOmit(t) != nil)
		return constraint, comparedSide{isConstraint: true, isData: isData}
	}
	leftConstraint, leftSide := resolve(left, leftSide)
	rightConstraint, rightSide := resolve(right, rightSide)
	if isKnown {
		result.constraint = r.compare(leftConstraint, leftSide, rightConstraint, rightSide)
		return result
	}
	// The properties of a mapped type such as `{ [K in keyof T]: 1 }` aren't known, so the values could be equal.
	result.isOpaque, result.mayWiden = true, r.mayWidenInside(left, leftSide, right, rightSide)
	mayHaveFunction := func(t *Type, side comparedSide) bool { return !side.isData && !c.isData(t) }
	if mayHaveFunction(left, leftSide) && mayHaveFunction(right, rightSide) {
		r.requireDataOfParameters(result)
	}
	return result
}

// mayWidenInside reports whether two types whose parts aren't all known can have a literal that widens in one of them.
func (r *comparer) mayWidenInside(left *Type, leftSide comparedSide, right *Type, rightSide comparedSide) bool {
	leftKinds, rightKinds := r.getKindsInside(left, leftSide), r.getKindsInside(right, rightSide)
	// Nobody knows which parts are compared with each other, so other numbers of the same type say nothing.
	leftKinds.fixedBigInt, leftKinds.fixedDouble, rightKinds.fixedBigInt, rightKinds.fixedDouble = false, false, false, false
	mayBeLiteral := func(kinds *numberKinds) bool { return kinds.isOpen() || len(kinds.literals) != 0 }
	return mayBeLiteral(&leftKinds) && r.c.mayWidenTo(&leftKinds, &rightKinds) || mayBeLiteral(&rightKinds) && r.c.mayWidenTo(&rightKinds, &leftKinds)
}

// getKindsInside returns the numbers in all parts of a type.
func (r *comparer) getKindsInside(t *Type, side comparedSide) numberKinds {
	if r.c.isGenericMappedType(t) {
		t = r.c.getTemplateTypeFromMappedType(t)
	}
	kinds := r.getKinds(t, side)
	// The search leaves out primitive types.
	r.p.searchParts(t, false /*functions*/, true /*limit*/, func(t *Type) bool {
		return r.p.someDataPart(t, func(part *Type) bool {
			kinds = kinds.merge(r.getKinds(part, side))
			return false
		})
	})
	return kinds
}

// requireDataOfParameters reports the type parameter because of which two values can have a function at the same place.
func (r *comparer) requireDataOfParameters(result *memberPair) {
	for _, t := range result.parameters {
		if parameter := r.c.findOpenParameter(t); parameter != nil {
			result.generic = parameter
			return
		}
	}
	result.function = true
}

// compareContents compares the elements or properties of two types that aren't unions. One of them can be `unknown`.
func (r *comparer) compareContents(left *Type, leftSide comparedSide, right *Type, rightSide comparedSide) *memberPair {
	c := r.c
	kind := r.p.kindOf(left)
	if isUnknownType(left) {
		kind = r.p.kindOf(right)
	}
	if isPrimitiveConversionType(left) || isPrimitiveConversionType(right) || r.isOpenMember(left) || r.isOpenMember(right) ||
		kind != r.p.kindOf(right) && !isUnknownType(right) {
		return &memberPair{never: true}
	}
	switch kind {
	case valueKindArray:
		return r.compareArrays(left, leftSide, right, rightSide)
	case valueKindRecord:
		return r.compareRecords(left, leftSide, right, rightSide)
	case valueKindNominal:
		class, other := left, right
		if isUnknownType(left) {
			class, other = right, left
		}
		if class == other || isUnknownType(other) {
			isData := c.isData(class)
			return &memberPair{never: !isData && (leftSide.isData || rightSide.isData), function: !isData}
		}
	}
	return &memberPair{never: true}
}

func (r *comparer) mayBeSamePrimitive(left *Type, leftSide comparedSide, right *Type, rightSide comparedSide) bool {
	c := r.c
	isObject := func(t *Type) bool {
		return t.flags&(TypeFlagsObject|TypeFlagsIntersection) != 0 && !c.isDecimal(t) && r.mayBeObject(t)
	}
	if isObject(left) || isObject(right) {
		// TypeScript would accept a primitive for a record without required properties.
		return false
	}
	// The keys of a type parameter can be any texts.
	getKeys := func(t *Type) *Type { return core.IfElse(t.flags&TypeFlagsIndex != 0, c.stringType, t) }
	if c.areTypesComparable(getKeys(left), getKeys(right)) {
		return true
	}
	leftKinds, rightKinds := r.getKinds(left, leftSide), r.getKinds(right, rightSide)
	return c.mayWiden(&leftKinds, &rightKinds)
}

// requireData reports a type whose values can contain functions.
func (r *comparer) requireData(result *memberPair, t *Type) {
	if r.c.isData(t) {
		return
	}
	if r.c.dataTypes[t].endless {
		result.endless = true
	} else if parameter := r.c.findOpenParameter(t); parameter != nil {
		result.generic = parameter
	} else {
		result.function = true
	}
}

func (r *comparer) compareArrays(left *Type, leftSide comparedSide, right *Type, rightSide comparedSide) *memberPair {
	c := r.c
	result := &memberPair{}
	compare := func(left *Type, right *Type) *comparison { return r.compare(left, leftSide, right, rightSide) }
	getLengths := func(t *Type) (int, int, bool) {
		if isUnknownType(t) {
			return 0, math.MaxInt, true
		}
		return r.p.getLengths(t)
	}
	leftMin, leftMax, leftOk := getLengths(left)
	rightMin, rightMax, rightOk := getLengths(right)
	if leftMax < rightMin || rightMax < leftMin {
		return &memberPair{never: true}
	}
	length := max(leftMin, rightMin)
	fixed := 0
	for _, t := range []*Type{left, right} {
		if isTupleType(t) {
			fixed = max(fixed, t.TargetTupleType().fixedLength)
		}
	}
	getElementAt := func(t *Type, index int) *Type {
		if isUnknownType(t) {
			return t
		}
		return r.p.getElementTypeAt(t, index)
	}
	if !leftOk || !rightOk {
		// A rest element isn't the last one, or depends on a type parameter. The elements before and after it are known.
		isBeforeRest := func(t *Type, index int, ok bool) bool { return ok || index < t.TargetTupleType().fixedLength }
		getElementFromEnd := func(t *Type, index int) *Type {
			if !isTupleType(t) {
				return getElementAt(t, 0)
			}
			tuple, elements := t.TargetTupleType(), c.getTypeArguments(t)
			known := core.IfElse(tuple.minLength == len(elements), len(elements), 0)
			if tuple.combinedFlags&ElementFlagsVariable != 0 {
				known = getEndElementCount(tuple, ElementFlagsFixed)
			}
			if index > known {
				return nil
			}
			return elements[len(elements)-index]
		}
		for i := range length {
			if isBeforeRest(left, i, leftOk) && isBeforeRest(right, i, rightOk) {
				result.last = append(result.last, compare(getElementAt(left, i), getElementAt(right, i)))
			}
			if leftElement, rightElement := getElementFromEnd(left, i+1), getElementFromEnd(right, i+1); leftElement != nil && rightElement != nil {
				result.last = append(result.last, compare(leftElement, rightElement))
			}
		}
		getElement := func(t *Type) *Type {
			if isUnknownType(t) {
				return t
			}
			return core.OrElse(c.getIndexTypeOfType(t, c.numberType), c.neverType)
		}
		result.add("", compare(getElement(left), getElement(right)), false /*required*/)
		return result
	}
	for i := range min(fixed, leftMax, rightMax) {
		leftElement, rightElement := getElementAt(left, i), getElementAt(right, i)
		if leftElement != nil && rightElement != nil {
			result.add(strconv.Itoa(i), compare(leftElement, rightElement), i < length)
		}
	}
	if min(leftMax, rightMax) > fixed {
		leftElement, rightElement := getElementAt(left, fixed), getElementAt(right, fixed)
		if leftElement != nil && rightElement != nil {
			result.add("", compare(leftElement, rightElement), false /*required*/)
		}
	}
	return result
}

// add adds the comparison of a property or element, or of all others if the name is empty. It is required if at least one of the
// values has it, because it can't be missing in both then.
func (r *memberPair) add(name string, part *comparison, required bool) {
	r.uses = append(r.uses, part)
	if required {
		r.required = append(r.required, part)
	}
	if name == "" {
		r.rest = part
		return
	}
	if r.parts == nil {
		r.parts = make(map[string]*comparison)
	}
	r.parts[name] = part
}

// mayBeMissing reports whether a property can be `undefined`, which equals a missing one.
func (r *comparer) mayBeMissing(property *ast.Symbol) bool {
	c := r.c
	return property.Flags()&ast.SymbolFlagsOptional != 0 || someType(c.withoutData(r.p.constraintOf(c.getTypeOfSymbol(property))), func(t *Type) bool {
		return t.flags&(TypeFlagsAnyOrUnknown|TypeFlagsVoidLike|TypeFlagsInstantiable) != 0
	})
}

// compareRecords compares records and dictionaries. A property that only one type declares is compared with a missing one, so the
// values are never equal if it always has a value. A constraint doesn't say whether the type argument declares it.
func (r *comparer) compareRecords(left *Type, leftSide comparedSide, right *Type, rightSide comparedSide) *memberPair {
	c := r.c
	result := &memberPair{}
	// Returns nil if the property is always missing.
	getPart := func(t *Type, side comparedSide, name string) (part *Type, mayBeMissing bool) {
		if !isUnknownType(t) {
			if property := c.getPropertyOfType(t, name); property != nil {
				return c.getTypeOfSymbol(property), r.mayBeMissing(property)
			}
			if info := c.getApplicableIndexInfoForName(t, name); info != nil {
				return info.valueType, true
			}
		}
		return core.IfElse(isUnknownType(t) || side.isConstraint, c.unknownType, nil), true
	}
	for _, t := range []*Type{left, right} {
		if isUnknownType(t) {
			continue
		}
		for _, property := range c.getPropertiesOfType(t) {
			name := property.Name()
			if _, ok := result.parts[name]; ok {
				continue
			}
			leftPart, mayBeMissingLeft := getPart(left, leftSide, name)
			rightPart, mayBeMissingRight := getPart(right, rightSide, name)
			mayBeMissing := mayBeMissingLeft && mayBeMissingRight
			if leftPart != nil && rightPart != nil {
				result.add(name, r.compare(leftPart, leftSide, rightPart, rightSide), !mayBeMissing)
			} else if !mayBeMissing {
				result.never = true
				result.different = [2]*Type{left, right}
			}
		}
	}
	// The type of all entries whose keys aren't declared.
	getEntries := func(t *Type, side comparedSide) *Type {
		if !isUnknownType(t) {
			if infos := c.getIndexInfosOfType(t); len(infos) != 0 {
				return c.getUnionType(core.Map(infos, func(info *IndexInfo) *Type { return info.valueType }))
			}
			if !side.isConstraint {
				return nil
			}
		}
		return c.unknownType
	}
	if leftEntries, rightEntries := getEntries(left, leftSide), getEntries(right, rightSide); leftEntries != nil && rightEntries != nil {
		result.add("", r.compare(leftEntries, leftSide, rightEntries, rightSide), false /*required*/)
	}
	return result
}

// `Data`

// withoutData returns a constraint without the `Data` in it, which says nothing about the properties of a value.
func (c *Checker) withoutData(t *Type) *Type {
	switch {
	case !c.static:
		return t
	case t == c.dataType:
		return c.unknownType
	case t.flags&TypeFlagsUnion != 0:
		return c.mapType(t, c.withoutData)
	case t.flags&TypeFlagsIntersection != 0 && slices.Contains(t.Types(), c.dataType):
		return c.getIntersectionType(core.Filter(t.Types(), func(t *Type) bool { return t != c.dataType }))
	}
	return t
}

// isData reports whether all values of a type can be compared with `===`, because they contain no functions.
func (c *Checker) isData(t *Type) bool {
	if result, ok := c.dataTypes[t]; ok {
		return result.isData
	}
	s := newDataSearch(c)
	result := dataResult{isData: s.isData(t, false /*open*/), grows: s.endless}
	if result.isData && result.grows {
		result.isData = c.isDataByDeclaration(t)
		result.endless = !result.isData
	}
	if c.dataTypes == nil {
		c.dataTypes = make(map[*Type]dataResult)
	}
	c.dataTypes[t] = result
	return result.isData
}

type dataResult struct {
	isData  bool
	grows   bool // The type contains ever larger types.
	endless bool // It does, and there is no function in the parts that were searched, but there could be one in the others.
}

// isDataByDeclaration is isData for a type that contains ever larger types. These come from finitely many declarations, so
// surveyTypes looks at each of them once, with its type parameters instead of type arguments, and at the type arguments. If it
// finds no function, the type is data: filling in the type arguments puts data in the place of data. This needs types whose
// parts stay the same otherwise. That isn't so for a conditional type, a part `T["x"]` or a mapped type over the keys of a type
// parameter, so the survey is unfinished for these. It is also unfinished at its limit, so this never accepts a type that wasn't
// searched completely.
func (c *Checker) isDataByDeclaration(t *Type) bool {
	p := &conversionPlanner{c: c}
	seen := make(map[*Type]bool)
	// Labels ignore the parts of a class and the constraints of open types, but `===` doesn't.
	for types := []*Type{t}; len(types) != 0; {
		survey := p.surveyTypes(types)
		if survey.isUnfinished || survey.hasFunction || survey.hasLibraryMethod || len(seen) > maxConversionPlans {
			return false
		}
		types = nil
		for _, nominal := range survey.nominals {
			if !seen[nominal] {
				seen[nominal] = true
				types = append(types, c.getFieldTypes(nominal)...)
			}
		}
		for _, open := range survey.open {
			if seen[open] {
				continue
			}
			seen[open] = true
			if open.flags&TypeFlagsConditional != 0 {
				types = append(types, c.getTrueTypeFromConditionalType(open), c.getFalseTypeFromConditionalType(open))
			} else if s := newDataSearch(c); !s.isData(open, false /*open*/) || s.endless {
				return false
			}
		}
	}
	return true
}

// getFieldTypes returns the types of the fields of a class. Its methods aren't part of its values.
func (c *Checker) getFieldTypes(t *Type) []*Type {
	fields := core.Filter(c.getPropertiesOfType(t), func(property *ast.Symbol) bool { return property.Flags()&ast.SymbolFlagsMethod == 0 })
	return core.Map(fields, c.getTypeOfSymbol)
}

type dataSearchKey struct {
	t    *Type
	open bool
}

// A dataSearch looks for functions in the parts of a type. It isn't searchParts, because a type that depends on a type parameter
// is data if its constraint says so, while its functions only need labels if the type argument has some.
type dataSearch struct {
	c     *Checker
	p     *conversionPlanner
	seen  map[dataSearchKey]bool
	depth int
	// Some parts weren't searched. The others can still have a function.
	endless bool
}

func newDataSearch(c *Checker) *dataSearch {
	return &dataSearch{c: c, p: &conversionPlanner{c: c}, seen: make(map[dataSearchKey]bool)}
}

// isData is the method of the same name for a type that is only a constraint if open is set. The type argument can then have
// more properties.
func (s *dataSearch) isData(t *Type, open bool) bool {
	c, p := s.c, s.p
	t = c.getReducedType(t)
	if t == c.dataType || t.flags&TypeFlagsAny != 0 || isPrimitiveConversionType(t) || t.flags&TypeFlagsVoidLike != 0 {
		return true
	}
	key := dataSearchKey{t, open}
	if s.seen[key] {
		// One part that contains a function decides the answer, so this one is part of itself or has no function.
		return true
	}
	if s.depth >= maxConversionDepth || len(s.seen) > maxConversionPlans {
		s.endless = true
		return true
	}
	s.seen[key] = true
	s.depth++
	defer func() { s.depth-- }()
	all := func(types []*Type, open bool) bool {
		return core.Every(types, func(t *Type) bool { return s.isData(t, open) })
	}
	switch {
	case t.flags&TypeFlagsIntersection != 0:
		return open && slices.Contains(t.Types(), c.dataType) || all(t.Types(), open)
	case t.flags&TypeFlagsTypeParameter != 0:
		constraint := c.getConstraintOfTypeParameter(t)
		return constraint != nil && s.isData(constraint, true /*open*/)
	case t.flags&TypeFlagsSubstitution != 0:
		return s.isData(t.AsSubstitutionType().baseType, open)
	case t.flags&TypeFlagsConditional != 0:
		return all([]*Type{c.getTrueTypeFromConditionalType(t), c.getFalseTypeFromConditionalType(t)}, open)
	case t.flags&TypeFlagsIndexedAccess != 0:
		if c.isGenericIndexType(t.AsIndexedAccessType().indexType) {
			// The key can be that of a method.
			return false
		}
		constraint := c.getBaseConstraintOfType(t)
		return constraint != nil && s.isData(constraint, true /*open*/)
	case t.flags&(TypeFlagsObject|TypeFlagsUnion) == 0:
		return false
	}
	if source, _ := c.getOmitArguments(t); source != nil {
		return s.isData(source, open)
	}
	if c.isGenericMappedType(t) {
		// Its properties aren't known yet, but all of them have the type of the template. If it is only a constraint, there can be
		// others. A template such as `T[K]` isn't data, because the key can be that of a method.
		return !open && s.isData(c.getTemplateTypeFromMappedType(t), false /*open*/)
	}
	switch p.kindOf(t) {
	case valueKindFunction:
		return false
	case valueKindNominal:
		return all(c.getFieldTypes(t), false /*open*/)
	case valueKindArray:
		if p.isGeneric(t) {
			// someDataPart doesn't know the elements that come from `...T`.
			return all(c.getTypeArguments(t), open)
		}
	case valueKindRecord:
		if p.hasLibraryMethod(t) || open && !core.Some(c.getIndexInfosOfType(t), func(info *IndexInfo) bool { return info.keyType.flags&TypeFlagsString != 0 }) {
			return false
		}
	}
	return !p.someDataPart(t, func(part *Type) bool { return !s.isData(part, open) })
}

// findOpenParameter returns the type parameter because of which a type isn't data, or nil if it contains a function anyway.
func (c *Checker) findOpenParameter(t *Type) *Type {
	var result *Type
	p := &conversionPlanner{c: c}
	p.searchParts(t, false /*functions*/, true /*limit*/, func(t *Type) bool {
		if t.flags&TypeFlagsTypeParameter != 0 && !c.isData(t) {
			result = t
		}
		return result != nil
	})
	return result
}

func (r *staticRules) checkDataReference(node *ast.Node) {
	c := r.c
	if c.getTypeFromTypeNode(node) != c.dataType {
		return
	}
	outer := node
	for ast.IsParenthesizedTypeNode(outer.Parent) || ast.IsIntersectionTypeNode(outer.Parent) {
		outer = outer.Parent
	}
	if parent := outer.Parent; ast.IsTypeParameterDeclaration(parent) && parent.AsTypeParameterDeclaration().Constraint == outer && !ast.IsInferTypeNode(parent.Parent) && !ast.IsMappedTypeNode(parent.Parent) {
		return
	}
	c.error(node, diagnostics.Data_can_only_be_used_as_the_constraint_of_a_type_parameter_as_in_T_extends_Data_or_T_extends_Data_id_Colon_bigint)
}

// Narrowing

// comparesLiterals reports whether the numbers of either type can come from literals that are compared with other types of numbers.
func (c *Checker) comparesLiterals(left *Type, right *Type) bool {
	leftKinds, rightKinds := c.getNumberKinds(left), c.getNumberKinds(right)
	return c.mayWiden(&leftKinds, &rightKinds)
}

// withLiteralsFirst orders a union that nobody wrote so that its literals keep their values in a conversion: `3` would become a
// `double` in `3.0 | 3`.
func (c *Checker) withLiteralsFirst(t *Type) *Type {
	rank := func(t *Type) int {
		switch {
		case t.flags&TypeFlagsBigIntLiteral != 0:
			return 0
		case t.flags&TypeFlagsNumberLiteral != 0:
			return 1
		}
		return 2
	}
	compare := func(a *Type, b *Type) int { return rank(a) - rank(b) }
	types := t.Distributed()
	if slices.IsSortedFunc(types, compare) {
		return t
	}
	types = slices.Clone(types)
	slices.SortStableFunc(types, compare)
	return c.getUnionType(types)
}

// isWidenedTypeArgument reports whether a comparison with a value can be true for a literal in a type argument, although the type to
// narrow is only the constraint, which has no such literal: `1` for `T extends bigint | string` next to `1.0`.
func (c *Checker) isWidenedTypeArgument(t *Type, value *ast.Node, valueType *Type) bool {
	kinds, valueKinds := c.getNumberKindsOfConstraint(t), c.getNumberKinds(valueType)
	if !c.compareLiterals(&kinds, &valueKinds).widens() {
		return false
	}
	for ast.IsParenthesizedExpression(value.Parent) {
		value = value.Parent
	}
	if !ast.IsBinaryExpression(value.Parent) {
		return false
	}
	binary := value.Parent.AsBinaryExpression()
	operand := core.IfElse(binary.Left == value, binary.Right, binary.Left)
	return someType(c.getTypeOfExpression(operand), func(t *Type) bool { return t.flags&TypeFlagsInstantiable != 0 })
}

// narrowTypeByStaticEquality narrows a type by a comparison for which TypeScript's rules give a false type.
func (c *Checker) narrowTypeByStaticEquality(t *Type, value *ast.Node, valueType *Type, assumeTrue bool) (*Type, bool) {
	if c.isWidenedTypeArgument(t, value, valueType) {
		return t, true
	}
	p := &conversionPlanner{c: c}
	mayBeObject := func(t *Type) bool { return !everyType(p.constraintOf(t), isPrimitiveConversionType) }
	comparesLiterals := c.comparesLiterals(t, valueType)
	if someType(valueType, mayBeObject) {
		// Records of different types can have the same contents, so only the primitive members can be ruled out.
		if !assumeTrue || comparesLiterals || someType(valueType, p.isGeneric) {
			return t, true
		}
		return c.filterType(t, func(t *Type) bool { return mayBeObject(t) || c.areTypesComparable(t, valueType) }), true
	}
	isOpen := func(t *Type) bool { return t.flags&TypeFlagsInstantiable != 0 }
	if someType(t, isOpen) && someType(valueType, isOpen) {
		// TypeScript finds no common value of two type parameters.
		if !assumeTrue {
			return t, true
		}
		return c.filterType(t, func(t *Type) bool { return c.getComparison(t, valueType).possible }), true
	}
	if !comparesLiterals {
		return nil, false
	}
	kinds, valueKinds := c.getNumberKinds(t), c.getNumberKinds(valueType)
	literals := c.compareLiterals(&valueKinds, &kinds)
	if t.flags&TypeFlagsUnknown != 0 || valueKinds.isOpen() || !literals.widens() || literals.isStrict() || c.compareLiterals(&kinds, &valueKinds) != (literalComparisons{}) {
		return t, true
	}
	equal := slices.Clone(valueType.Distributed())
	for _, literal := range valueKinds.literals {
		if literal.flags&TypeFlagsBigIntLiteral != 0 && kinds.hasDouble() {
			if double := c.getDoubleOfBigInt(literal); double != nil {
				equal = append(equal, double)
			}
		}
	}
	if assumeTrue {
		equalType := c.getUnionType(equal)
		filtered := c.filterType(t, func(t *Type) bool { return c.isDecimal(t) || c.areTypesComparable(t, equalType) })
		return c.withLiteralsFirst(c.replacePrimitivesWithLiterals(filtered, equalType)), true
	}
	if !isUnitType(valueType) {
		return t, true
	}
	return c.filterType(t, func(t *Type) bool {
		return !(c.isUnitLikeType(t) && core.Some(equal, func(value *Type) bool { return c.areTypesComparable(t, value) }))
	}), true
}

// Errors

func isStrictEqualityOperator(operator ast.Kind) bool {
	return operator == ast.KindEqualsEqualsEqualsToken || operator == ast.KindExclamationEqualsEqualsToken
}

// checkStaticEquality checks `===` and `!==`, and the removed operators `==` and `!=` as if they were these.
func (c *Checker) checkStaticEquality(node *ast.Node, operator ast.Kind, leftNode *ast.Node, rightNode *ast.Node, leftType *Type, rightType *Type) {
	if c.isErrorType(leftType) || c.isErrorType(rightType) {
		return
	}
	isEmpty := func(t *Type) bool {
		return everyType(t, func(t *Type) bool { return t.flags&(TypeFlagsNullable|TypeFlagsVoidLike|TypeFlagsNever) != 0 })
	}
	if isEmpty(leftType) || isEmpty(rightType) {
		// Comparing a whole value with `undefined` or `null` is allowed, also if it is never equal to it.
		return
	}
	left, right := c.getComparedType(leftType, rightType), c.getComparedType(rightType, leftType)
	comparison := c.getComparison(left, right)
	var planned comparisonResult
	if comparison.possible && comparison.generic == nil && !comparison.function && !comparison.endless {
		planned = c.planComparison(comparison)
	}
	isRemoved := !isStrictEqualityOperator(operator)
	leftText, rightText, operatorText := c.TypeToString(leftType), c.TypeToString(rightType), scanner.TokenToString(operator)
	switch {
	case comparison.generic != nil:
		if !isRemoved {
			c.error(node, diagnostics.Values_of_types_0_and_1_cannot_be_compared_with_2_when_option_static_is_enabled_because_type_parameter_3_can_stand_for_a_type_with_functions_Add_Data_to_its_constraint,
				leftText, rightText, operatorText, c.TypeToString(comparison.generic))
		}
	case comparison.function:
		if !isRemoved {
			c.error(node, diagnostics.Values_of_types_0_and_1_cannot_be_compared_with_2_when_option_static_is_enabled_because_both_can_be_or_contain_a_function, leftText, rightText, operatorText)
		}
	case comparison.possible && (comparison.endless || planned.isEndless):
		if !isRemoved {
			c.error(node, diagnostics.Comparing_values_of_types_0_and_1_with_2_needs_ever_larger_types, leftText, rightText, operatorText)
		}
	case planned.isUnclear:
		if !isRemoved {
			c.error(node, diagnostics.Comparing_values_of_types_0_and_1_with_2_is_not_supported_yet_because_their_types_do_not_decide_whether_a_number_is_compared_as_a_bigint_double_or_decimal, leftText, rightText, operatorText)
		}
	case comparison.possible:
		return
	case comparison.different[0] != nil:
		c.error(node, diagnostics.Values_of_types_0_and_1_are_never_equal_because_types_2_and_3_do_not_have_the_same_properties,
			leftText, rightText, c.TypeToString(comparison.different[0]), c.TypeToString(comparison.different[1]))
	default:
		c.reportOperatorError(left, operator, right, node, func(left *Type, right *Type) bool { return c.getComparison(left, right).possible })
	}
}

// Emit

// A plannedComparison is what the runtime has to do for some comparisons at the same place.
type plannedComparison struct {
	output    *printer.Comparison
	parts     map[string]*plannedComparison
	rest      *plannedComparison
	others    []*plannedComparison // See printer.Comparison.Others
	isUnclear bool                 // No comparison is right for all of them
	isOpen    bool                 // It depends on a type parameter
	isPartial bool                 // Not all parts of one of the comparisons are known
}

type comparisonPlanner struct {
	c       *Checker
	ids     map[*comparison]int
	planned map[string]*plannedComparison
}

// A comparisonUse is a comparison, or if strict is set, one for which no literal widens.
type comparisonUse struct {
	comparison *comparison
	strict     bool
}

type pairUse struct {
	pair   *memberPair
	strict bool
}

type comparisonResult struct {
	output            *printer.Comparison // Nil if `===` is enough
	isUnclear, isOpen bool
	isEndless         bool // A literal widens next to ever larger types, whose parts aren't all known
}

// planComparison finds out how to compare two values.
func (c *Checker) planComparison(root *comparison) comparisonResult {
	p := &comparisonPlanner{c: c, ids: make(map[*comparison]int), planned: make(map[string]*plannedComparison)}
	planned := p.plan([]comparisonUse{{comparison: root}}, false /*isPart*/)
	isOwn := planned.isOwn()
	result := comparisonResult{
		isUnclear: planned.some(func(planned *plannedComparison) bool { return planned.isUnclear }),
		isOpen:    planned.some(func(planned *plannedComparison) bool { return planned.isOpen }),
		isEndless: planned.some(func(planned *plannedComparison) bool {
			return planned.isPartial && core.Some(planned.getParts(), (*plannedComparison).isOwn)
		}),
	}
	if !result.isUnclear && !result.isOpen && !result.isEndless && (isOwn || root.objects || root.doubles) {
		planned.connect(make(map[*plannedComparison]bool))
		result.output = planned.output
	}
	return result
}

// plan returns the comparison that is right for all uses.
func (p *comparisonPlanner) plan(uses []comparisonUse, isPart bool) *plannedComparison {
	key := p.getKey(uses, isPart)
	if result := p.planned[key]; result != nil {
		return result
	}
	result := &plannedComparison{output: &printer.Comparison{}}
	p.planned[key] = result
	merged := comparison{simple: true}
	var pairs []pairUse
	for _, use := range uses {
		other := use.comparison
		for side, literals := range other.literals {
			if use.strict {
				literals = literalComparisons{min(literals.bigints, literalComparisonStrict), min(literals.doubles, literalComparisonStrict)}
			}
			for _, literal := range []*literalComparison{&literals.bigints, &literals.doubles} {
				if *literal == literalComparisonOpen {
					*literal, result.isOpen = literalComparisonNone, true
				}
			}
			merged.literals[side].bigints = merged.literals[side].bigints.merge(literals.bigints)
			merged.literals[side].doubles = merged.literals[side].doubles.merge(literals.doubles)
			merged.kinds[side] = merged.kinds[side].merge(other.kinds[side])
		}
		merged.simple = merged.simple && other.simple
		merged.doubles = merged.doubles || other.doubles
		other.visitPairs(use.strict, func(pair *memberPair, strict bool) {
			if pair.isOpaque || pair.matters() {
				pairs = append(pairs, pairUse{pair, strict})
				result.isPartial = result.isPartial || pair.endless
				result.isOpen = result.isOpen || pair.mayWiden
			}
		})
	}
	p.planLiterals(result, &merged, isPart)
	result.parts, result.rest = p.planParts(pairs)
	if core.Some(result.getParts(), (*plannedComparison).hasConflict) {
		if others, ok := p.separate(pairs); ok {
			result.parts, result.rest, result.others = nil, nil, others
		} else if known := core.Filter(pairs, func(use pairUse) bool { return !use.pair.isOpen }); len(known) != len(pairs) {
			// The type argument decides whether the values that need another comparison exist.
			result.isOpen = true
			result.parts, result.rest = p.planParts(known)
		}
	}
	if len(result.output.Literals) == 0 && !result.output.IsLoose || len(result.parts) != 0 || result.rest != nil {
		// Its properties are unknown, so they could be numbers that must not be compared as literals.
		isOwn := result.rest.isOwn() || core.Some(result.getParts(), (*plannedComparison).isOwn) || len(result.others) != 0
		result.isOpen = result.isOpen || isOwn && core.Some(pairs, func(use pairUse) bool { return use.pair.isOpaque })
	}
	return result
}

func (p *comparisonPlanner) getKey(uses []comparisonUse, isPart bool) string {
	numbers := make([]int, 0, len(uses))
	for _, use := range uses {
		id, ok := p.ids[use.comparison]
		if !ok {
			id = len(p.ids)
			p.ids[use.comparison] = id
		}
		numbers = append(numbers, id*2+core.IfElse(use.strict, 1, 0))
	}
	slices.Sort(numbers)
	return fmt.Sprint(slices.Compact(numbers), isPart)
}

// planLiterals decides how the numbers themselves are compared.
func (p *comparisonPlanner) planLiterals(result *plannedComparison, merged *comparison, isPart bool) {
	literals := merged.literals
	if core.Some(literals[:], func(l literalComparisons) bool { return max(l.bigints, l.doubles) == literalComparisonBoth }) {
		result.isUnclear = true
		return
	}
	if !literals[0].widens() && !literals[1].widens() {
		return
	}
	// `==` doesn't tell `undefined` from `null`, and a part can be missing.
	mayBeMissing := isPart && (merged.kinds[0].null || merged.kinds[1].null)
	if merged.simple && !merged.doubles && !mayBeMissing && !literals[0].isStrict() && !literals[1].isStrict() {
		result.output.IsLoose = true
		return
	}
	for side, own := range literals {
		if !own.widens() {
			continue
		}
		output := printer.LiteralComparison{IsLeft: side == 0, HasDecimal: merged.kinds[1-side].hasDecimal()}
		if own.isStrict() {
			output.OnlyType = core.IfElse(own.bigints == literalComparisonStrict, "number", "bigint")
		}
		if own.doubles == literalComparisonLoose {
			doubles := core.Filter(merged.kinds[side].literals, func(t *Type) bool { return t.flags&TypeFlagsNumberLiteral != 0 })
			for _, literal := range doubles {
				if exact := literal.AsLiteralType().exactNumber; exact != "" {
					output.ExactNumber = exact
					// The value doesn't show which literal was written.
					result.isUnclear = len(doubles) != 1 || len(merged.kinds[side].literals) != 1
				}
			}
		}
		result.output.Literals = append(result.output.Literals, output)
	}
}

// matters reports whether two values of these members could be found equal if the literals of other members widened.
func (r *memberPair) matters() bool {
	return !core.Some(r.blockers, func(part *comparison) bool {
		return !part.objects && !(part.kinds[0].hasNumber() && part.kinds[1].hasNumber())
	})
}

// visitPairs calls a function for the pairs whose contents are compared, which are those of the constraint for a type parameter. No
// literal widens in a pair if strict is set.
func (r *comparison) visitPairs(strict bool, visit func(pair *memberPair, strict bool)) {
	for _, pair := range r.pairs {
		isStrict := strict || pair.isShared
		if pair.constraint != nil {
			pair.constraint.visitPairs(isStrict, visit)
		} else {
			visit(pair, isStrict)
		}
	}
}

// getPart returns the comparison of a property or element. For a pair that is never equal, only the parts that are different
// matter.
func (r *memberPair) getPart(name string) *comparison {
	isBlocked := len(r.blockers) != 0
	part, ok := r.parts[name]
	switch {
	case !ok:
		return core.IfElse(isBlocked, nil, r.rest)
	case isBlocked && !slices.Contains(r.blockers, part):
		return nil
	}
	return part
}

func (p *comparisonPlanner) planParts(pairs []pairUse) (parts map[string]*plannedComparison, rest *plannedComparison) {
	plan := func(get func(pair *memberPair) *comparison) *plannedComparison {
		var uses []comparisonUse
		for _, use := range pairs {
			if part := get(use.pair); part != nil {
				uses = append(uses, comparisonUse{part, use.strict})
			}
		}
		if len(uses) == 0 {
			return nil
		}
		return p.plan(uses, true /*isPart*/)
	}
	parts = make(map[string]*plannedComparison)
	for _, use := range pairs {
		for _, name := range slices.Sorted(maps.Keys(use.pair.parts)) {
			if _, ok := parts[name]; !ok {
				if part := plan(func(pair *memberPair) *comparison { return pair.getPart(name) }); part != nil {
					parts[name] = part
				}
			}
		}
	}
	return parts, plan(func(pair *memberPair) *comparison {
		if len(pair.blockers) != 0 {
			return nil
		}
		return pair.rest
	})
}

// separate plans a comparison of its own for each pair in which a literal widens. It fails if values of another pair, for which
// this is wrong, can't be told apart by a property such as `kind`.
func (p *comparisonPlanner) separate(pairs []pairUse) ([]*plannedComparison, bool) {
	var result []*plannedComparison
	for _, use := range pairs {
		own := &plannedComparison{output: &printer.Comparison{}}
		own.parts, own.rest = p.planParts([]pairUse{use})
		if !own.isOwn() {
			continue
		}
		if own.hasConflict() {
			return nil, false
		}
		for _, other := range pairs {
			if other == use {
				continue
			}
			both := &plannedComparison{output: &printer.Comparison{}}
			both.parts, both.rest = p.planParts([]pairUse{use, other})
			if !both.hasConflict() {
				continue
			}
			name, values := p.findDiscriminant(use.pair, other.pair)
			if name == "" {
				return nil, false
			}
			own.parts[name] = &plannedComparison{output: &printer.Comparison{Values: values}}
		}
		result = append(result, own)
	}
	return result, len(result) != 0
}

// findDiscriminant returns a property that both pairs have, and the texts and booleans that it can only have in the first one.
func (p *comparisonPlanner) findDiscriminant(pair *memberPair, other *memberPair) (string, []any) {
	c := p.c
	getValues := func(t *Type, name string) []*Type {
		property := c.getPropertyOfType(t, name)
		if property == nil || property.Flags()&ast.SymbolFlagsOptional != 0 {
			return nil
		}
		types := c.getTypeOfSymbol(property).Distributed()
		if !core.Every(types, func(t *Type) bool { return t.flags&(TypeFlagsStringLiteral|TypeFlagsBooleanLiteral) != 0 }) {
			return nil
		}
		return core.Map(types, c.getRegularTypeOfLiteralType)
	}
	for _, name := range slices.Sorted(maps.Keys(pair.parts)) {
		for _, types := range [][2]*Type{{pair.left, other.left}, {pair.right, other.right}} {
			own, others := getValues(types[0], name), getValues(types[1], name)
			if len(own) == 0 || len(others) == 0 || core.Some(own, func(t *Type) bool { return slices.Contains(others, t) }) {
				continue
			}
			return name, core.Map(own, func(t *Type) any { return t.AsLiteralType().Value() })
		}
	}
	return "", nil
}

func (r *plannedComparison) getParts() []*plannedComparison {
	if r == nil {
		return nil
	}
	parts := slices.Collect(maps.Values(r.parts))
	if r.rest != nil {
		parts = append(parts, r.rest)
	}
	return append(parts, r.others...)
}

// some reports whether a condition holds for the comparison or one inside of it.
func (r *plannedComparison) some(condition func(planned *plannedComparison) bool) bool {
	seen := make(map[*plannedComparison]bool)
	var visit func(planned *plannedComparison) bool
	visit = func(planned *plannedComparison) bool {
		if planned == nil || seen[planned] {
			return false
		}
		seen[planned] = true
		return condition(planned) || core.Some(planned.getParts(), visit)
	}
	return visit(r)
}

func (r *plannedComparison) hasConflict() bool {
	return r.some(func(planned *plannedComparison) bool { return planned.isUnclear })
}

// isOwn reports whether the comparison differs from what `equal` does by itself.
func (r *plannedComparison) isOwn() bool {
	return r.some(func(planned *plannedComparison) bool {
		return planned.output.IsLoose || len(planned.output.Literals) != 0
	})
}

// connect fills in the parts of the output, and leaves out those that `equal` can compare by itself.
func (r *plannedComparison) connect(seen map[*plannedComparison]bool) {
	if seen[r] {
		return
	}
	seen[r] = true
	if r.rest.isOwn() {
		r.rest.connect(seen)
		r.output.Rest = r.rest.output
	}
	for _, name := range slices.Sorted(maps.Keys(r.parts)) {
		if part := r.parts[name]; r.output.Rest != nil || part.isOwn() || part.output.Values != nil {
			part.connect(seen)
			r.output.Parts = append(r.output.Parts, printer.ComparisonPart{Name: name, Comparison: part.output})
		}
	}
	for _, other := range r.others {
		other.connect(seen)
		r.output.Others = append(r.output.Others, other.output)
	}
}

// getEqualityOfNode returns how to emit a comparison, whose output is nil if it stays as it is.
func (c *Checker) getEqualityOfNode(node *ast.Node) comparisonResult {
	if !ast.IsBinaryExpression(node) || !isStrictEqualityOperator(node.AsBinaryExpression().OperatorToken.Kind) {
		return comparisonResult{}
	}
	left, right := c.getOperandsOfEquality(node)
	return c.planComparison(c.getComparison(left, right))
}

func (c *Checker) getOperandsOfEquality(node *ast.Node) (left *Type, right *Type) {
	binary := node.AsBinaryExpression()
	left, right = c.getTypeOfExpression(binary.Left), c.getTypeOfExpression(binary.Right)
	return c.getComparedType(left, right), c.getComparedType(right, left)
}

// addEqualityStep records a comparison for which the type arguments decide whether a literal widens. That can be a literal in the
// function or one in a type argument, so the comparison is the same as in a function written for the type argument.
func (w *conversionWalker) addEqualityStep(node *ast.Node) {
	c := w.c
	binary := node.AsBinaryExpression()
	left, right := c.getOperandsOfEquality(node)
	types := []*Type{left, right}
	if !w.dependsOnVersion(types...) {
		return
	}
	open := c.getComparison(left, right)
	w.addStep(&versionStep{node: node, types: types, run: func(env *versionEnv) versionResult {
		filledLeft, filledRight := env.fill(c, left), env.fill(c, right)
		args := []any{c.TypeToString(filledLeft), c.TypeToString(filledRight), scanner.TokenToString(binary.OperatorToken.Kind)}
		comparison := c.getComparison(filledLeft, filledRight)
		result := c.planComparison(comparison)
		if comparison.possible && comparison.endless || result.isEndless {
			return versionResult{problem: &versionProblem{message: diagnostics.Comparing_values_of_types_0_and_1_with_2_needs_ever_larger_types, args: args}}
		}
		if result.isOpen || result.isUnclear {
			return versionResult{problem: &versionProblem{
				message: diagnostics.Comparing_values_of_types_0_and_1_with_2_is_not_supported_yet_because_their_types_do_not_decide_whether_a_number_is_compared_as_a_bigint_double_or_decimal,
				args:    args,
				isOpen:  result.isOpen,
			}}
		}
		if result.output == nil && (open.objects || open.doubles) {
			// `===` would be enough, but then these type arguments couldn't share a version with others.
			result.output = &printer.Comparison{}
		}
		return versionResult{comparison: result.output}
	}})
}

func (r *EmitResolver) GetComparison(node *ast.Node) *printer.Comparison {
	if !r.checker.static || !ast.IsParseTreeNode(node) {
		return nil
	}
	r.checkerMu.Lock()
	defer r.checkerMu.Unlock()
	return r.checker.getEqualityOfNode(node).output
}

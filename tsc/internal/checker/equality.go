package checker

import (
	"fmt"
	"maps"
	"slices"
	"strconv"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
	"github.com/microsoft/TypeScript/tsc/internal/diagnostics"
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
	possible bool // Two members can be equal
	// Values can be equal although the comparison is a mistake, because two lists or dictionaries can be empty, or a type argument
	// can be the other type.
	mistaken  bool
	different [2]*Type
	function  bool  // Both sides can have a function at the same place
	generic   *Type // The type parameter that can stand for a type with functions
	literals  [2]literalComparisons
	kinds     [2]numberKinds
	objects   bool // Both sides can be an object
	doubles   bool // Both sides can be `NaN`
	simple    bool // JavaScript's `==` is right for the values that can be equal
	open      bool // Whether a literal widens depends on a type parameter
	endless   bool // The types contain ever larger types, so not all parts are known
	pairs     []*memberPair
}

// mayBeEqual reports whether the runtime can find two values equal, also if the comparison is an error. As part of a union, such
// a comparison is no error, and its result has to be right.
func (r *comparison) mayBeEqual() bool {
	return r.possible || r.mistaken
}

// A memberPair describes two members of the types in a comparison.
type memberPair struct {
	comparison
	parts    map[string]*comparison
	rest     *comparison   // For the elements of an array and the values of a dictionary
	blockers []*comparison // The parts that both values have and that are never equal
	left     *Type
	right    *Type
	// Both values can have either type, so their numbers are compared as those of one type.
	isShared bool
	// A member is a type parameter that can stand for an object.
	isOpaque bool
}

// The comparisons of the `bigint` and `double` values of one side with other types of numbers.
type literalComparisons struct {
	bigints, doubles literalComparison
}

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
	genericBigInt           bool // A type parameter can stand for a `bigint` or `double`
	genericDouble           bool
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
				kinds.unknown = true
			case t.flags&(TypeFlagsBigIntLiteral|TypeFlagsNumberLiteral) != 0:
				kinds.literals = append(kinds.literals, c.getRegularTypeOfLiteralType(t))
			case t.flags&TypeFlagsNumberLike != 0:
				kinds.double = true
			case t.flags&TypeFlagsBigIntLike != 0:
				kinds.bigint = true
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
				own := c.getNumberKinds(constraint)
				own.genericBigInt, own.genericDouble = own.hasBigInt(), own.hasDouble()
				if own.genericBigInt || own.genericDouble || own.decimal {
					own.parameters = []*Type{t}
				}
				// A type parameter isn't a literal type, also if its constraint is one.
				own.bigint, own.double, own.literals = own.bigint || own.hasLiteral(TypeFlagsBigIntLiteral), own.double || own.hasLiteral(TypeFlagsNumberLiteral), nil
				kinds = kinds.merge(own)
			default:
				kinds.others = true
			}
		}
	}
	add(t)
	return kinds
}

func (k numberKinds) merge(other numberKinds) numberKinds {
	k.double = k.double || other.double
	k.bigint = k.bigint || other.bigint
	k.decimal = k.decimal || other.decimal
	k.unknown = k.unknown || other.unknown
	k.others = k.others || other.others
	k.null = k.null || other.null
	k.undefined = k.undefined || other.undefined
	k.genericBigInt = k.genericBigInt || other.genericBigInt
	k.genericDouble = k.genericDouble || other.genericDouble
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

// compareLiterals decides how the numbers of one side are compared with those of the other side that have another type.
func (c *Checker) compareLiterals(kinds *numberKinds, other *numberKinds) literalComparisons {
	var result literalComparisons
	isSame := kinds.hasSameNumbers(other)
	if kinds.hasBigInt() && (other.hasDouble() || other.hasDecimal()) {
		switch {
		case isSame || kinds.bigint || kinds.unknown:
			result.bigints = literalComparisonStrict
		case other.hasDecimal() || core.Some(kinds.literals, func(t *Type) bool {
			if t.flags&TypeFlagsBigIntLiteral == 0 {
				return false
			}
			double := c.getDoubleOfBigInt(t)
			return double != nil && (other.double || core.Some(other.literals, func(t *Type) bool {
				return t.flags&TypeFlagsNumberLiteral != 0 && getNumberLiteralValue(t) == getNumberLiteralValue(double)
			}))
		}):
			result.bigints = literalComparisonLoose
		}
	}
	if kinds.hasDouble() && other.hasDecimal() {
		result.doubles = core.IfElse(isSame || kinds.double || kinds.unknown, literalComparisonStrict, literalComparisonLoose)
	}
	return result
}

// hasOpenLiterals reports whether a type parameter decides if the literals of one side widen: it can stand for the type that
// they are compared as otherwise.
func (k *numberKinds) hasOpenLiterals(other *numberKinds) bool {
	return !k.hasSameNumbers(other) &&
		(k.genericBigInt && k.hasLiteral(TypeFlagsBigIntLiteral) && (other.hasDouble() || other.hasDecimal()) ||
			k.genericDouble && k.hasLiteral(TypeFlagsNumberLiteral) && other.hasDecimal())
}

// getComparedType returns the type to which one operand of `===` is converted. A literal becomes a `double` or `decimal` if
// this is the only type of number that the other operand can have, and all its own numbers are literals.
func (c *Checker) getComparedType(t *Type, other *Type) *Type {
	if !c.static || !c.maybeTypeOfKind(t, TypeFlagsBigIntLiteral|TypeFlagsNumberLiteral) {
		return t
	}
	if own := c.getNumberKinds(t); own.double || own.bigint || own.decimal || own.unknown {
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

type comparisonPair struct {
	left, right *Type
}

type comparer struct {
	c     *Checker
	p     *conversionPlanner
	pairs map[comparisonPair]*comparison
	depth int
}

// getComparison describes the comparison of the operands of `===`, whose types getComparedType has converted.
func (c *Checker) getComparison(left *Type, right *Type) *comparison {
	r := &comparer{c: c, p: &conversionPlanner{c: c}, pairs: make(map[comparisonPair]*comparison)}
	return r.compare(left, right)
}

func (r *comparer) compare(left *Type, right *Type) *comparison {
	c := r.c
	left, right = r.p.normalize(left), r.p.normalize(right)
	key := comparisonPair{left, right}
	if result := r.pairs[key]; result != nil {
		return result
	}
	// The assumption for recursive types, which holds as long as nothing contradicts it.
	result := &comparison{possible: true}
	r.pairs[key] = result
	if r.depth >= maxConversionDepth || len(r.pairs) > maxConversionPlans {
		result.endless = true
		return result
	}
	r.depth++
	defer func() { r.depth-- }()

	leftKinds, rightKinds := c.getNumberKinds(left), c.getNumberKinds(right)
	result.kinds = [2]numberKinds{leftKinds, rightKinds}
	result.literals = [2]literalComparisons{c.compareLiterals(&leftKinds, &rightKinds), c.compareLiterals(&rightKinds, &leftKinds)}
	result.open = leftKinds.hasOpenLiterals(&rightKinds) || rightKinds.hasOpenLiterals(&leftKinds)
	result.doubles = (leftKinds.double || leftKinds.unknown) && (rightKinds.double || rightKinds.unknown)
	result.simple = !leftKinds.others && !rightKinds.others && !leftKinds.unknown && !rightKinds.unknown && !leftKinds.decimal && !rightKinds.decimal &&
		!(leftKinds.null && rightKinds.undefined) && !(leftKinds.undefined && rightKinds.null)
	leftMembers, rightMembers := left.Distributed(), right.Distributed()
	possible, mistaken := false, false
	for _, l := range leftMembers {
		for _, m := range rightMembers {
			pair := r.compareMembers(l, m)
			isObject := r.mayBeObject(l) && r.mayBeObject(m)
			result.objects = result.objects || isObject
			result.function = result.function || pair.function
			result.endless = result.endless || pair.endless
			result.generic = core.OrElse(result.generic, pair.generic)
			mistaken = mistaken || pair.mayBeEqual()
			if pair.possible {
				possible = true
			} else if result.different[0] == nil {
				result.different = pair.different
			}
			if !isObject || l == m && left == right && r.depth == 1 {
				continue
			}
			if l == m {
				// So far, only its functions were looked for.
				if c.dataTypes[l].grows {
					// No literal widens in it, so its contents only matter next to those of other members.
					pair = &memberPair{possible: true, endless: true}
				} else {
					pair = r.compareContents(l, m)
				}
			}
			pair.left, pair.right = l, m
			pair.isShared = slices.Contains(rightMembers, l) && slices.Contains(leftMembers, m)
			pair.isOpaque = r.p.isGeneric(l) || r.p.isGeneric(m)
			result.pairs = append(result.pairs, pair)
		}
	}
	result.possible, result.mistaken = possible, mistaken && !possible
	return result
}

func (r *comparer) mayBeObject(t *Type) bool {
	return !everyType(r.p.constraintOf(t), isPrimitiveConversionType)
}

func (c *Checker) isNumericLiteral(t *Type) bool {
	return t.flags&(TypeFlagsBigIntLiteral|TypeFlagsNumberLiteral) != 0
}

// compareMembers compares two types that aren't unions.
func (r *comparer) compareMembers(left *Type, right *Type) *memberPair {
	c := r.c
	leftGeneric, rightGeneric := r.p.isGeneric(left), r.p.isGeneric(right)
	switch {
	case left == right || leftGeneric && rightGeneric && c.isTypeIdenticalTo(left, right):
		result := &memberPair{possible: true}
		r.requireData(result, left)
		return result
	case leftGeneric && rightGeneric:
		result := r.compareGeneric(left, right)
		if !result.possible {
			first := result.generic
			result = r.compareGeneric(right, left)
			result.generic = core.OrElse(first, result.generic)
		}
		return result
	case leftGeneric && !isPrimitiveConversionType(right):
		return r.compareGeneric(left, right)
	case rightGeneric && !isPrimitiveConversionType(left):
		return r.compareGeneric(right, left)
	case isPrimitiveConversionType(left) || isPrimitiveConversionType(right):
		return &memberPair{possible: r.mayBeSamePrimitive(left, right)}
	}
	if r.p.kindOf(left) == valueKindFunction && r.p.kindOf(right) == valueKindFunction {
		return &memberPair{possible: true, function: true}
	}
	return r.compareContents(left, right)
}

// compareContents compares the elements or properties of two types that aren't unions.
func (r *comparer) compareContents(left *Type, right *Type) *memberPair {
	if isPrimitiveConversionType(left) || isPrimitiveConversionType(right) || r.p.isGeneric(left) || r.p.isGeneric(right) || r.p.kindOf(left) != r.p.kindOf(right) {
		return &memberPair{}
	}
	switch r.p.kindOf(left) {
	case valueKindArray:
		return r.compareArrays(left, right)
	case valueKindRecord:
		return r.compareRecords(left, right)
	}
	return &memberPair{}
}

func (r *comparer) mayBeSamePrimitive(left *Type, right *Type) bool {
	c := r.c
	isObject := func(t *Type) bool {
		return everyType(r.p.constraintOf(t), func(t *Type) bool {
			return t.flags&(TypeFlagsObject|TypeFlagsIntersection) != 0 && !r.p.isGeneric(t) && !c.isDecimal(t)
		})
	}
	if (isObject(left) || isObject(right)) && (left.flags|right.flags)&(TypeFlagsNullable|TypeFlagsVoidLike|TypeFlagsNever) == 0 {
		// TypeScript would accept a primitive for a record without required properties.
		return false
	}
	if c.isTypeEqualityComparableTo(left, right) || c.isTypeEqualityComparableTo(right, left) {
		return true
	}
	leftKinds, rightKinds := c.getNumberKinds(left), c.getNumberKinds(right)
	return c.compareLiterals(&leftKinds, &rightKinds).widens() || c.compareLiterals(&rightKinds, &leftKinds).widens()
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

// compareGeneric compares a type that depends on a type parameter with another one. A type argument can declare more properties
// than its constraint, so its records never count as equal to those of another type.
func (r *comparer) compareGeneric(generic *Type, other *Type) *memberPair {
	c := r.c
	result := &memberPair{}
	// Two type parameters can always stand for the same type, because this doesn't look at both constraints.
	result.mistaken = r.p.isGeneric(other) || r.mayStandFor(generic, other)
	if r.mayShareFunction(generic, other) {
		// JavaScript would show whether it is the same function.
		r.requireData(result, generic)
	}
	constraint := c.getConstraintOfType(generic)
	if constraint == nil || isUnknownType(constraint) {
		return result
	}
	for _, member := range constraint.Distributed() {
		member = c.withoutData(member)
		switch {
		case isUnknownType(member):
			continue
		case member == other && r.p.isGeneric(member), !r.p.isGeneric(member) && c.isNominalType(member) && member == other:
			result.possible = true
			r.requireData(result, member)
		case r.p.isGeneric(member) && member != generic:
			inner := r.compareGeneric(member, other)
			result.possible = result.possible || inner.possible
			result.function = result.function || inner.function
			result.endless = result.endless || inner.endless
			result.generic = core.OrElse(result.generic, inner.generic)
		}
	}
	return result
}

// mayStandFor reports whether a type parameter can stand for a type that isn't generic, or for one that has equal values.
func (r *comparer) mayStandFor(generic *Type, other *Type) bool {
	return someType(r.p.constraintOf(generic), func(t *Type) bool {
		t = r.c.withoutData(t)
		return isUnknownType(t) || r.p.kindOf(t) == r.p.kindOf(other) && (t == other || !r.c.isNominalType(other))
	})
}

// mayShareFunction reports whether a type that depends on a type parameter and another type can stand for types with a function at
// the same place. It finds out only whether their constraints rule that out, so the answer can also be true for other types that
// are never equal.
func (r *comparer) mayShareFunction(generic *Type, other *Type) bool {
	c := r.c
	if c.isData(generic) || c.isData(other) {
		return false
	}
	isOpen := r.p.isGeneric(other)
	mayHaveFunction := func(t *Type, open bool) bool {
		return !(&dataSearch{c: c, seen: make(map[dataSearchKey]bool)}).isData(t, open)
	}
	// The constraint `{}` accepts every type except `null` and `undefined`, as in TypeScript.
	isAnything := func(t *Type, open bool) bool { return isUnknownType(t) || open && c.isEmptyObjectType(t) }
	return someType(r.p.constraintOf(generic), func(left *Type) bool {
		return mayHaveFunction(left, true /*open*/) && someType(r.p.constraintOf(other), func(right *Type) bool {
			if !mayHaveFunction(right, isOpen) {
				return false
			}
			kind := r.p.kindOf(left)
			switch {
			case isAnything(left, true /*open*/) || isAnything(right, isOpen) || r.p.isGeneric(left) || r.p.isGeneric(right):
				return true
			case kind != r.p.kindOf(right):
				return false
			case kind == valueKindNominal:
				// compareGeneric finds the class itself.
				return isOpen && left == right
			case kind == valueKindRecord:
				return !r.hasOtherProperty(left, right, isOpen) && !r.hasOtherProperty(right, left, true /*open*/)
			}
			return true
		})
	})
}

// hasOtherProperty reports whether a property makes the values of two constraints different. If the second one is open, the type
// argument can declare more properties. It can also do that for a property that is a record, so only primitive ones are compared.
func (r *comparer) hasOtherProperty(t *Type, other *Type, open bool) bool {
	c := r.c
	return core.Some(c.getPropertiesOfType(t), func(property *ast.Symbol) bool {
		otherProperty := c.getPropertyOfType(other, property.Name())
		if otherProperty == nil {
			return !open && !r.mayBeMissing(property) && c.getApplicableIndexInfoForName(other, property.Name()) == nil
		}
		propertyType, otherType := c.getTypeOfSymbol(property), c.getTypeOfSymbol(otherProperty)
		return !(r.mayBeObject(propertyType) && r.mayBeObject(otherType)) && !r.compare(propertyType, otherType).mayBeEqual()
	})
}

func (r *comparer) compareArrays(left *Type, right *Type) *memberPair {
	result := &memberPair{possible: true}
	leftMin, leftMax, leftOk := r.p.getLengths(left)
	rightMin, rightMax, rightOk := r.p.getLengths(right)
	if !leftOk || !rightOk {
		// A rest element isn't the last one, or depends on a type parameter.
		result.add("", r.compare(r.getElementType(left), r.getElementType(right)), true /*required*/)
		return result
	}
	if leftMax < rightMin || rightMax < leftMin {
		return &memberPair{}
	}
	fixed := 0
	for _, t := range []*Type{left, right} {
		if isTupleType(t) {
			fixed = max(fixed, t.TargetTupleType().fixedLength)
		}
	}
	for i := range min(fixed, leftMax, rightMax) {
		leftElement, rightElement := r.p.getElementTypeAt(left, i), r.p.getElementTypeAt(right, i)
		if leftElement != nil && rightElement != nil {
			result.add(strconv.Itoa(i), r.compare(leftElement, rightElement), i < max(leftMin, rightMin))
		}
	}
	if min(leftMax, rightMax) > fixed {
		leftElement, rightElement := r.p.getElementTypeAt(left, fixed), r.p.getElementTypeAt(right, fixed)
		if leftElement != nil && rightElement != nil && (leftElement.flags|rightElement.flags)&TypeFlagsNever == 0 {
			// Two empty arrays are equal, but if no element can be, the comparison is a mistake.
			result.add("", r.compare(leftElement, rightElement), max(fixed, leftMin, rightMin) == fixed)
		}
	}
	result.finish()
	return result
}

// finish decides whether the values can be equal after all parts were added.
func (r *memberPair) finish() {
	r.mistaken = !r.possible && len(r.blockers) == 0
	if !r.mayBeEqual() {
		r.function, r.generic, r.endless = false, nil, false
	}
}

func (r *comparer) getElementType(t *Type) *Type {
	return core.OrElse(r.c.getIndexTypeOfType(t, r.c.numberType), r.c.neverType)
}

// add adds the comparison of a property or element, or of all others if the name is empty.
func (r *memberPair) add(name string, part *comparison, required bool) {
	if part.mayBeEqual() {
		r.function = r.function || part.function
		r.endless = r.endless || part.endless
		r.generic = core.OrElse(r.generic, part.generic)
	}
	if !part.possible && required {
		r.possible = false
		// If all others are never equal, there can still be none.
		if name != "" && !part.mayBeEqual() {
			r.blockers = append(r.blockers, part)
		}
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
// values are never equal if it always has a value.
func (r *comparer) compareRecords(left *Type, right *Type) *memberPair {
	c := r.c
	result := &memberPair{possible: true}
	isNeverMissing := false
	compareUndeclared := func(t *Type, other *Type, compare func(property *Type, entry *Type) *comparison) {
		for _, property := range c.getPropertiesOfType(t) {
			name := property.Name()
			if c.getPropertyOfType(other, name) != nil {
				continue
			}
			isRequired := !r.mayBeMissing(property)
			if info := c.getApplicableIndexInfoForName(other, name); info != nil {
				result.add(name, compare(c.getTypeOfSymbol(property), info.valueType), isRequired)
			} else {
				isNeverMissing = isNeverMissing || isRequired
			}
		}
	}
	for _, leftProperty := range c.getPropertiesOfType(left) {
		if rightProperty := c.getPropertyOfType(right, leftProperty.Name()); rightProperty != nil {
			result.add(leftProperty.Name(), r.compare(c.getTypeOfSymbol(leftProperty), c.getTypeOfSymbol(rightProperty)), true /*required*/)
		}
	}
	compareUndeclared(left, right, r.compare)
	compareUndeclared(right, left, func(property *Type, entry *Type) *comparison { return r.compare(entry, property) })
	leftInfo, leftOk := r.p.getIndexInfoOfDictionary(left)
	rightInfo, rightOk := r.p.getIndexInfoOfDictionary(right)
	if leftInfo != nil && rightInfo != nil {
		result.add("", r.compare(leftInfo.valueType, rightInfo.valueType), true /*required*/)
	}
	result.finish()
	if isNeverMissing {
		return &memberPair{different: [2]*Type{left, right}, parts: result.parts, rest: result.rest, blockers: result.blockers}
	}
	if !leftOk || !rightOk {
		// A dictionary with several types of keys isn't supported.
		result.mistaken = result.mayBeEqual()
		result.possible = false
		result.different = [2]*Type{left, right}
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
	s := &dataSearch{c: c, seen: make(map[dataSearchKey]bool)}
	result := dataResult{isData: s.isData(t, false /*open*/), grows: s.endless}
	if result.isData && result.grows {
		s = &dataSearch{c: c, seen: make(map[dataSearchKey]bool), byDeclaration: true}
		result.isData = s.isData(t, false /*open*/)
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

type dataSearchKey struct {
	t           *Type
	open        bool
	declaration *Type
}

type dataSearch struct {
	c     *Checker
	seen  map[dataSearchKey]bool
	depth int
	// Some parts weren't searched. The others can still have a function.
	endless bool
	// Ever larger types come from finitely many declarations. This search looks at each of them once, with its type parameters
	// instead of type arguments, and assumes that these stand for data. If the declaration then contains only data, so does the
	// type for all type arguments that are data: filling them in puts data in the place of data. This needs types whose parts
	// stay the same otherwise. That isn't so for a conditional type, a part `T["x"]` or a mapped type over the keys of a type
	// parameter, so the search fails for these. It also fails at its limit, so it never accepts a type that it didn't finish.
	byDeclaration bool
	declaration   *Type   // The declared type that is searched, or nil outside of declarations
	parameters    []*Type // Its type parameters
}

// isData is the method of the same name for a type that is only a constraint if open is set. The type argument can then have
// more properties.
func (s *dataSearch) isData(t *Type, open bool) bool {
	c := s.c
	t = c.getReducedType(t)
	if t == c.dataType || t.flags&TypeFlagsAny != 0 || isPrimitiveConversionType(t) || t.flags&TypeFlagsVoidLike != 0 {
		return true
	}
	if s.declaration != nil {
		switch {
		case t.flags&TypeFlagsTypeParameter != 0:
			return slices.Contains(s.parameters, t)
		case t.flags&(TypeFlagsConditional|TypeFlagsIndexedAccess|TypeFlagsSubstitution) != 0:
			return false
		}
	}
	if s.byDeclaration && c.isGenericMappedType(t) {
		return false
	}
	key := dataSearchKey{t, open, s.declaration}
	if s.seen[key] {
		// One part that contains a function decides the answer, so this one is part of itself or has no function.
		return true
	}
	if s.depth >= maxConversionDepth || len(s.seen) > maxConversionPlans {
		s.endless = true
		return !s.byDeclaration
	}
	s.seen[key] = true
	s.depth++
	defer func() { s.depth-- }()
	all := func(types []*Type, open bool) bool {
		return core.Every(types, func(t *Type) bool { return s.isData(t, open) })
	}
	switch {
	case t.flags&TypeFlagsUnion != 0:
		return all(t.Types(), open)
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
	case t.flags&TypeFlagsObject == 0:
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
	switch (&conversionPlanner{c: c}).kindOf(t) {
	case valueKindFunction:
		return false
	case valueKindArray:
		return all(c.getTypeArguments(t), open)
	}
	if s.byDeclaration && !open && t != s.declaration {
		if declaration, parameters, arguments := c.getDeclarationOfInstance(t); declaration != nil {
			return all(arguments, false /*open*/) && s.isDataDeclaration(declaration, parameters)
		}
	}
	isNominal := c.isNominalType(t)
	infos := c.getIndexInfosOfType(t)
	if open && !isNominal && !core.Some(infos, func(info *IndexInfo) bool { return info.keyType.flags&TypeFlagsString != 0 }) {
		return false
	}
	return core.Every(infos, func(info *IndexInfo) bool { return s.isData(info.valueType, open) }) &&
		core.Every(c.getPropertiesOfType(t), func(property *ast.Symbol) bool {
			// The methods of a class aren't part of its values.
			return isNominal && property.Flags()&ast.SymbolFlagsMethod != 0 || s.isData(c.getTypeOfSymbol(property), open && !isNominal)
		})
}

// isDataDeclaration reports whether a declared type is data for all type arguments that are.
func (s *dataSearch) isDataDeclaration(declaration *Type, parameters []*Type) bool {
	outer, outerParameters := s.declaration, s.parameters
	defer func() { s.declaration, s.parameters = outer, outerParameters }()
	s.declaration, s.parameters = declaration, parameters
	return s.isData(declaration, false /*open*/)
}

// getDeclarationOfInstance returns the declared type of which an object type is an instance, with its type parameters and the
// type arguments that replace them. The declaration is nil for other types, whose parts are known only by looking at them.
func (c *Checker) getDeclarationOfInstance(t *Type) (declaration *Type, parameters []*Type, arguments []*Type) {
	const anonymousInstance = ObjectFlagsAnonymous | ObjectFlagsInstantiated
	switch {
	case t.objectFlags&ObjectFlagsReference != 0 && t.Target().objectFlags&ObjectFlagsClassOrInterface != 0:
		parameters = t.TargetInterfaceType().TypeParameters()
		if arguments = c.getTypeArguments(t); len(parameters) == 0 || len(arguments) < len(parameters) {
			return nil, nil, nil
		}
		return t.Target(), parameters, arguments[:len(parameters)]
	case t.objectFlags&anonymousInstance == anonymousInstance && t.objectFlags&ObjectFlagsInstantiationExpressionType == 0 && t.Target() != nil:
		// See getObjectTypeInstantiation. An alias doesn't have the type parameters of a function around it.
		parameters = c.typeNodeLinks.Get(t.symbol.Declarations()[0]).getOuterTypeParameters()
		return t.Target(), parameters, core.Map(parameters, func(parameter *Type) *Type { return c.instantiateType(parameter, t.Mapper()) })
	}
	return nil, nil, nil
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

// comparesLiterals reports whether the numbers of either type come from literals that are compared with other types of numbers.
func (c *Checker) comparesLiterals(left *Type, right *Type) bool {
	leftKinds, rightKinds := c.getNumberKinds(left), c.getNumberKinds(right)
	return c.compareLiterals(&leftKinds, &rightKinds).widens() || c.compareLiterals(&rightKinds, &leftKinds).widens()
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

// narrowTypeByStaticEquality narrows a type by a comparison for which TypeScript's rules give a false type.
func (c *Checker) narrowTypeByStaticEquality(t *Type, valueType *Type, assumeTrue bool) (*Type, bool) {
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
	if !comparesLiterals {
		return nil, false
	}
	kinds, valueKinds := c.getNumberKinds(t), c.getNumberKinds(valueType)
	literals := c.compareLiterals(&valueKinds, &kinds)
	if t.flags&TypeFlagsUnknown != 0 || !literals.widens() || literals.isStrict() || c.compareLiterals(&kinds, &valueKinds) != (literalComparisons{}) {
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
			merged.literals[side].bigints = merged.literals[side].bigints.merge(literals.bigints)
			merged.literals[side].doubles = merged.literals[side].doubles.merge(literals.doubles)
			merged.kinds[side] = merged.kinds[side].merge(other.kinds[side])
		}
		merged.simple = merged.simple && other.simple
		merged.doubles = merged.doubles || other.doubles
		result.isOpen = result.isOpen || other.open && !use.strict
		for _, pair := range other.pairs {
			if pair.isOpaque || pair.matters() {
				pairs = append(pairs, pairUse{pair, use.strict || pair.isShared})
				result.isPartial = result.isPartial || pair.endless
			}
		}
	}
	p.planLiterals(result, &merged, isPart)
	result.parts, result.rest = p.planParts(pairs)
	if core.Some(result.getParts(), (*plannedComparison).hasConflict) {
		if others, ok := p.separate(pairs); ok {
			result.parts, result.rest, result.others = nil, nil, others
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

// addEqualityStep records a comparison for which the type arguments decide whether a literal widens.
func (w *conversionWalker) addEqualityStep(node *ast.Node) {
	c := w.c
	binary := node.AsBinaryExpression()
	left, right := c.getOperandsOfEquality(node)
	types := []*Type{left, right}
	if !w.dependsOnVersion(types...) {
		return
	}
	w.addStep(&versionStep{node: node, types: types, run: func(env *versionEnv) versionResult {
		// A type parameter isn't a literal type, also if it stands for one.
		arguments := core.Map(env.arguments, c.getBaseTypeOfLiteralType)
		fill := func(t *Type) *Type {
			if len(arguments) == 0 {
				return t
			}
			return c.getReducedType(c.instantiateType(t, newTypeMapper(env.parameters, arguments)))
		}
		filledLeft, filledRight := fill(left), fill(right)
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

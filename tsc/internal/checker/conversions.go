package checker

import (
	"math"
	"slices"
	"strconv"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
	"github.com/microsoft/TypeScript/tsc/internal/diagnostics"
	"github.com/microsoft/TypeScript/tsc/internal/printer"
)

// In ts-static, a value used at a type with fewer properties becomes a new value with exactly the properties
// of that type. This file decides how, in two parts:
//
//   - conversionWalker finds every expression whose value meets an expected type, or whose static type
//     mentions fewer properties than its value can have.
//   - conversionPlanner decides how to convert between two types, and whether anything would be dropped.
//
// The rules are defined in docs/ts-static/type-theory.md. Conversions that depend on a type parameter are planned for each
// version of a function, see versions.go. The labels of functions are in labels.go.

// The conversions of one source file, by the expression whose result is converted. The first one is carried out first.
type fileConversions map[*ast.Node][]*printer.Conversion

// getConversionsOfFile finds the conversions in a file and reports those that aren't possible.
func (c *Checker) getConversionsOfFile(file *ast.SourceFile) fileConversions {
	if conversions, ok := c.conversionsOfFile[file]; ok {
		return conversions
	}
	w := &conversionWalker{c: c, conversions: make(fileConversions), function: c.getGenericFunction(file.AsNode())}
	w.visit = w.visitNode
	file.AsNode().ForEachChild(w.visit)
	for _, moved := range slices.Backward(w.moved) {
		w.conversions[moved.node] = append(w.conversions[moved.node], moved.conversion)
	}
	for _, late := range w.late {
		w.conversions[late.node] = append(w.conversions[late.node], late.conversion)
	}
	if c.conversionsOfFile == nil {
		c.conversionsOfFile = make(map[*ast.SourceFile]fileConversions)
	}
	c.conversionsOfFile[file] = w.conversions
	return w.conversions
}

// An unfitConversion is a value that doesn't fit the type to which it would have to be converted.
type unfitConversion struct {
	node           *ast.Node
	source, target *Type
}

// reportUnfitConversions reports the conversions of a file that were left out because a value doesn't fit. The cause is usually
// an error that the checker has reported, but without one, the value would silently have a wrong type.
func (c *Checker) reportUnfitConversions(file *ast.SourceFile) {
	if (&staticRules{c: c, file: file}).hasErrorIn(file.AsNode()) {
		return
	}
	for _, unfit := range c.unfitConversions {
		if ast.GetSourceFileOfNode(unfit.node) == file {
			c.error(unfit.node, diagnostics.Converting_type_0_to_type_1_is_not_supported_yet, c.TypeToString(unfit.source), c.TypeToString(unfit.target))
		}
	}
}

type conversionPlanKind int32

const (
	conversionPlanKindPending conversionPlanKind = iota
	conversionPlanKindRecord
	conversionPlanKindDictionary
	conversionPlanKindArray
	conversionPlanKindFunction
	conversionPlanKindVoid
	conversionPlanKindDouble   // A `bigint` literal becomes a `double`
	conversionPlanKindDecimal  // A literal becomes a `decimal`
	conversionPlanKindUnion    // The source is a union, and each member has its own plan
	conversionPlanKindSplit    // One source type, of which each part converts to another member of the target
	conversionPlanKindChoice   // The source converts to one member of the target
	conversionPlanKindFirstFit // The value becomes the first member of the target that it fits, see fits.go
	conversionPlanKindBind     // A method is read from the value, see methods.go
	conversionPlanKindParts    // A text is split for an array pattern, see templateparts.go
	conversionPlanKindUnsupported
)

type conversionPlanKey struct {
	source *Type
	target *Type
	open   bool
	// The unions that decide about the labels of functions before and after the conversion, see labels.go. They are the
	// types themselves unless the value is a part of a member of a union.
	sourceUnion *Type
	targetUnion *Type
	// If this isn't nil, the plan is only for the values that fit the target, see fits.go. It is the type of the whole value,
	// of which the source can be a member.
	tested *Type
	// If this isn't nil, the source and the target depend on type parameters, and it says what these stand for. The unions
	// don't depend on them.
	env *versionEnv
}

// A conversionPlan describes the conversion between two types. A nil plan leaves the value as it is, and so
// does a plan that turns out not to be needed.
type conversionPlan struct {
	conversionPlanKey
	kind       conversionPlanKind
	properties []conversionPlanProperty
	// The elements of an array or tuple, the parameters of a function, the parts of a union or split, or the
	// only plan of a choice.
	elements       []*conversionPlan
	members        []*Type // The types that tell the elements of a union or split apart
	rest           *conversionPlan
	hasRest        bool
	result         *conversionPlan
	dropResult     bool
	label          int    // The label of the resulting function, or -1
	isRead         bool   // This plan is for the parts that are read from a value, see getReadPlan
	keepsOthers    bool   // A record keeps the properties that aren't listed
	noPrototype    bool   // A record or dictionary is copied to an object without a prototype, see inherited.go
	isString       bool   // The elements are the characters of a string
	omitsUndefined bool   // A dictionary loses the properties that are undefined
	exactNumber    string // The `decimal`, if the value of the literal is rounded

	drops     bool        // This plan changes the value even if none of its parts do
	relabels  bool        // This plan changes the label of a function
	needed    bool        // This plan changes some value
	loss      *memberLoss // The value loses something that a later member of the target would keep
	problem   *diagnostics.Message
	converted bool
	output    *printer.Conversion
}

type conversionPlanProperty struct {
	name           string
	optional       bool
	omitsUndefined bool // The result has no such property if it is undefined
	plan           *conversionPlan
}

// Two types that are nested deeper than this, or need more new plans, are taken to grow without end.
const (
	maxConversionDepth = 50
	maxConversionPlans = 5000
)

// getConversionPlan plans the conversion of a value from source to target, which must be assignable.
// If open is set, the value may have properties that source doesn't declare, because it was reached through
// the constraint of a type parameter.
func (c *Checker) getConversionPlan(source *Type, target *Type, open bool) *conversionPlan {
	return (&conversionPlanner{c: c}).getPlan(source, target, source, open)
}

// getPlan is getConversionPlan for a value whose functions have the labels of sourceUnion.
func (p *conversionPlanner) getPlan(source *Type, target *Type, sourceUnion *Type, open bool) *conversionPlan {
	plan := p.buildIn(source, target, sourceUnion, p.fill(target), open)
	p.finish()
	if plan == nil || !plan.needed {
		return nil
	}
	return plan
}

type conversionPlanner struct {
	c     *Checker
	plans []*conversionPlan // Plans that aren't finished
	depth int
	env   *versionEnv // What the type parameters stand for, if this is known
	match *ast.Node   // The call of `match` that is being checked
	// Only methods are bound, because the value was reached through the constraint of a type parameter, see buildRead.
	onlyMethods bool
	// The type of the value comes from a type parameter with a constraint, so the function doesn't show what gets lost, see ticket 202.
	ignoresLoss bool
	// The conversion of types that grow which is being planned, those that failed around the current types, and what has to hold
	// for those that were found, see staticgrowing.go.
	growing       *growingConversion
	growingDepth  int
	notSteady     []declarationPair
	growingChecks []growingCheck
	unsteadyFits  map[declarationPair]int // See fitsByConversion
}

func (p *conversionPlanner) build(source *Type, target *Type, open bool) *conversionPlan {
	if p.growing != nil {
		return p.buildGrowingPart(source, target)
	}
	return p.buildIn(source, target, p.fill(source), p.fill(target), open)
}

// buildIn is build for a part of a value, whose functions have the labels of a larger union.
func (p *conversionPlanner) buildIn(source *Type, target *Type, sourceUnion *Type, targetUnion *Type, open bool) *conversionPlan {
	source = p.normalize(source)
	target = p.normalize(target)
	if source.flags&(TypeFlagsAny|TypeFlagsNever) != 0 || target.flags&(TypeFlagsAnyOrUnknown|TypeFlagsNonPrimitive) != 0 {
		return nil
	}
	if !open {
		notSteady := len(p.notSteady)
		defer func() { p.notSteady = p.notSteady[:notSteady] }()
		if plan, ok := p.buildGrowing(source, target, p.getLabelledUnion(p.fill(source), sourceUnion), p.getLabelledUnion(p.fill(target), targetUnion)); ok {
			return plan
		}
	}
	if p.env != nil {
		return p.buildInVersion(source, target, sourceUnion, targetUnion)
	}
	if open {
		// The type argument may have no labels where its constraint has some.
		sourceUnion = source
	}
	key := conversionPlanKey{
		source: source, target: target, open: open,
		sourceUnion: p.getLabelledUnion(source, sourceUnion), targetUnion: p.getLabelledUnion(target, targetUnion),
	}
	if open && maybeVoid(source) {
		// The function that was called can return anything where its constraint says `void`.
		return p.plan(key, func(plan *conversionPlan) {
			if source.flags&TypeFlagsVoid != 0 {
				plan.kind = conversionPlanKindVoid
				plan.drops = true
			} else {
				plan.fail(diagnostics.Converting_type_0_to_type_1_depends_on_a_type_parameter_which_is_not_supported_yet)
			}
		})
	}
	if source == target && key.sourceUnion == key.targetUnion && (!open || p.isGeneric(source)) {
		return nil
	}
	if everyType(source, isPrimitiveConversionType) && p.isPrimitiveConversion(source, target) &&
		(source == target || !someType(source, func(t *Type) bool { return p.c.getConvertedNumber(t, target) != nil })) {
		return nil
	}
	if !open && key.sourceUnion == source && key.targetUnion == target && p.c.isIdenticalWithoutParts(source, target) && !p.mayMentionLabels(source) &&
		!p.searchParts(source, true /*functions*/, true /*limit*/, p.hidesArguments) {
		return nil
	}
	return p.plan(key, func(plan *conversionPlan) {
		if source.flags&TypeFlagsUnion != 0 {
			plan.kind = conversionPlanKindUnion
			for _, member := range source.Types() {
				memberTarget := target
				if source == target && !open {
					// Only labels change, so the value stays in its member, even if an earlier one would take it.
					memberTarget = member
				}
				plan.members = append(plan.members, member)
				plan.elements = append(plan.elements, p.buildIn(member, memberTarget, key.sourceUnion, key.targetUnion, open))
			}
			return
		}
		p.fillMember(plan)
	})
}

// plan returns the plan for two types, and calls fill for a new one. The plan is recorded before it is
// filled, so recursive types end here.
func (p *conversionPlanner) plan(key conversionPlanKey, fill func(plan *conversionPlan)) *conversionPlan {
	if plan, ok := p.c.conversionPlans[key]; ok {
		return plan
	}
	plan := &conversionPlan{conversionPlanKey: key, label: -1}
	if p.c.conversionPlans == nil {
		p.c.conversionPlans = make(map[conversionPlanKey]*conversionPlan)
	}
	p.c.conversionPlans[key] = plan
	p.plans = append(p.plans, plan)
	if p.depth >= maxConversionDepth || len(p.plans) > maxConversionPlans {
		plan.fail(diagnostics.Converting_type_0_to_type_1_needs_ever_larger_types)
		return plan
	}
	p.depth++
	fill(plan)
	p.depth--
	return plan
}

func (plan *conversionPlan) fail(problem *diagnostics.Message) {
	plan.kind = conversionPlanKindUnsupported
	plan.problem = problem
	plan.drops = true
}

// normalize replaces accesses of mapped types with a known key.
func (p *conversionPlanner) normalize(t *Type) *Type {
	return p.c.joinFunctionTypes(p.c.replaceKnownEntries(p.c.getReducedType(t)))
}

func isPrimitiveConversionType(t *Type) bool {
	return t.flags&(TypeFlagsPrimitive|TypeFlagsNever|TypeFlagsTemplateLiteral|TypeFlagsStringMapping|TypeFlagsIndex) != 0
}

// isPrimitiveConversion reports whether a primitive value matches the primitive members of the target.
func (p *conversionPlanner) isPrimitiveConversion(source *Type, target *Type) bool {
	return p.c.isTypeAssignableTo(source, p.c.filterType(target, func(t *Type) bool { return isPrimitiveConversionType(p.constraintOf(t)) }))
}

func isVoidOrNever(t *Type) bool {
	return t.flags&(TypeFlagsVoidLike|TypeFlagsNever) != 0
}

func maybeVoid(t *Type) bool {
	return someType(t, func(t *Type) bool { return t.flags&TypeFlagsVoid != 0 })
}

// isGeneric reports whether the properties of a type, or of a member of a union, depend on a type parameter.
func (p *conversionPlanner) isGeneric(t *Type) bool {
	return someType(t, func(t *Type) bool {
		return !isPrimitiveConversionType(t) && (t.flags&TypeFlagsInstantiable != 0 || p.c.isGenericObjectType(t))
	})
}

func (p *conversionPlanner) constraintOf(t *Type) *Type {
	if p.isGeneric(t) {
		t = p.normalize(t)
		if constraint := p.getConstraintOfOmit(t); constraint != nil {
			return constraint
		}
		if constraint := p.c.getBaseConstraintOfType(t); constraint != nil {
			return constraint
		}
		return p.c.unknownType
	}
	return t
}

// fillMember plans the conversion of a type that isn't a union.
func (p *conversionPlanner) fillMember(plan *conversionPlan) {
	source, target, open := plan.source, plan.target, plan.open
	targets := target.Distributed()
	if p.isGeneric(source) {
		first, isUndecided := p.firstMatch(source, targets)
		if isUndecided {
			plan.fail(diagnostics.Converting_type_0_to_type_1_needs_ever_larger_types)
			return
		}
		if first != nil && (p.c.isTypeIdenticalTo(source, first) || p.c.isTypeIdenticalTo(p.getMatchedType(source), first)) {
			// A value that has type T is unchanged, also if `match` ruled out some values of T.
			plan.kind = conversionPlanKindChoice
			plan.elements = []*conversionPlan{nil}
			return
		}
		constraint := p.constraintOf(source)
		if everyType(constraint, isPrimitiveConversionType) && p.isGeneric(target) {
			plan.kind = conversionPlanKindChoice
			plan.elements = []*conversionPlan{nil}
			return
		}
		if p.isGeneric(target) && first != nil && !p.isGeneric(first) {
			if constraint.flags&TypeFlagsUnion == 0 {
				p.checkChoice(plan, constraint, first, targets)
			}
			target = first
		}
		if own := p.c.getConstraintWithOwnTypes(source, target); own != nil && !p.c.isTypeAssignableTo(constraint, target) {
			if p.mayMentionLabels(constraint) {
				// The type argument may have no labels where the target has some.
				plan.fail(diagnostics.Converting_type_0_to_type_1_depends_on_a_type_parameter_which_is_not_supported_yet)
				return
			}
			constraint = own
		}
		if p.isGeneric(target) || p.isGeneric(constraint) || !p.c.isTypeAssignableTo(constraint, target) {
			plan.fail(diagnostics.Converting_type_0_to_type_1_depends_on_a_type_parameter_which_is_not_supported_yet)
			return
		}
		plan.kind = conversionPlanKindChoice
		plan.elements = []*conversionPlan{p.buildIn(constraint, target, constraint, plan.targetUnion, true /*open*/)}
		return
	}
	if isPrimitiveConversionType(source) {
		if p.c.becomesDouble(source, target) {
			plan.kind = conversionPlanKindDouble
			plan.drops = true
			return
		}
		if p.c.becomesDecimal(source, target) {
			plan.kind = conversionPlanKindDecimal
			plan.drops = true
			if source.flags&TypeFlagsNumberLiteral != 0 {
				plan.exactNumber = source.AsLiteralType().exactNumber
			}
			return
		}
		if p.isPrimitiveConversion(source, target) {
			plan.kind = conversionPlanKindChoice
			plan.elements = []*conversionPlan{nil}
			return
		}
		plan.fail(diagnostics.Type_0_cannot_be_converted_to_type_1_because_they_are_different_kinds_of_values)
		return
	}

	// The members that a value of the source type could fit, going by its contents.
	candidates := core.Filter(targets, func(t *Type) bool { return p.mayFit(source, t, open, 0) })
	match, isUndecided := p.firstMatch(source, candidates)
	switch {
	case isUndecided:
		plan.fail(diagnostics.Converting_type_0_to_type_1_needs_ever_larger_types)
	case len(candidates) == 0:
		plan.fail(diagnostics.Type_0_cannot_be_converted_to_type_1_because_they_are_different_kinds_of_values)
	case match == nil:
		// No member takes the whole type, so a property with a union of types decides.
		members := candidates
		candidates, isUndecided = p.selectPartTargets(source, candidates)
		if isUndecided {
			plan.fail(diagnostics.Converting_type_0_to_type_1_needs_ever_larger_types)
			return
		}
		if len(candidates) == 0 {
			plan.fail(diagnostics.Converting_type_0_to_type_1_is_not_supported_yet)
			return
		}
		plan.kind = conversionPlanKindSplit
		for _, candidate := range candidates {
			plan.members = append(plan.members, candidate)
			key := plan.conversionPlanKey
			key.target, key.targetUnion = candidate, p.getLabelledUnion(candidate, plan.targetUnion)
			plan.elements = append(plan.elements, p.plan(key, p.fillPart))
		}
		p.checkSplit(plan, candidates, members)
	case len(candidates) == 1 && target.flags&TypeFlagsUnion == 0:
		if p.isGeneric(target) {
			plan.fail(diagnostics.Converting_type_0_to_type_1_depends_on_a_type_parameter_which_is_not_supported_yet)
			return
		}
		p.fillSingle(plan)
	default:
		// Only the types that are known here decide, before any type argument is filled in.
		plan.kind = conversionPlanKindChoice
		plan.elements = []*conversionPlan{p.buildIn(source, match, plan.sourceUnion, plan.targetUnion, open)}
		p.checkChoice(plan, source, match, candidates)
	}
}

// firstMatch returns the one of several types that takes the whole source type: the source itself if it is one of them, or else the
// first to which it converts, or nil. It is undecided if the source could also convert to an earlier type, because comparing them
// finds no end.
func (p *conversionPlanner) firstMatch(source *Type, targets []*Type) (match *Type, isUndecided bool) {
	if len(targets) > 1 {
		if member := p.c.findIdentical(source, targets); member != nil {
			return member, false
		}
	}
	for _, t := range targets {
		if !p.mayFit(source, t, false /*open*/, 0) {
			continue
		}
		if p.c.isTypeAssignableTo(source, t) {
			return t, false
		}
		if p.c.isEndlessComparison(source, t) {
			return nil, true
		}
	}
	return nil, false
}

// selectPartTargets removes the members of a union that no part of a record or tuple converts to first. A part has one
// type of the union for each property, such as one literal. As in firstMatch, the answer can be undecided.
func (p *conversionPlanner) selectPartTargets(source *Type, candidates []*Type) (selected []*Type, isUndecided bool) {
	c := p.c
	if p.kindOf(source) != valueKindRecord && !isTupleType(source) || core.Some(candidates, p.isGeneric) {
		return candidates, false
	}
	properties := p.getDataProperties(source)
	// The types that a property has in the parts that convert to the target.
	getTypes := func(prop *ast.Symbol, target *Type) []*Type {
		types := p.getPartTypes(prop)
		targetProp := c.getPropertyOfType(target, prop.Name())
		if targetProp == nil {
			// A tuple can't drop an element.
			return core.IfElse(isTupleType(source), nil, types)
		}
		return core.Filter(types, func(t *Type) bool {
			if p.partConvertsTo(t, targetProp) {
				return true
			}
			if t == c.missingType || !c.isEndlessComparison(t, c.getNonMissingTypeOfSymbol(targetProp)) {
				return false
			}
			isUndecided = true
			return true
		})
	}
	minLength, maxLength, _ := p.getLengths(source)
	converts := func(target *Type) bool {
		if minTarget, maxTarget, ok := p.getLengths(target); isTupleType(source) && (!ok || minLength < minTarget || maxLength > maxTarget) {
			return false
		}
		return core.Every(properties, func(prop *ast.Symbol) bool { return len(getTypes(prop, target)) != 0 })
	}
	takesPartsOf := func(target *Type, other *Type) bool {
		return core.Every(properties, func(prop *ast.Symbol) bool {
			types := getTypes(prop, target)
			return core.Every(getTypes(prop, other), func(t *Type) bool { return slices.Contains(types, t) })
		})
	}
	for _, t := range candidates {
		isUndecided = false
		if !converts(t) {
			continue
		}
		if isUndecided {
			return nil, true
		}
		if !core.Some(selected, func(earlier *Type) bool { return takesPartsOf(earlier, t) }) {
			selected = append(selected, t)
		}
	}
	if len(selected) == 0 && !isTupleType(source) {
		return candidates, false
	}
	return selected, false
}

// getPartTypes returns the types that a property has in the parts of a record or tuple. For an optional property, one of them
// is the missing type, which a union that contains `undefined` doesn't mention.
func (p *conversionPlanner) getPartTypes(prop *ast.Symbol) []*Type {
	types := core.Filter(p.c.getNonMissingTypeOfSymbol(prop).Distributed(), func(t *Type) bool { return t.flags&TypeFlagsNever == 0 })
	if prop.Flags()&ast.SymbolFlagsOptional != 0 {
		types = append(types, p.c.missingType)
	}
	return types
}

// partConvertsTo reports whether one of these types converts to a property of the target.
func (p *conversionPlanner) partConvertsTo(t *Type, target *ast.Symbol) bool {
	if t == p.c.missingType || t.flags&TypeFlagsUndefined != 0 && target.Flags()&ast.SymbolFlagsOptional != 0 {
		return target.Flags()&ast.SymbolFlagsOptional != 0
	}
	return p.c.isTypeAssignableTo(t, p.c.getNonMissingTypeOfSymbol(target))
}

// fillPart plans the conversion of the values of a record type that match one member of a union.
func (p *conversionPlanner) fillPart(plan *conversionPlan) {
	if p.isGeneric(plan.target) {
		plan.fail(diagnostics.Converting_type_0_to_type_1_depends_on_a_type_parameter_which_is_not_supported_yet)
		return
	}
	switch {
	case p.kindOf(plan.source) == valueKindRecord && p.kindOf(plan.target) == valueKindRecord:
		p.fillRecord(plan)
	case isTupleType(plan.source) && isTupleType(plan.target):
		p.fillArray(plan)
	default:
		plan.fail(diagnostics.Converting_type_0_to_type_1_is_not_supported_yet)
	}
}

// getDataProperties returns the properties of a record, or the fixed elements of a tuple.
func (p *conversionPlanner) getDataProperties(t *Type) []*ast.Symbol {
	properties := p.c.getPropertiesOfType(t)
	if p.kindOf(t) == valueKindArray {
		return core.Filter(properties, p.c.isSymbolWithNumericName)
	}
	return properties
}

type valueKind int32

const (
	valueKindRecord valueKind = iota
	valueKindArray
	valueKindFunction
	valueKindNominal
	valueKindOther
)

func (p *conversionPlanner) kindOf(t *Type) valueKind {
	switch {
	case t.flags&(TypeFlagsObject|TypeFlagsIntersection) == 0:
		return valueKindOther
	case p.c.isNominalType(t):
		return valueKindNominal
	case p.c.isArrayOrTupleType(t):
		return valueKindArray
	case len(p.c.getSignaturesOfType(t, SignatureKindCall)) != 0 || len(p.c.getSignaturesOfType(t, SignatureKindConstruct)) != 0:
		return valueKindFunction
	}
	return valueKindRecord
}

func (p *conversionPlanner) fillSingle(plan *conversionPlan) {
	switch p.kindOf(plan.source) {
	case valueKindRecord:
		p.fillRecord(plan)
	case valueKindArray:
		p.fillArray(plan)
	case valueKindFunction:
		p.fillFunction(plan)
	case valueKindNominal:
		// The value has no undeclared properties, also if it was reached through a constraint.
		plan.kind = conversionPlanKindChoice
		plan.elements = []*conversionPlan{nil}
	default:
		plan.fail(diagnostics.Converting_type_0_to_type_1_is_not_supported_yet)
	}
}

// buildPart plans the conversion of a property or element for the plan of the value that contains it.
func (p *conversionPlanner) buildPart(plan *conversionPlan, key partKey, source *Type, target *Type) *conversionPlan {
	if p.growing != nil {
		return p.buildGrowingPart(source, target)
	}
	if !p.c.isTypeAssignableTo(source, target) {
		// Only the part of the property's type that belongs to this member of the target.
		source = p.c.filterType(source, func(t *Type) bool { return p.mayFit(t, target, plan.open, 0) })
		if source.flags&TypeFlagsNever != 0 || !p.c.isTypeAssignableTo(source, target) {
			plan.fail(diagnostics.Converting_type_0_to_type_1_is_not_supported_yet)
			return nil
		}
	}
	return p.buildIn(source, target, p.getPartUnion(p.fill(plan.source), plan.sourceUnion, key), p.getPartUnion(p.fill(plan.target), plan.targetUnion, key), plan.open)
}

func (p *conversionPlanner) fillRecord(plan *conversionPlan) {
	c := p.c
	source, target, open := plan.source, plan.target, plan.open
	targetIndexInfos := c.getIndexInfosOfType(target)
	sourceIndexInfos := c.getIndexInfosOfType(source)
	plan.kind = conversionPlanKindRecord
	plan.drops = open

	targetType := func(name string) *Type {
		if prop := c.getPropertyOfType(target, name); prop != nil {
			return c.removeMissingType(c.getTypeOfSymbol(prop), prop.Flags()&ast.SymbolFlagsOptional != 0)
		}
		if info := c.getApplicableIndexInfoForName(target, name); info != nil {
			return info.valueType
		}
		return nil
	}

	if len(targetIndexInfos) != 0 {
		// The result keeps every property.
		plan.kind = conversionPlanKindDictionary
		if open {
			plan.fail(diagnostics.Converting_type_0_to_type_1_depends_on_a_type_parameter_which_is_not_supported_yet)
			return
		}
		if len(sourceIndexInfos) > 1 {
			plan.fail(diagnostics.Converting_type_0_to_type_1_is_not_supported_yet)
			return
		}
		for _, info := range sourceIndexInfos {
			targetInfo := c.getApplicableIndexInfo(target, info.keyType)
			if targetInfo == nil {
				plan.fail(diagnostics.Converting_type_0_to_type_1_is_not_supported_yet)
				return
			}
			valueType, omitsUndefined := p.splitUndefinedEntry(info.valueType, targetInfo.valueType)
			plan.omitsUndefined = plan.omitsUndefined || omitsUndefined
			plan.rest = p.buildPart(plan, partKey{isRest: true}, valueType, targetInfo.valueType)
			if plan.kind == conversionPlanKindUnsupported {
				return
			}
		}
	} else if len(sourceIndexInfos) != 0 {
		plan.drops = true
	}

	for _, prop := range c.getPropertiesOfType(source) {
		propTarget := targetType(prop.Name())
		if propTarget == nil {
			plan.drops = true
			if plan.kind == conversionPlanKindDictionary {
				plan.fail(diagnostics.Converting_type_0_to_type_1_is_not_supported_yet)
				return
			}
			continue
		}
		optional := prop.Flags()&ast.SymbolFlagsOptional != 0
		propType := c.removeMissingType(c.getTypeOfSymbol(prop), optional)
		omitsUndefined := false
		if targetProp := c.getPropertyOfType(target, prop.Name()); !optional && (targetProp == nil || targetProp.Flags()&ast.SymbolFlagsOptional != 0) {
			split := core.IfElse(targetProp == nil, p.splitUndefinedEntry, p.splitUndefined)
			propType, omitsUndefined = split(propType, propTarget)
		}
		plan.drops = plan.drops || omitsUndefined
		if omitsUndefined && propType.flags&TypeFlagsNever != 0 && plan.kind == conversionPlanKindRecord {
			// The property is always left out.
			continue
		}
		propPlan := p.buildPart(plan, propertyKey(prop.Name()), propType, propTarget)
		if plan.kind == conversionPlanKindUnsupported {
			return
		}
		plan.properties = append(plan.properties, conversionPlanProperty{name: prop.Name(), optional: optional, omitsUndefined: omitsUndefined, plan: propPlan})
	}
	for _, prop := range c.getPropertiesOfType(target) {
		if c.getPropertyOfType(source, prop.Name()) != nil {
			continue
		}
		if info := c.getApplicableIndexInfoForName(source, prop.Name()); info != nil {
			propType, omitsUndefined := p.splitUndefined(info.valueType, targetType(prop.Name()))
			plan.drops = plan.drops || omitsUndefined
			propPlan := p.buildPart(plan, propertyKey(prop.Name()), propType, targetType(prop.Name()))
			if plan.kind == conversionPlanKindUnsupported {
				return
			}
			plan.properties = append(plan.properties, conversionPlanProperty{name: prop.Name(), optional: true, omitsUndefined: omitsUndefined, plan: propPlan})
		} else if open {
			// The type argument may declare this property.
			plan.fail(diagnostics.Type_0_cannot_be_converted_to_type_1_because_the_type_argument_can_have_an_optional_property_of_1_with_another_type)
			return
		}
	}
	if plan.kind == conversionPlanKindDictionary {
		// A dictionary is copied with all its properties, so either all or none of them can be `undefined`.
		plan.omitsUndefined = plan.omitsUndefined || core.Some(plan.properties, func(property conversionPlanProperty) bool { return property.omitsUndefined })
		plan.drops = plan.drops || plan.omitsUndefined
		if plan.omitsUndefined && (core.Some(c.getPropertiesOfType(target), func(prop *ast.Symbol) bool { return p.acceptsUndefined(targetType(prop.Name())) }) ||
			core.Some(targetIndexInfos, func(info *IndexInfo) bool { return p.acceptsUndefined(info.valueType) })) {
			plan.fail(diagnostics.Converting_type_0_to_type_1_is_not_supported_yet)
		}
	}
}

// splitUndefined removes `undefined` from the type of a property that the target can leave out, and reports whether the
// value can be `undefined`, so that the property has to be left out.
func (p *conversionPlanner) splitUndefined(source *Type, target *Type) (*Type, bool) {
	if !p.c.static || p.acceptsUndefined(target) {
		return source, false
	}
	defined := p.c.withoutUndefined(source)
	if p.growing != nil {
		if p.keepsUndefinedWhileGrowing(source, target) {
			return source, false
		}
		return defined, p.omitsUndefinedWhileGrowing(defined, defined != source, target)
	}
	filled := p.fill(defined)
	return defined, defined != source || p.acceptsUndefined(filled) || p.argumentMayBeUndefined(filled)
}

// getElementTypeAt returns the type of an element, or nil if there is none. Elements after a rest element
// aren't distinguished.
func (p *conversionPlanner) getElementTypeAt(t *Type, index int) *Type {
	if isTupleType(t) {
		tuple := t.TargetTupleType()
		if index < tuple.fixedLength {
			return p.c.removeMissingType(p.c.getTypeArguments(t)[index], tuple.elementInfos[index].flags&ElementFlagsOptional != 0)
		}
		return p.c.getElementTypeOfSliceOfTupleType(t, tuple.fixedLength, 0, false, false)
	}
	return p.c.getElementTypeOfArrayType(t)
}

func (p *conversionPlanner) fillArray(plan *conversionPlan) {
	plan.kind = conversionPlanKindArray
	fixedLength := 0
	for _, t := range []*Type{plan.source, plan.target} {
		if isTupleType(t) {
			tuple := t.TargetTupleType()
			fixedLength = max(fixedLength, tuple.fixedLength)
			if tuple.combinedFlags&ElementFlagsVariadic != 0 {
				plan.fail(diagnostics.Converting_type_0_to_type_1_depends_on_a_type_parameter_which_is_not_supported_yet)
				return
			}
			if tuple.fixedLength < len(tuple.elementInfos)-1 {
				plan.fail(diagnostics.Converting_type_0_to_type_1_is_not_supported_yet)
				return
			}
		}
	}
	convertElement := func(index int, partial bool) *conversionPlan {
		source := p.getElementTypeAt(plan.source, index)
		target := p.getElementTypeAt(plan.target, index)
		if source == nil || target == nil {
			return nil
		}
		if !partial && p.growing == nil && !p.c.isTypeAssignableTo(source, target) {
			plan.fail(diagnostics.Converting_type_0_to_type_1_is_not_supported_yet)
			return nil
		}
		return p.buildPart(plan, elementKey(index), source, target)
	}
	for i := range fixedLength {
		element := convertElement(i, true /*partial*/)
		if plan.kind == conversionPlanKindUnsupported {
			return
		}
		plan.elements = append(plan.elements, element)
	}
	plan.rest = convertElement(fixedLength, false /*partial*/)
}

// hadRestParameter reports whether a signature comes from a generic function that accepts any number of arguments, such as
// `<A extends double[]>(...a: A) => A`. With `A = [double]`, its type mentions only one, but the function still sees all.
//
// The type of such a function can be identical to one without this property. Only the signature remembers it.
func (p *conversionPlanner) hadRestParameter(signature *Signature) bool {
	for ; signature != nil; signature = signature.target {
		if len(signature.TypeParameters()) != 0 && p.c.hasEffectiveRestParameter(signature) {
			return true
		}
	}
	return false
}

// hidesArguments reports whether a function would see arguments that its type doesn't mention.
func (p *conversionPlanner) hidesArguments(t *Type) bool {
	if p.kindOf(t) != valueKindFunction {
		return false
	}
	signature := p.getSingleSignature(t)
	return signature != nil && !p.c.hasEffectiveRestParameter(signature) && p.hadRestParameter(signature)
}

func (p *conversionPlanner) fillFunction(plan *conversionPlan) {
	c := p.c
	plan.label = p.getLabelIn(p.fill(plan.target), plan.targetUnion)
	plan.relabels = plan.label >= 0 && (plan.open || plan.label != p.getLabelIn(p.fill(plan.source), plan.sourceUnion))
	if plan.source == plan.target && !plan.open {
		plan.kind = conversionPlanKindFunction
		return
	}
	sourceSignature := p.getSingleSignature(plan.source)
	targetSignature := p.getSingleSignature(plan.target)
	if sourceSignature == nil || targetSignature == nil {
		plan.fail(diagnostics.Converting_type_0_to_type_1_is_not_supported_yet)
		return
	}
	if len(sourceSignature.TypeParameters()) != 0 && !core.Same(sourceSignature.TypeParameters(), targetSignature.TypeParameters()) {
		sourceSignature = c.instantiateSignatureInContextOf(sourceSignature, targetSignature, nil /*inferenceContext*/, c.compareTypesAssignable)
		if change := p.findChangedLabels(sourceSignature); change != nil {
			// The function is a value, so it has no version for this type.
			plan.fail(core.IfElse(change.endless, diagnostics.Converting_type_0_to_type_1_needs_ever_larger_types, diagnostics.With_these_type_arguments_type_0_becomes_1_which_this_generic_function_cannot_produce))
			return
		}
	}
	plan.kind = conversionPlanKindFunction
	// The type argument may be a function with further optional parameters.
	plan.drops = plan.open

	sourceCount := c.getParameterCount(sourceSignature)
	targetCount := c.getParameterCount(targetSignature)
	sourceHasRest := c.hasEffectiveRestParameter(sourceSignature)
	targetHasRest := c.hasEffectiveRestParameter(targetSignature)
	sourceRestType := c.getNonArrayRestType(sourceSignature)
	targetRestType := c.getNonArrayRestType(targetSignature)
	if (sourceRestType != nil || targetRestType != nil) && sourceRestType != targetRestType {
		_, maxSource, okSource := p.getLengthsOfUnion(sourceRestType)
		minLength, maxLength, okTarget := p.getLengthsOfUnion(targetRestType)
		switch {
		case !okSource || !okTarget:
			plan.fail(diagnostics.Converting_type_0_to_type_1_depends_on_a_type_parameter_which_is_not_supported_yet)
			return
		case sourceRestType != nil:
			// The type of one argument can decide how another is converted, so they are converted together.
			arguments := p.build(c.getRestTypeAtPosition(targetSignature, 0, false), c.getRestTypeAtPosition(sourceSignature, 0, false), false /*open*/)
			result := p.build(c.getReturnTypeOfSignature(sourceSignature), c.getReturnTypeOfSignature(targetSignature), plan.open)
			// The source accepts more arguments than the target passes, or its result has to be dropped.
			hasMore := !targetHasRest && maxSource > targetCount-(sourceCount-1) ||
				targetRestType != nil && maxSource > maxLength+targetCount-sourceCount
			dropsResult := maybeVoid(c.getReturnTypeOfSignature(targetSignature)) && !everyType(c.getReturnTypeOfSignature(sourceSignature), isVoidOrNever)
			plan.drops = plan.drops || hasMore || dropsResult
			// Needed only if one of them is.
			plan.elements = []*conversionPlan{arguments, result}
			plan.problem = diagnostics.Converting_type_0_to_type_1_is_not_supported_yet
			return
		case maxLength == math.MaxInt || minLength != maxLength && sourceHasRest:
			plan.fail(diagnostics.Converting_type_0_to_type_1_is_not_supported_yet)
			return
		}
		if core.Some(sourceSignature.parameters, func(parameter *ast.Symbol) bool { return p.mayMentionLabels(c.getTypeOfSymbol(parameter)) }) &&
			p.build(c.getRestTypeAtPosition(targetSignature, 0, false), c.getRestTypeAtPosition(sourceSignature, 0, false), false /*open*/) != nil {
			// The label of one argument can depend on another argument.
			plan.fail(diagnostics.Converting_type_0_to_type_1_is_not_supported_yet)
			return
		}
		// Each argument is converted on its own, because the source doesn't relate its parameters to each other.
		targetHasRest = false
		targetCount += maxLength - 1
	}
	if !targetHasRest && (sourceHasRest || sourceCount > targetCount || p.hadRestParameter(sourceSignature)) {
		// Without a wrapper, a later conversion could pass arguments of other types to these parameters.
		plan.drops = true
	}
	convertParameter := func(index int) *conversionPlan {
		sourceType := c.tryGetTypeAtPosition(sourceSignature, index)
		if sourceType == nil {
			return nil
		}
		targetType := c.getTypeAtPosition(targetSignature, index)
		if plan.open && p.hasProperties(sourceType) {
			// The type argument may accept a type with fewer properties.
			plan.fail(diagnostics.Converting_type_0_to_type_1_depends_on_a_type_parameter_which_is_not_supported_yet)
			return nil
		}
		return p.build(targetType, sourceType, false /*open*/)
	}
	parameterCount := targetCount
	if targetHasRest {
		// Parameters of the source that overlap the rest parameter of the target are passed one by one, but
		// only up to the given number of arguments, so they must all be converted in the same way.
		parameterCount--
		plan.hasRest = true
	}
	for i := range parameterCount {
		plan.elements = append(plan.elements, convertParameter(i))
	}
	if targetHasRest {
		plan.rest = convertParameter(parameterCount)
		for i := parameterCount + 1; i < sourceCount; i++ {
			if other := convertParameter(i); other != plan.rest {
				// Needed only if one of them is.
				plan.elements = append(plan.elements, other)
				plan.problem = diagnostics.Converting_type_0_to_type_1_is_not_supported_yet
			}
		}
	}
	if plan.kind == conversionPlanKindUnsupported {
		return
	}

	sourceResult := c.getReturnTypeOfSignature(sourceSignature)
	targetResult := c.getReturnTypeOfSignature(targetSignature)
	if targetResult.flags&TypeFlagsVoid != 0 {
		if plan.open || !everyType(sourceResult, isVoidOrNever) {
			plan.dropResult = true
			plan.drops = true
		}
		return
	}
	plan.result = p.build(sourceResult, targetResult, plan.open)
}

func (p *conversionPlanner) getSingleSignature(t *Type) *Signature {
	signatures := p.c.getSignaturesOfType(t, SignatureKindCall)
	if len(signatures) != 1 || len(p.c.getSignaturesOfType(t, SignatureKindConstruct)) != 0 || len(p.c.getPropertiesOfType(t)) != 0 {
		return nil
	}
	return signatures[0]
}

// hasProperties reports whether a value of this type could lose anything in a conversion.
func (p *conversionPlanner) hasProperties(t *Type) bool {
	return !everyType(p.constraintOf(t), isPrimitiveConversionType)
}

// convertsTo reports whether every value of the source type can be converted to the target type, which isn't a
// union.
func (p *conversionPlanner) convertsTo(source *Type, target *Type) bool {
	return (source.flags|target.flags)&TypeFlagsAnyOrUnknown == 0 && p.mayFit(source, target, false /*open*/, 0) && p.c.isTypeAssignableTo(source, target)
}

// mayFit reports whether some value of the source type could be converted to a member of the target type,
// going by its contents. It errs on the side of true.
func (p *conversionPlanner) mayFit(source *Type, target *Type, open bool, depth int) bool {
	c := p.c
	if depth > 5 || source == target || target.flags&TypeFlagsAnyOrUnknown != 0 ||
		p.growing != nil && (p.growing.parameters[source] || p.growing.parameters[target]) {
		return true
	}
	if p.isGeneric(target) {
		return !everyType(p.constraintOf(target), isPrimitiveConversionType) || everyType(p.constraintOf(source), isPrimitiveConversionType)
	}
	if source.flags&TypeFlagsUnion != 0 || target.flags&TypeFlagsUnion != 0 {
		return someType(source, func(s *Type) bool {
			return someType(target, func(t *Type) bool { return p.mayFit(s, t, open, depth+1) })
		})
	}
	source = p.constraintOf(source)
	if source.flags&TypeFlagsUnion != 0 {
		return p.mayFit(source, target, open, depth+1)
	}
	if isPrimitiveConversionType(source) || isPrimitiveConversionType(target) {
		if source.flags&TypeFlagsNumberLike != 0 && target.flags&TypeFlagsBigIntLike != 0 {
			return false
		}
		if c.isDecimal(target) {
			return c.hasDecimal(source)
		}
		if c.static && source.flags&TypeFlagsTemplateLiteral != 0 && target.flags&TypeFlagsTemplateLiteral != 0 {
			// Some texts can fit both, although neither type is assignable to the other.
			return !c.templateLiteralTypesDefinitelyUnrelated(source.AsTemplateLiteralType(), target.AsTemplateLiteralType())
		}
		return isPrimitiveConversionType(source) && isPrimitiveConversionType(target) &&
			(c.isTypeAssignableTo(source, target) || c.isTypeAssignableTo(target, source))
	}
	if target.flags&TypeFlagsNonPrimitive != 0 {
		return true
	}
	kind := p.kindOf(source)
	if kind != p.kindOf(target) {
		return false
	}
	if kind == valueKindNominal {
		return source.symbol == target.symbol
	}
	if kind == valueKindArray {
		// If only the empty array matches, it is the same value as either type.
		sourceElement := c.getIndexTypeOfType(source, c.numberType)
		targetElement := c.getIndexTypeOfType(target, c.numberType)
		return sourceElement == nil || targetElement == nil || sourceElement.flags&TypeFlagsNever != 0 ||
			p.mayFit(sourceElement, targetElement, open, depth+1)
	}
	if kind != valueKindRecord {
		// Only the type of a function decides.
		return open || p.growing != nil || c.isTypeAssignableTo(source, target) || c.isEndlessComparison(source, target)
	}
	for _, prop := range c.getPropertiesOfType(target) {
		optional := prop.Flags()&ast.SymbolFlagsOptional != 0
		sourceProp := c.getPropertyOfType(source, prop.Name())
		if sourceProp == nil {
			if !optional && !open && c.getApplicableIndexInfoForName(source, prop.Name()) == nil {
				return false
			}
			continue
		}
		if !(optional && sourceProp.Flags()&ast.SymbolFlagsOptional != 0) &&
			!p.mayFit(c.getTypeOfSymbol(sourceProp), c.getTypeOfSymbol(prop), open, depth+1) {
			return false
		}
	}
	return true
}

// getTest returns a test that is true for every value of type a and false for every value of type b, or nil
// if the types aren't exclusive. If exact is set, the values have no undeclared properties.
func (p *conversionPlanner) getTest(a *Type, b *Type, exact bool, depth int) *printer.ConversionTest {
	exact = exact && !p.isGeneric(a) && !p.isGeneric(b)
	a, b = p.constraintOf(a), p.constraintOf(b)
	if depth > 5 || a.flags&TypeFlagsAnyOrUnknown != 0 || b.flags&TypeFlagsAnyOrUnknown != 0 {
		return nil
	}
	if a.flags&TypeFlagsUnion != 0 || b.flags&TypeFlagsUnion != 0 {
		return p.getUnionTest(a.Distributed(), b.Distributed(), exact, depth)
	}
	kindA, kindB := p.typeofKind(a), p.typeofKind(b)
	switch {
	case kindA == "" || kindB == "":
		return nil
	case kindA != kindB:
		switch {
		case kindA == "null":
			return &printer.ConversionTest{Kind: printer.ConversionTestKindNull}
		case kindA == "undefined":
			return &printer.ConversionTest{Kind: printer.ConversionTestKindUndefined}
		case kindA == "array":
			return &printer.ConversionTest{Kind: printer.ConversionTestKindArray}
		case kindA == "object" && kindB == "null":
			return &printer.ConversionTest{Kind: printer.ConversionTestKindNotNull}
		case kindA == "object" && kindB == "array":
			return &printer.ConversionTest{Kind: printer.ConversionTestKindNotArray}
		case isNominalKind(kindA):
			return p.c.newInstanceTest(kindA)
		case kindA == "object" && isNominalKind(kindB):
			return notNominalTest()
		}
		return &printer.ConversionTest{Kind: printer.ConversionTestKindTypeof, Text: kindA}
	case isUnitType(a) && isUnitType(b):
		if a.flags&TypeFlagsLiteral == 0 || b.flags&TypeFlagsLiteral == 0 || p.c.getRegularTypeOfLiteralType(a) == p.c.getRegularTypeOfLiteralType(b) {
			return nil
		}
		value := a.AsLiteralType().value
		if value == nil || value == b.AsLiteralType().value {
			return nil
		}
		return &printer.ConversionTest{Kind: printer.ConversionTestKindEquals, Value: value}
	case kindA != "object" && !(isTupleType(a) && isTupleType(b)):
		return nil
	}
	for _, prop := range p.c.getPropertiesOfType(a) {
		if prop.Flags()&ast.SymbolFlagsOptional != 0 || isLateBoundName(prop.Name()) || kindA == "array" && !p.c.isSymbolWithNumericName(prop) {
			continue
		}
		other := p.c.getPropertyOfType(b, prop.Name())
		if other == nil || other.Flags()&ast.SymbolFlagsOptional != 0 {
			continue
		}
		if test := p.getTest(p.c.getTypeOfSymbol(prop), p.c.getTypeOfSymbol(other), exact, depth+1); test != nil {
			return propertyTest(prop.Name(), test)
		}
	}
	if kindA == "array" {
		minA, maxA, okA := p.getLengths(a)
		minB, maxB, okB := p.getLengths(b)
		switch {
		case !okA || !okB:
			return nil
		case minA > maxB:
			return &printer.ConversionTest{Kind: printer.ConversionTestKindLonger, Length: maxB}
		case minB > maxA:
			return &printer.ConversionTest{Kind: printer.ConversionTestKindNotLonger, Length: maxA}
		}
	}
	if exact && kindA == "object" {
		if name, ok := p.getOwnRequiredProperty(a, b); ok {
			return &printer.ConversionTest{Kind: printer.ConversionTestKindHas, Text: name}
		}
		if name, ok := p.getOwnRequiredProperty(b, a); ok {
			return &printer.ConversionTest{Kind: printer.ConversionTestKindHasNot, Text: name}
		}
	}
	return nil
}

// getOwnRequiredProperty finds a property that every value of type a has and no value of type b.
func (p *conversionPlanner) getOwnRequiredProperty(a *Type, b *Type) (string, bool) {
	c := p.c
	for _, prop := range c.getPropertiesOfType(a) {
		name := prop.Name()
		// Properties that the library declares can be inherited from a prototype.
		if prop.Flags()&ast.SymbolFlagsOptional == 0 && !isLateBoundName(name) && !c.isDeclaredInLibrary(prop) &&
			!core.Some(c.getPropertiesOfType(b), func(other *ast.Symbol) bool { return other.Name() == name }) &&
			c.getApplicableIndexInfoForName(b, name) == nil {
			return name, true
		}
	}
	return "", false
}

func (p *conversionPlanner) getUnionTest(as []*Type, bs []*Type, exact bool, depth int) *printer.ConversionTest {
	var alternatives []*printer.ConversionTest
	for _, a := range as {
		var all []*printer.ConversionTest
		for _, b := range bs {
			test := p.getTest(a, b, exact, depth+1)
			if test == nil {
				return nil
			}
			all = appendConversionTest(all, test)
		}
		alternatives = appendConversionTest(alternatives, combineConversionTests(printer.ConversionTestKindAll, all))
	}
	return combineConversionTests(printer.ConversionTestKindAny, alternatives)
}

func appendConversionTest(tests []*printer.ConversionTest, test *printer.ConversionTest) []*printer.ConversionTest {
	if slices.ContainsFunc(tests, func(other *printer.ConversionTest) bool { return isSameConversionTest(test, other) }) {
		return tests
	}
	return append(tests, test)
}

func isSameConversionTest(a *printer.ConversionTest, b *printer.ConversionTest) bool {
	if a.Kind == printer.ConversionTestKindFunction || b.Kind == printer.ConversionTestKindFunction {
		// It can contain itself.
		return a == b
	}
	return a.Kind == b.Kind && a.Text == b.Text && a.Value == b.Value && a.Length == b.Length && a.Label == b.Label && a.Class == b.Class && slices.Equal(a.Names, b.Names) && slices.EqualFunc(a.Operands, b.Operands, isSameConversionTest)
}

func combineConversionTests(kind printer.ConversionTestKind, tests []*printer.ConversionTest) *printer.ConversionTest {
	if len(tests) == 1 {
		return tests[0]
	}
	// A property can be read only after the tests that rule out null and undefined, and a regular expression turns
	// anything but a string into a text.
	slices.SortStableFunc(tests, func(a *printer.ConversionTest, b *printer.ConversionTest) int {
		return core.IfElse(readsProperty(a), 1, 0) - core.IfElse(readsProperty(b), 1, 0)
	})
	return &printer.ConversionTest{Kind: kind, Operands: tests}
}

func readsProperty(test *printer.ConversionTest) bool {
	switch test.Kind {
	case printer.ConversionTestKindProperty, printer.ConversionTestKindEvery, printer.ConversionTestKindEveryOther, printer.ConversionTestKindHas,
		printer.ConversionTestKindHasNot, printer.ConversionTestKindLonger, printer.ConversionTestKindNotLonger, printer.ConversionTestKindLabel,
		printer.ConversionTestKindFunction, printer.ConversionTestKindMatches:
		return true
	}
	return core.Some(test.Operands, readsProperty)
}

// typeofKind names the kinds of values that a test can tell apart.
func (p *conversionPlanner) typeofKind(t *Type) string {
	switch {
	case t.flags&TypeFlagsStringLike != 0:
		return "string"
	case t.flags&TypeFlagsNumberLike != 0:
		return "number"
	case t.flags&TypeFlagsBigIntLike != 0:
		return "bigint"
	case t.flags&TypeFlagsBooleanLike != 0:
		return "boolean"
	case t.flags&TypeFlagsESSymbolLike != 0:
		return "symbol"
	case t.flags&TypeFlagsVoidLike != 0:
		return "undefined"
	case t.flags&TypeFlagsNull != 0:
		return "null"
	}
	switch p.kindOf(t) {
	case valueKindRecord:
		return "object"
	case valueKindArray:
		return "array"
	case valueKindFunction:
		return "function"
	case valueKindNominal:
		return p.c.nominalKindOf(t)
	}
	return ""
}

func (plan *conversionPlan) forEachPart(f func(part *conversionPlan)) {
	for _, property := range plan.properties {
		f(property.plan)
	}
	for _, element := range plan.elements {
		f(element)
	}
	f(plan.rest)
	f(plan.result)
}

func isNeeded(plan *conversionPlan) bool {
	return plan != nil && plan.needed
}

// onlyRelabels reports whether a finished plan for a function changes nothing but its label.
func (plan *conversionPlan) onlyRelabels() bool {
	result := plan.relabels && !plan.drops
	plan.forEachPart(func(part *conversionPlan) { result = result && !isNeeded(part) })
	return result
}

// finish decides which of the new plans are needed. A plan is needed if it drops something itself or if a
// part of it is needed, so the smallest solution is the right one for recursive types.
func (p *conversionPlanner) finish() {
	findNeeded(p.plans)
	for i := 0; i < len(p.growingChecks); i++ {
		if check := p.growingChecks[i]; check.plan.problem == nil && !areSameConversions(check.same) {
			// A plan that wasn't finished turned out to be needed.
			check.plan.fail(diagnostics.Converting_type_0_to_type_1_needs_ever_larger_types)
			findNeeded(p.plans)
			i = -1
		}
	}
	for _, check := range p.growingChecks {
		if p.c.growingPlans == nil {
			p.c.growingPlans = make(map[growingKey]*conversionPlan)
		}
		p.c.growingPlans[check.key] = check.plan
	}
	p.plans, p.growingChecks = nil, nil
}

func findNeeded(plans []*conversionPlan) {
	for changed := true; changed; {
		changed = false
		for _, plan := range plans {
			if plan.needed {
				continue
			}
			needed := plan.drops || plan.relabels || plan.loss != nil
			plan.forEachPart(func(part *conversionPlan) { needed = needed || isNeeded(part) })
			if needed {
				plan.needed = true
				changed = true
			}
		}
	}
}

// isSameConversion reports whether two plans treat every value in the same way.
func isSameConversion(a *conversionPlan, b *conversionPlan, assumed map[[2]*conversionPlan]bool) bool {
	a, b = skipChoices(a), skipChoices(b)
	if a == b {
		return true
	}
	if a == nil || b == nil || a.kind != b.kind || a.problem != nil || b.problem != nil ||
		len(a.properties) != len(b.properties) || len(a.elements) != len(b.elements) || !slices.Equal(a.members, b.members) ||
		a.hasRest != b.hasRest || a.exactNumber != b.exactNumber || a.omitsUndefined != b.omitsUndefined || a.keepsOthers != b.keepsOthers || a.noPrototype != b.noPrototype || a.isString != b.isString ||
		a.kind == conversionPlanKindFirstFit && a.tested != b.tested || a.dropResult != b.dropResult || a.label != b.label {
		return false
	}
	key := [2]*conversionPlan{a, b}
	if assumed[key] {
		return true
	}
	assumed[key] = true
	for i, property := range a.properties {
		other := b.properties[i]
		if property.name != other.name || property.optional != other.optional || property.omitsUndefined != other.omitsUndefined || !isSameConversion(property.plan, other.plan, assumed) {
			return false
		}
	}
	for i, element := range a.elements {
		if !isSameConversion(element, b.elements[i], assumed) {
			return false
		}
	}
	return isSameConversion(a.rest, b.rest, assumed) && isSameConversion(a.result, b.result, assumed)
}

// convertsNumber reports whether a plan turns a literal into a `double` or `decimal`.
func (plan *conversionPlan) convertsNumber() bool {
	return plan.kind == conversionPlanKindDouble || plan.kind == conversionPlanKindDecimal
}

// convertsNumbers reports whether a plan or one of its parts converts some literal to `double` or `decimal`.
func (plan *conversionPlan) convertsNumbers() bool {
	return plan.some(make(map[*conversionPlan]bool), (*conversionPlan).convertsNumber)
}

// convertsSameNumbers reports whether two plans for the same source type turn the same literals into a `double` or `decimal`.
func convertsSameNumbers(a *conversionPlan, b *conversionPlan, assumed map[[2]*conversionPlan]bool) bool {
	a, b = skipChoices(a), skipChoices(b)
	switch {
	case a == b:
		return true
	case a == nil:
		return !b.convertsNumbers()
	case b == nil:
		return !a.convertsNumbers()
	case a.convertsNumber() || b.convertsNumber():
		return a.kind == b.kind
	}
	key := [2]*conversionPlan{a, b}
	if assumed[key] {
		return true
	}
	assumed[key] = true
	if a.kind != b.kind || a.kind == conversionPlanKindSplit && !slices.Equal(a.members, b.members) {
		// The parts of a split are for the same value.
		if a.kind == conversionPlanKindSplit {
			return core.Every(a.elements, func(element *conversionPlan) bool { return convertsSameNumbers(element, b, assumed) })
		}
		if b.kind == conversionPlanKindSplit {
			return core.Every(b.elements, func(element *conversionPlan) bool { return convertsSameNumbers(a, element, assumed) })
		}
	}
	// A property that isn't listed is dropped, or a value of a dictionary.
	getProperty := func(plan *conversionPlan, name string) *conversionPlan {
		if property := core.Find(plan.properties, func(p conversionPlanProperty) bool { return p.name == name }); property.name == name {
			return property.plan
		}
		return plan.rest
	}
	for _, properties := range [][]conversionPlanProperty{a.properties, b.properties} {
		for _, property := range properties {
			if !convertsSameNumbers(getProperty(a, property.name), getProperty(b, property.name), assumed) {
				return false
			}
		}
	}
	getElement := func(plan *conversionPlan, index int) *conversionPlan {
		if index < len(plan.elements) {
			return plan.elements[index]
		}
		return plan.rest
	}
	for i := range max(len(a.elements), len(b.elements)) {
		if !convertsSameNumbers(getElement(a, i), getElement(b, i), assumed) {
			return false
		}
	}
	return convertsSameNumbers(a.rest, b.rest, assumed) && convertsSameNumbers(a.result, b.result, assumed)
}

// onlyConvertsNumbers reports whether a plan does nothing else.
func (plan *conversionPlan) onlyConvertsNumbers() bool {
	return !plan.some(make(map[*conversionPlan]bool), func(plan *conversionPlan) bool {
		return !plan.convertsNumber() && (plan.drops || plan.relabels || plan.kind == conversionPlanKindFunction || plan.problem != nil || plan.loss != nil)
	})
}

// some reports whether a condition holds for one of the needed parts of a finished plan.
func (plan *conversionPlan) some(seen map[*conversionPlan]bool, condition func(plan *conversionPlan) bool) bool {
	if !isNeeded(plan) || seen[plan] {
		return false
	}
	seen[plan] = true
	if condition(plan) {
		return true
	}
	found := false
	plan.forEachPart(func(part *conversionPlan) { found = found || part.some(seen, condition) })
	return found
}

// skipChoices returns the plan that applies to every value of the given one, or nil if none is needed.
func skipChoices(plan *conversionPlan) *conversionPlan {
	for isNeeded(plan) {
		if plan.kind != conversionPlanKindChoice {
			return plan
		}
		plan = plan.elements[0]
	}
	return nil
}

// tryConversion returns the conversion for a plan, or the first part of the plan that can't be carried out.
func (p *conversionPlanner) tryConversion(plan *conversionPlan) (conversion *printer.Conversion, failed *conversionPlan) {
	conversion = p.getConversion(plan, make(map[*conversionPlan]bool), func(plan *conversionPlan) {
		if failed == nil {
			failed = plan
		}
	})
	return conversion, failed
}

// getConversion returns the conversion for a finished plan. Every plan that can't be carried out is passed
// to report.
func (p *conversionPlanner) getConversion(plan *conversionPlan, seen map[*conversionPlan]bool, report func(plan *conversionPlan)) *printer.Conversion {
	plan = skipChoices(plan)
	if plan == nil {
		return nil
	}
	if seen[plan] {
		return plan.output
	}
	seen[plan] = true
	convert := func(part *conversionPlan) *printer.Conversion { return p.getConversion(part, seen, report) }
	if plan.onlyRelabels() {
		plan.output = &printer.Conversion{Kind: printer.ConversionKindLabel, HasLabel: true, Label: plan.label}
		return plan.output
	}
	if plan.problem != nil {
		report(plan)
		return nil
	}
	if plan.output == nil {
		plan.output = &printer.Conversion{}
	}
	var output printer.Conversion
	switch plan.kind {
	case conversionPlanKindRecord, conversionPlanKindDictionary:
		output.Kind = core.IfElse(plan.kind == conversionPlanKindRecord, printer.ConversionKindRecord, printer.ConversionKindDictionary)
		for _, property := range plan.properties {
			if isLateBoundName(property.name) {
				plan.problem = diagnostics.Converting_type_0_to_type_1_is_not_supported_yet
				report(plan)
				return nil
			}
			output.Properties = append(output.Properties, printer.ConversionProperty{Name: property.name, Optional: property.optional, OmitsUndefined: property.omitsUndefined, Conversion: convert(property.plan)})
		}
		output.Rest = convert(plan.rest)
		output.OmitsUndefined = plan.omitsUndefined
		output.KeepsOthers = plan.keepsOthers
		output.NoPrototype = plan.noPrototype
	case conversionPlanKindArray:
		output.Kind = printer.ConversionKindArray
		output.IsString = plan.isString
		output.Elements = core.Map(plan.elements, convert)
		output.Rest = convert(plan.rest)
		if output.Rest == nil && core.Every(output.Elements, func(element *printer.Conversion) bool { return element == nil }) {
			plan.output = nil
			return nil
		}
	case conversionPlanKindFunction:
		output.Kind = printer.ConversionKindFunction
		output.Elements = core.Map(plan.elements, convert)
		output.Rest = convert(plan.rest)
		output.HasRest = plan.hasRest
		output.Result = convert(plan.result)
		output.DropResult = plan.dropResult
		output.HasLabel = plan.label >= 0
		output.Label = max(plan.label, 0)
	case conversionPlanKindParts:
		output.Kind = printer.ConversionKindParts
		output.Pattern, output.Slots, _ = p.c.getSplitPattern(plan.members[0])
		output.KeepsRest = plan.keepsOthers
		output.Elements = core.Map(plan.elements, convert)
	case conversionPlanKindVoid:
		output.Kind = printer.ConversionKindVoid
	case conversionPlanKindBind:
		output.Kind = printer.ConversionKindBind
		output.HasLabel = plan.label >= 0
		output.Label = max(plan.label, 0)
	case conversionPlanKindDouble:
		output.Kind = printer.ConversionKindDouble
	case conversionPlanKindDecimal:
		output.Kind = printer.ConversionKindDecimal
		output.ExactNumber = plan.exactNumber
	case conversionPlanKindUnion, conversionPlanKindSplit, conversionPlanKindFirstFit:
		output.Kind = printer.ConversionKindUnion
		cases, ok := p.getCases(plan)
		if !ok {
			plan.problem = diagnostics.Converting_type_0_to_type_1_is_not_supported_yet
			if core.Some(plan.members, func(t *Type) bool { return p.c.growingParameters[t] }) {
				plan.problem = diagnostics.Converting_type_0_to_type_1_needs_ever_larger_types
			} else if plan.open || core.Some(plan.members, p.isGeneric) {
				plan.problem = diagnostics.Converting_type_0_to_type_1_depends_on_a_type_parameter_which_is_not_supported_yet
			}
			report(plan)
			return nil
		}
		if len(cases) == 1 && skipChoices(cases[0].plan) == nil {
			// Every value belongs to a member that isn't converted.
			plan.output = nil
			return nil
		}
		if len(cases) == 1 && skipChoices(cases[0].plan).convertsNumber() {
			plan.output = convert(cases[0].plan)
			return plan.output
		}
		for _, unionCase := range cases {
			output.Cases = append(output.Cases, printer.ConversionCase{Test: unionCase.test, Conversion: convert(unionCase.plan)})
		}
	default:
		panic("Unhandled conversion plan")
	}
	if !plan.converted {
		// Written only once, because another file may be using it.
		*plan.output = output
		plan.converted = true
	}
	return plan.output
}

// canUseFor reports whether a plan for one member of a union also gives the right result for another member,
// which has its own plan. For example, the plan for `Dog` to `Animal` leaves an `Animal` as it is.
func (p *conversionPlanner) canUseFor(plan *conversionPlan, member *Type, own *conversionPlan) bool {
	if plan == nil || plan.tested != nil || plan.problem != nil || own != nil && own.tested != nil || own != nil && own.target != plan.target {
		return false
	}
	if plan.isRead || plan.targetUnion != plan.target || p.mayMentionLabels(plan.target) {
		// The labels that the value has depend on its own member.
		return false
	}
	if own == nil && (!p.c.isTypeAssignableTo(member, plan.target) || p.c.getConversionPlan(member, plan.target, plan.open) != nil) {
		return false
	}
	return p.appliesTo(plan, member, make(map[conversionPlanUse]bool))
}

type conversionPlanUse struct {
	plan   *conversionPlan
	source *Type
}

// appliesTo reports whether carrying out a plan on a value of another source type converts that value to the
// target of the plan.
func (p *conversionPlanner) appliesTo(plan *conversionPlan, source *Type, assumed map[conversionPlanUse]bool) bool {
	c := p.c
	plan = skipChoices(plan)
	use := conversionPlanUse{plan: plan, source: source}
	if assumed[use] {
		return true
	}
	assumed[use] = true
	if plan.problem != nil || !c.isTypeAssignableTo(source, plan.target) {
		return false
	}
	switch plan.kind {
	case conversionPlanKindDouble:
		// A `double` stays the same.
		return everyType(source, func(t *Type) bool {
			return t.flags&TypeFlagsNumberLike != 0 || c.becomesDouble(t, plan.target)
		})
	case conversionPlanKindDecimal:
		return everyType(source, func(t *Type) bool {
			return c.becomesDecimal(t, plan.target) && plan.exactNumber == "" && (t.flags&TypeFlagsNumberLiteral == 0 || t.AsLiteralType().exactNumber == "")
		})
	case conversionPlanKindRecord:
		if p.isGeneric(source) || p.kindOf(source) != valueKindRecord || len(c.getIndexInfosOfType(source)) != 0 {
			return false
		}
		copied := make(map[string]bool)
		for _, property := range plan.properties {
			copied[property.name] = true
			prop := c.getPropertyOfType(source, property.name)
			if prop == nil {
				if !property.optional {
					return false
				}
				continue
			}
			optional := prop.Flags()&ast.SymbolFlagsOptional != 0
			propType := c.removeMissingType(c.getTypeOfSymbol(prop), optional)
			if targetProp := c.getPropertyOfType(plan.target, property.name); !optional && targetProp != nil && targetProp.Flags()&ast.SymbolFlagsOptional != 0 {
				defined, omitsUndefined := p.splitUndefined(propType, c.removeMissingType(c.getTypeOfSymbol(targetProp), true /*isOptional*/))
				if omitsUndefined && !property.omitsUndefined {
					return false
				}
				propType = defined
			}
			if optional && !property.optional || !p.partAppliesTo(property.plan, propType, c.getTypeOfPropertyOfType(plan.target, property.name), assumed) {
				return false
			}
		}
		return core.Every(c.getPropertiesOfType(source), func(prop *ast.Symbol) bool {
			return copied[prop.Name()] || c.getPropertyOfType(plan.target, prop.Name()) == nil
		})
	case conversionPlanKindArray:
		if p.kindOf(source) != valueKindArray || isTupleType(source) || len(plan.elements) != 0 {
			return false
		}
		return p.partAppliesTo(plan.rest, c.getElementTypeOfArrayType(source), c.getElementTypeOfArrayType(plan.target), assumed)
	case conversionPlanKindUnion:
		// Only if the parts are told apart by their kinds, because other tests rely on the source type.
		kinds := make(map[string]*conversionPlan)
		for i, member := range plan.members {
			kind := p.typeofKind(p.constraintOf(member))
			if _, ok := kinds[kind]; ok || kind == "" {
				return false
			}
			kinds[kind] = plan.elements[i]
		}
		return everyType(source, func(t *Type) bool {
			part, ok := kinds[p.typeofKind(p.constraintOf(t))]
			return ok && p.partAppliesTo(part, t, plan.target, assumed)
		})
	}
	return false
}

func (p *conversionPlanner) partAppliesTo(plan *conversionPlan, source *Type, target *Type, assumed map[conversionPlanUse]bool) bool {
	if skipChoices(plan) == nil {
		return target != nil && p.c.isTypeAssignableTo(source, target) && p.c.getConversionPlan(source, target, false) == nil
	}
	return p.appliesTo(plan, source, assumed)
}

type conversionPlanCase struct {
	types []*Type
	plan  *conversionPlan
	test  *printer.ConversionTest
}

// getCases groups the members of a union by how they are converted, and finds tests to tell the groups apart.
func (p *conversionPlanner) getCases(plan *conversionPlan) ([]*conversionPlanCase, bool) {
	if plan.kind == conversionPlanKindFirstFit {
		return p.getFitCases(plan)
	}
	if cases, ok := p.getExclusiveCases(plan); ok {
		return cases, true
	}
	return p.getOrderedCases(plan)
}

// getOrderedCases finds tests for members that a value can match at the same time, so that the first one decides.
func (p *conversionPlanner) getOrderedCases(plan *conversionPlan) ([]*conversionPlanCase, bool) {
	if plan.open || plan.env == nil && p.isGeneric(plan.source) || core.Some(plan.members, p.isGeneric) {
		return nil, false
	}
	var cases []*conversionPlanCase
	for i, member := range plan.members {
		element := skipChoices(plan.elements[i])
		if last := len(cases) - 1; last >= 0 && plan.kind == conversionPlanKindUnion &&
			isSameConversion(element, cases[last].plan, make(map[[2]*conversionPlan]bool)) {
			cases[last].types = append(cases[last].types, member)
			continue
		}
		cases = append(cases, &conversionPlanCase{types: []*Type{member}, plan: element})
	}
	for i, unionCase := range cases[:len(cases)-1] {
		var test *printer.ConversionTest
		var ok bool
		if plan.kind == conversionPlanKindSplit {
			test, ok = p.getPartTest(plan.source, unionCase.types[0], plan.sourceUnion)
		} else {
			var others []*Type
			for _, other := range cases[i+1:] {
				others = append(others, other.types...)
			}
			test, ok = p.getMemberTest(unionCase.types, others, plan.sourceUnion, 0)
		}
		if !ok {
			return nil, false
		}
		if test == nil {
			// The later cases are never reached.
			return cases[:i+1], true
		}
		unionCase.test = test
	}
	return cases, true
}

// getPartTest returns a test for the values of a record type that convert to a member of a union, going by the type
// that each property has in them. The test is nil if all of them do.
func (p *conversionPlanner) getPartTest(source *Type, target *Type, union *Type) (*printer.ConversionTest, bool) {
	c := p.c
	var tests []*printer.ConversionTest
	for _, prop := range p.getDataProperties(source) {
		targetProp := c.getPropertyOfType(target, prop.Name())
		if targetProp == nil {
			continue
		}
		var matching, others []*Type
		for _, t := range p.getPartTypes(prop) {
			if p.partConvertsTo(t, targetProp) {
				matching = append(matching, t)
			} else {
				others = append(others, t)
			}
		}
		if len(others) == 0 {
			continue
		}
		if test, ok := p.getPresenceTest(prop, matching, others, isTupleType(source)); ok {
			if test == nil {
				return nil, false
			}
			tests = append(tests, test)
			continue
		}
		test := p.getUnionTest(matching, others, true /*exact*/, 0)
		if test == nil && core.Some(matching, p.holdsFunction) {
			key := propertyKey(prop.Name())
			if isTupleType(source) {
				index, _ := strconv.Atoi(prop.Name())
				key = elementKey(index)
			}
			test, _ = p.getMemberTest(matching, others, p.getPartUnion(source, union, key), 0)
		}
		if test == nil || isLateBoundName(prop.Name()) {
			return nil, false
		}
		tests = append(tests, propertyTest(prop.Name(), test))
	}
	return combineOptionalTests(printer.ConversionTestKindAll, tests), true
}

// getPresenceTest returns the test of getPartTest for a property that can be missing or undefined, if only one of them
// matches. Reading the property doesn't tell them apart. The test is nil if there is none.
func (p *conversionPlanner) getPresenceTest(prop *ast.Symbol, matching []*Type, others []*Type, isElement bool) (*printer.ConversionTest, bool) {
	isMissing := func(t *Type) bool { return t == p.c.missingType }
	maybeUndefined := func(t *Type) bool { return !isMissing(t) && t.flags&(TypeFlagsVoidLike|TypeFlagsAnyOrUnknown) != 0 }
	missingMatches := core.Some(matching, isMissing)
	if !(missingMatches && core.Some(others, maybeUndefined)) && !(core.Some(others, isMissing) && core.Some(matching, maybeUndefined)) {
		return nil, false
	}
	name := prop.Name()
	// Properties that the library declares can be inherited from a prototype.
	if isLateBoundName(name) || !isElement && p.c.isDeclaredInLibrary(prop) {
		return nil, true
	}
	presence := &printer.ConversionTest{Kind: core.IfElse(missingMatches, printer.ConversionTestKindHasNot, printer.ConversionTestKindHas), Text: name}
	if isElement {
		index, _ := strconv.Atoi(name)
		presence = &printer.ConversionTest{Kind: core.IfElse(missingMatches, printer.ConversionTestKindNotLonger, printer.ConversionTestKindLonger), Length: index}
	}
	isPresent := func(t *Type) bool { return !isMissing(t) }
	matching, others = core.Filter(matching, isPresent), core.Filter(others, isPresent)
	if len(matching) == 0 || len(others) == 0 {
		return presence, true
	}
	test := p.getUnionTest(matching, others, true /*exact*/, 0)
	if test == nil {
		return nil, true
	}
	kind := core.IfElse(missingMatches, printer.ConversionTestKindAny, printer.ConversionTestKindAll)
	return &printer.ConversionTest{Kind: kind, Operands: []*printer.ConversionTest{presence, propertyTest(name, test)}}, true
}

// getMemberTest returns a test that is true for every value of the types as, and false for the values of the types
// bs that don't belong to any of them. It is nil if there are no such values. The values have no undeclared
// properties. The type of a function can't be seen, so it fails for functions without a label. Their labels are those of
// the given union, or unknown if it is nil.
func (p *conversionPlanner) getMemberTest(as []*Type, bs []*Type, union *Type, depth int) (*printer.ConversionTest, bool) {
	var all []*printer.ConversionTest
	for _, b := range bs {
		if core.Some(as, func(a *Type) bool { return p.includes(a, b) }) {
			continue
		}
		var alternatives []*printer.ConversionTest
		for _, a := range as {
			test := p.getTest(a, b, true /*exact*/, depth)
			if test == nil {
				var ok bool
				if test, ok = p.getOverlapTest(a, b, union, depth); !ok {
					return nil, false
				}
			}
			if test == nil {
				alternatives = nil
				break
			}
			alternatives = appendConversionTest(alternatives, test)
		}
		if len(alternatives) != 0 {
			all = appendConversionTest(all, combineConversionTests(printer.ConversionTestKindAny, alternatives))
		}
	}
	return combineOptionalTests(printer.ConversionTestKindAll, all), true
}

// includes reports whether every value of type b also belongs to type a. A function belongs only to its current type.
func (p *conversionPlanner) includes(a *Type, b *Type) bool {
	if a == b {
		return true
	}
	if p.holdsFunction(a) || p.holdsFunction(b) {
		// If a type mentions labels, an identical one can have them in another order.
		return p.c.isTypeIdenticalTo(a, b) && !p.mayMentionLabels(a)
	}
	return p.c.isTypeAssignableTo(b, a) && p.c.getConversionPlan(b, a, false /*open*/) == nil
}

// getOverlapTest is getMemberTest for two types that aren't unions and have values in common.
func (p *conversionPlanner) getOverlapTest(a *Type, b *Type, union *Type, depth int) (*printer.ConversionTest, bool) {
	if depth > 5 || p.isGeneric(a) || p.isGeneric(b) {
		return nil, false
	}
	if a.flags&TypeFlagsLiteral != 0 && a.AsLiteralType().value != nil && isPrimitiveConversionType(b) {
		return &printer.ConversionTest{Kind: printer.ConversionTestKindEquals, Value: a.AsLiteralType().value}, true
	}
	if pattern, ok := p.c.getTemplatePattern(a); ok && isPrimitiveConversionType(b) {
		return &printer.ConversionTest{Kind: printer.ConversionTestKindMatches, Text: pattern}, true
	}
	kind := p.kindOf(a)
	if kind != p.kindOf(b) {
		return nil, false
	}
	switch kind {
	case valueKindArray:
		return p.getArrayOverlapTest(a, b, union, depth)
	case valueKindRecord:
		return p.getRecordOverlapTest(a, b, union, depth)
	case valueKindFunction:
		if union != nil {
			label, other := p.getLabelIn(a, union), p.getLabelIn(b, union)
			if label >= 0 && other >= 0 && label != other {
				return &printer.ConversionTest{Kind: printer.ConversionTestKindLabel, Label: label}, true
			}
		}
	}
	return nil, false
}

// getLengths returns the smallest and largest length of an array or tuple. It fails if a rest element isn't the last
// one, or depends on a type parameter.
func (p *conversionPlanner) getLengths(t *Type) (minLength int, maxLength int, ok bool) {
	if !isTupleType(t) {
		return 0, math.MaxInt, true
	}
	tuple := t.TargetTupleType()
	if tuple.combinedFlags&ElementFlagsVariable == 0 {
		return tuple.minLength, tuple.fixedLength, true
	}
	return tuple.minLength, math.MaxInt, tuple.combinedFlags&ElementFlagsVariadic == 0 && tuple.fixedLength == len(tuple.elementInfos)-1
}

// getLengthsOfUnion is getLengths for a union of tuples. It fails if a member is not an array or depends on a type
// parameter.
func (p *conversionPlanner) getLengthsOfUnion(t *Type) (minLength int, maxLength int, ok bool) {
	if t == nil {
		return 0, 0, true
	}
	minLength = math.MaxInt
	for _, member := range t.Distributed() {
		if !p.c.isArrayOrTupleType(member) {
			return 0, 0, false
		}
		minMember, maxMember, ok := p.getLengths(member)
		if !ok {
			return 0, 0, false
		}
		minLength, maxLength = min(minLength, minMember), max(maxLength, maxMember)
	}
	return minLength, maxLength, true
}

func (p *conversionPlanner) getArrayOverlapTest(a *Type, b *Type, union *Type, depth int) (*printer.ConversionTest, bool) {
	minA, maxA, okA := p.getLengths(a)
	minB, maxB, okB := p.getLengths(b)
	if !okA || !okB {
		return nil, false
	}
	var tests []*printer.ConversionTest
	if minA > minB {
		tests = append(tests, &printer.ConversionTest{Kind: printer.ConversionTestKindLonger, Length: minA - 1})
	}
	if maxA < maxB {
		tests = append(tests, &printer.ConversionTest{Kind: printer.ConversionTestKindNotLonger, Length: maxA})
	}
	fixedLength := 0
	for _, t := range []*Type{a, b} {
		if isTupleType(t) {
			fixedLength = max(fixedLength, t.TargetTupleType().fixedLength)
		}
	}
	maxLength := min(maxA, maxB)
	for i := range min(fixedLength, maxLength) {
		test, ok := p.getMemberTest(p.getElementTypeAt(a, i).Distributed(), p.getElementTypeAt(b, i).Distributed(), p.getSharedPartUnion(a, b, union, elementKey(i)), depth+1)
		if !ok {
			return nil, false
		}
		if test == nil {
			continue
		}
		test = propertyTest(strconv.Itoa(i), test)
		if i >= minA {
			absent := &printer.ConversionTest{Kind: printer.ConversionTestKindNotLonger, Length: i}
			test = &printer.ConversionTest{Kind: printer.ConversionTestKindAny, Operands: []*printer.ConversionTest{absent, test}}
		}
		tests = append(tests, test)
	}
	if maxLength == math.MaxInt {
		test, ok := p.getMemberTest(p.getElementTypeAt(a, fixedLength).Distributed(), p.getElementTypeAt(b, fixedLength).Distributed(), p.getSharedPartUnion(a, b, union, elementKey(fixedLength)), depth+1)
		if !ok {
			return nil, false
		}
		if test != nil {
			tests = append(tests, &printer.ConversionTest{Kind: printer.ConversionTestKindEvery, Length: fixedLength, Operands: []*printer.ConversionTest{test}})
		}
	}
	return combineOptionalTests(printer.ConversionTestKindAll, tests), true
}

// getIndexInfoOfDictionary returns the only index signature of a type, or nil. It fails if there are several, or if
// its keys are symbols.
func (p *conversionPlanner) getIndexInfoOfDictionary(t *Type) (*IndexInfo, bool) {
	infos := p.c.getIndexInfosOfType(t)
	switch {
	case len(infos) == 0:
		return nil, true
	case len(infos) > 1 || infos[0].keyType.flags&TypeFlagsESSymbolLike != 0:
		return nil, false
	}
	return infos[0], true
}

// getRecordOverlapTest is getOverlapTest for records and dictionaries. A dictionary is like a record that declares
// every key as optional.
func (p *conversionPlanner) getRecordOverlapTest(a *Type, b *Type, union *Type, depth int) (*printer.ConversionTest, bool) {
	c := p.c
	infoA, okA := p.getIndexInfoOfDictionary(a)
	infoB, okB := p.getIndexInfoOfDictionary(b)
	if !okA || !okB || infoA != nil && infoB != nil && withoutParts(infoA.keyType) != withoutParts(infoB.keyType) {
		return nil, false
	}
	// The type of a property without its absence, or nil if the type doesn't declare the property.
	getProperty := func(t *Type, name string) (propType *Type, optional bool) {
		if prop := c.getPropertyOfType(t, name); prop != nil {
			optional := prop.Flags()&ast.SymbolFlagsOptional != 0
			return c.removeMissingType(c.getTypeOfSymbol(prop), optional), optional
		}
		if info := c.getApplicableIndexInfoForName(t, name); info != nil {
			return info.valueType, true
		}
		return nil, false
	}
	properties := slices.Clone(c.getPropertiesOfType(b))
	for _, prop := range c.getPropertiesOfType(a) {
		if c.getPropertyOfType(b, prop.Name()) == nil {
			properties = append(properties, prop)
		}
	}
	var names []string
	var tests []*printer.ConversionTest
	for _, prop := range properties {
		name := prop.Name()
		names = append(names, name)
		// Properties that the library declares can be inherited from a prototype.
		canTestPresence := !isLateBoundName(name) && !c.isDeclaredInLibrary(prop)
		typeA, optionalA := getProperty(a, name)
		typeB, optional := getProperty(b, name)
		if typeB == nil {
			if !optionalA {
				return nil, false
			}
			continue
		}
		if typeA != nil && optionalA && typeA.flags&TypeFlagsNever != 0 && typeB.flags&TypeFlagsNever == 0 {
			// The property is never present in a value of type a.
			if !canTestPresence {
				return nil, false
			}
			test := &printer.ConversionTest{Kind: printer.ConversionTestKindHasNot, Text: name}
			if !optional {
				// It is always present in a value of type b, so this test is enough.
				return test, true
			}
			tests = append(tests, test)
			continue
		}
		if typeA != nil && typeB.flags&TypeFlagsNever != 0 && optional && !optionalA && typeA.flags&TypeFlagsNever == 0 && canTestPresence {
			// It is always present in a value of type a, and never in one of type b.
			return &printer.ConversionTest{Kind: printer.ConversionTestKindHas, Text: name}, true
		}
		if typeA == nil {
			if !optional || !canTestPresence {
				return nil, false
			}
			tests = append(tests, &printer.ConversionTest{Kind: printer.ConversionTestKindHasNot, Text: name})
			continue
		}
		test, ok := p.getMemberTest(typeA.Distributed(), typeB.Distributed(), p.getSharedPartUnion(a, b, union, propertyKey(name)), depth+1)
		if !ok || (test != nil || optional && !optionalA) && !canTestPresence {
			return nil, false
		}
		if optional && !optionalA {
			tests = append(tests, &printer.ConversionTest{Kind: printer.ConversionTestKindHas, Text: name})
		}
		if test != nil {
			test = propertyTest(name, test)
			if optionalA {
				absent := &printer.ConversionTest{Kind: printer.ConversionTestKindHasNot, Text: name}
				test = &printer.ConversionTest{Kind: printer.ConversionTestKindAny, Operands: []*printer.ConversionTest{absent, test}}
			}
			tests = append(tests, test)
		}
	}
	if infoA != nil && infoA.valueType.flags&TypeFlagsNever != 0 {
		// Like a record without other properties.
		infoA = nil
	}
	if infoB != nil {
		other := &printer.ConversionTest{Kind: printer.ConversionTestKindEveryOther, Names: names}
		if infoA != nil {
			test, ok := p.getMemberTest(infoA.valueType.Distributed(), infoB.valueType.Distributed(), p.getSharedPartUnion(a, b, union, partKey{isRest: true}), depth+1)
			if !ok {
				return nil, false
			}
			other.Operands = []*printer.ConversionTest{test}
		}
		if infoA == nil || other.Operands[0] != nil {
			tests = append(tests, other)
		}
	}
	return combineOptionalTests(printer.ConversionTestKindAll, tests), true
}

func propertyTest(name string, test *printer.ConversionTest) *printer.ConversionTest {
	return &printer.ConversionTest{Kind: printer.ConversionTestKindProperty, Text: name, Operands: []*printer.ConversionTest{test}}
}

// combineOptionalTests is combineConversionTests for a list that can be empty, which gives nil.
func combineOptionalTests(kind printer.ConversionTestKind, tests []*printer.ConversionTest) *printer.ConversionTest {
	if len(tests) == 0 {
		return nil
	}
	return combineConversionTests(kind, tests)
}

// getExclusiveCases finds the cases whose order doesn't matter. It fails if two members with different conversions
// aren't exclusive.
func (p *conversionPlanner) getExclusiveCases(plan *conversionPlan) ([]*conversionPlanCase, bool) {
	var cases []*conversionPlanCase
	// Members that are converted come first, so that others can share their conversion.
	order := make([]int, 0, len(plan.members))
	for _, converted := range []bool{true, false} {
		for i, element := range plan.elements {
			if (skipChoices(element) != nil) == converted {
				order = append(order, i)
			}
		}
	}
	for _, i := range order {
		member, element := plan.members[i], skipChoices(plan.elements[i])
		index := slices.IndexFunc(cases, func(other *conversionPlanCase) bool {
			if isSameConversion(element, other.plan, make(map[[2]*conversionPlan]bool)) ||
				plan.kind == conversionPlanKindUnion && p.canUseFor(other.plan, member, element) {
				return true
			}
			if plan.kind == conversionPlanKindUnion && core.Every(other.types, func(t *Type) bool { return p.canUseFor(element, t, other.plan) }) {
				other.plan = element
				return true
			}
			return false
		})
		if index < 0 {
			index = len(cases)
			cases = append(cases, &conversionPlanCase{plan: element})
		}
		cases[index].types = append(cases[index].types, member)
	}
	// Values that aren't converted come last, because they need no code.
	if index := slices.IndexFunc(cases, func(other *conversionPlanCase) bool { return other.plan == nil }); index >= 0 {
		unchanged := cases[index]
		cases = append(slices.Delete(cases, index, index+1), unchanged)
	}
	for i, unionCase := range cases[:len(cases)-1] {
		var others []*Type
		for _, other := range cases[i+1:] {
			others = append(others, other.types...)
		}
		// The members of a split are types of the target, so the value can have properties they don't declare.
		exact := plan.kind == conversionPlanKindUnion && !plan.open
		unionCase.test = p.getUnionTest(unionCase.types, others, exact, 0)
		if unionCase.test == nil {
			return nil, false
		}
	}
	return cases, true
}

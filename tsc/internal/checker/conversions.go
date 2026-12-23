package checker

import (
	"slices"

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
// The rules are defined in docs/ts-static/type-theory.md. Conversions that depend on the order of a union
// (ticket 19) or on a type parameter (ticket 14) are errors for now.

// The conversions of one source file, by the expression whose result is converted.
type fileConversions map[*ast.Node]*printer.Conversion

// getConversionsOfFile finds the conversions in a file and reports those that aren't possible.
func (c *Checker) getConversionsOfFile(file *ast.SourceFile) fileConversions {
	if conversions, ok := c.conversionsOfFile[file]; ok {
		return conversions
	}
	w := &conversionWalker{c: c, conversions: make(fileConversions)}
	w.visit = w.visitNode
	file.AsNode().ForEachChild(w.visit)
	if c.conversionsOfFile == nil {
		c.conversionsOfFile = make(map[*ast.SourceFile]fileConversions)
	}
	c.conversionsOfFile[file] = w.conversions
	return w.conversions
}

type conversionPlanKind int32

const (
	conversionPlanKindPending conversionPlanKind = iota
	conversionPlanKindRecord
	conversionPlanKindDictionary
	conversionPlanKindArray
	conversionPlanKindFunction
	conversionPlanKindVoid
	conversionPlanKindUnion  // The source is a union, and each member has its own plan
	conversionPlanKindSplit  // One source type, of which each part converts to another member of the target
	conversionPlanKindChoice // The source converts to one or more members of the target
	conversionPlanKindUnsupported
)

type conversionPlanKey struct {
	source *Type
	target *Type
	open   bool
}

// A conversionPlan describes the conversion between two types. A nil plan leaves the value as it is, and so
// does a plan that turns out not to be needed.
type conversionPlan struct {
	conversionPlanKey
	kind       conversionPlanKind
	properties []conversionPlanProperty
	// The elements of an array or tuple, the parameters of a function, the parts of a union or split, or the
	// alternatives of a choice.
	elements   []*conversionPlan
	members    []*Type // The types that tell the elements of a union or split apart
	rest       *conversionPlan
	hasRest    bool
	result     *conversionPlan
	dropResult bool

	// The elements of a choice are alternatives, of which the order of the target union decides. Other choices
	// with several elements depend on a type parameter.
	ordered bool

	drops     bool // This plan changes the value even if none of its parts do
	needed    bool // This plan changes some value
	problem   *diagnostics.Message
	converted bool
	output    *printer.Conversion
}

type conversionPlanProperty struct {
	name     string
	optional bool
	plan     *conversionPlan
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
	p := &conversionPlanner{c: c}
	plan := p.build(source, target, open)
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
}

func (p *conversionPlanner) build(source *Type, target *Type, open bool) *conversionPlan {
	source = p.normalize(source)
	target = p.normalize(target)
	if source.flags&(TypeFlagsAny|TypeFlagsNever) != 0 || target.flags&(TypeFlagsAnyOrUnknown|TypeFlagsNonPrimitive) != 0 {
		return nil
	}
	if open && maybeVoid(source) {
		// The function that was called can return anything where its constraint says `void`.
		return p.plan(source, target, open, func(plan *conversionPlan) {
			if source.flags&TypeFlagsVoid != 0 {
				plan.kind = conversionPlanKindVoid
				plan.drops = true
			} else {
				plan.fail(diagnostics.Converting_type_0_to_type_1_depends_on_a_type_parameter_which_is_not_supported_yet)
			}
		})
	}
	if everyType(source, isPrimitiveConversionType) && p.isPrimitiveConversion(source, target) {
		return nil
	}
	if source == target && (!open || p.isGeneric(source)) {
		return nil
	}
	if !open && p.c.isTypeIdenticalTo(source, target) {
		return nil
	}
	return p.plan(source, target, open, func(plan *conversionPlan) {
		if source.flags&TypeFlagsUnion != 0 {
			plan.kind = conversionPlanKindUnion
			for _, member := range source.Types() {
				plan.members = append(plan.members, member)
				plan.elements = append(plan.elements, p.build(member, target, open))
			}
			return
		}
		p.fillMember(plan)
	})
}

// plan returns the plan for two types, and calls fill for a new one. The plan is recorded before it is
// filled, so recursive types end here.
func (p *conversionPlanner) plan(source *Type, target *Type, open bool, fill func(plan *conversionPlan)) *conversionPlan {
	key := conversionPlanKey{source: source, target: target, open: open}
	if plan, ok := p.c.conversionPlans[key]; ok {
		return plan
	}
	plan := &conversionPlan{conversionPlanKey: key}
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

// normalize removes `& {}` from type parameters, which only says that they aren't null or undefined.
func (p *conversionPlanner) normalize(t *Type) *Type {
	t = p.c.getReducedType(t)
	if !someType(t, func(t *Type) bool { return t.flags&TypeFlagsIntersection != 0 && p.isGeneric(t) }) {
		return t
	}
	return p.c.mapType(t, func(t *Type) *Type {
		if t.flags&TypeFlagsIntersection == 0 {
			return t
		}
		types := core.Filter(t.Types(), func(t *Type) bool { return t != p.c.emptyTypeLiteralType })
		if len(types) == len(t.Types()) || len(types) == 0 {
			return t
		}
		return p.c.getIntersectionType(types)
	})
}

func isPrimitiveConversionType(t *Type) bool {
	return t.flags&(TypeFlagsPrimitive|TypeFlagsNever|TypeFlagsTemplateLiteral|TypeFlagsStringMapping|TypeFlagsIndex) != 0
}

// isPrimitiveConversion reports whether a primitive value matches the primitive members of the target.
func (p *conversionPlanner) isPrimitiveConversion(source *Type, target *Type) bool {
	return p.c.isTypeAssignableTo(source, p.c.filterType(target, func(t *Type) bool { return isPrimitiveConversionType(p.constraintOf(t)) }))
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
		if core.Some(targets, func(t *Type) bool { return t == source || p.c.isTypeIdenticalTo(source, t) }) {
			// A value that has type T is unchanged.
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
		if p.isGeneric(target) || p.isGeneric(constraint) || !p.c.isTypeAssignableTo(constraint, target) {
			plan.fail(diagnostics.Converting_type_0_to_type_1_depends_on_a_type_parameter_which_is_not_supported_yet)
			return
		}
		plan.kind = conversionPlanKindChoice
		plan.elements = []*conversionPlan{p.build(constraint, target, true /*open*/)}
		return
	}
	if isPrimitiveConversionType(source) {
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
	matches := core.Filter(candidates, func(t *Type) bool { return p.c.isTypeAssignableTo(source, t) })
	switch {
	case len(candidates) == 0:
		plan.fail(diagnostics.Type_0_cannot_be_converted_to_type_1_because_they_are_different_kinds_of_values)
	case len(matches) == 0:
		// No member takes the whole type, so a property with a union of types decides.
		plan.kind = conversionPlanKindSplit
		for _, candidate := range p.selectPartTargets(source, candidates) {
			plan.members = append(plan.members, candidate)
			plan.elements = append(plan.elements, p.plan(source, candidate, open, p.fillPart))
		}
	case len(candidates) == 1 && target.flags&TypeFlagsUnion == 0:
		if p.isGeneric(target) {
			plan.fail(diagnostics.Converting_type_0_to_type_1_depends_on_a_type_parameter_which_is_not_supported_yet)
			return
		}
		p.fillSingle(plan)
	default:
		plan.kind = conversionPlanKindChoice
		if len(candidates) > 1 && (open || core.Some(candidates, p.isGeneric)) {
			// Harmless if one member keeps the whole value. See finish.
			plan.problem = diagnostics.Converting_type_0_to_type_1_depends_on_a_type_parameter_which_is_not_supported_yet
		} else if matches = p.selectTargets(source, matches); len(matches) > 1 {
			// Harmless if all of them give the same result. See finish.
			plan.problem = diagnostics.Converting_type_0_to_type_1_can_match_several_members_of_a_union_which_is_not_supported_yet
			plan.ordered = true
		}
		for _, match := range matches {
			plan.elements = append(plan.elements, p.build(source, match, open))
		}
	}
}

// selectTargets removes the members of a union that can't be the first one to which the source converts. Several
// remain if that depends on the order of the union.
func (p *conversionPlanner) selectTargets(source *Type, matches []*Type) []*Type {
	if index := slices.IndexFunc(matches, func(t *Type) bool { return p.c.isTypeIdenticalTo(source, t) }); index >= 0 {
		// An earlier member that takes this one would be an error.
		return matches[index : index+1]
	}
	return core.Filter(matches, func(t *Type) bool {
		return !core.Some(matches, func(other *Type) bool { return p.comesBefore(other, t) })
	})
}

// comesBefore reports whether one member of a union has to be written before another, because it would lose its
// values otherwise. See checkUnion in staticrules.go.
func (p *conversionPlanner) comesBefore(a *Type, b *Type) bool {
	return a != b && p.convertsTo(a, b) && !p.convertsTo(b, a)
}

// selectPartTargets does the same as selectTargets for a record type of which only parts convert to a member.
// A part has one type of the union for each property, such as one literal.
func (p *conversionPlanner) selectPartTargets(source *Type, candidates []*Type) []*Type {
	c := p.c
	if p.kindOf(source) != valueKindRecord || core.Some(candidates, p.isGeneric) {
		return candidates
	}
	properties := c.getPropertiesOfType(source)
	// The types that a property has in the parts that convert to the target.
	getTypes := func(prop *ast.Symbol, target *Type) []*Type {
		types := c.getTypeOfSymbol(prop).Distributed()
		targetProp := c.getPropertyOfType(target, prop.Name())
		if targetProp == nil {
			return types
		}
		if prop.Flags()&ast.SymbolFlagsOptional != 0 && targetProp.Flags()&ast.SymbolFlagsOptional == 0 {
			return nil
		}
		targetType := c.getTypeOfSymbol(targetProp)
		return core.Filter(types, func(t *Type) bool { return c.isTypeAssignableTo(t, targetType) })
	}
	converts := func(target *Type) bool {
		return core.Every(properties, func(prop *ast.Symbol) bool { return len(getTypes(prop, target)) != 0 })
	}
	takesPartsOf := func(target *Type, other *Type) bool {
		return core.Every(properties, func(prop *ast.Symbol) bool {
			types := getTypes(prop, target)
			return core.Every(getTypes(prop, other), func(t *Type) bool { return slices.Contains(types, t) })
		})
	}
	return core.Filter(candidates, func(t *Type) bool {
		return !core.Some(candidates, func(other *Type) bool { return p.comesBefore(other, t) && converts(other) && takesPartsOf(other, t) })
	})
}

// fillPart plans the conversion of the values of a record type that match one member of a union.
func (p *conversionPlanner) fillPart(plan *conversionPlan) {
	if p.isGeneric(plan.target) {
		plan.fail(diagnostics.Converting_type_0_to_type_1_depends_on_a_type_parameter_which_is_not_supported_yet)
		return
	}
	if p.kindOf(plan.source) != valueKindRecord || p.kindOf(plan.target) != valueKindRecord {
		plan.fail(diagnostics.Converting_type_0_to_type_1_is_not_supported_yet)
		return
	}
	p.fillRecord(plan)
}

type valueKind int32

const (
	valueKindRecord valueKind = iota
	valueKindArray
	valueKindFunction
	valueKindOther
)

func (p *conversionPlanner) kindOf(t *Type) valueKind {
	switch {
	case t.flags&(TypeFlagsObject|TypeFlagsIntersection) == 0:
		return valueKindOther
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
	default:
		plan.fail(diagnostics.Converting_type_0_to_type_1_is_not_supported_yet)
	}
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
	convertProperty := func(name string, sourceType *Type, targetType *Type) *conversionPlan {
		if !c.isTypeAssignableTo(sourceType, targetType) {
			// Only the part of the property's type that belongs to this member of the target.
			sourceType = c.filterType(sourceType, func(t *Type) bool { return p.mayFit(t, targetType, open, 0) })
			if !c.isTypeAssignableTo(sourceType, targetType) {
				plan.fail(diagnostics.Converting_type_0_to_type_1_is_not_supported_yet)
				return nil
			}
		}
		return p.build(sourceType, targetType, open)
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
			plan.rest = p.build(info.valueType, targetInfo.valueType, open)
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
		propPlan := convertProperty(prop.Name(), c.removeMissingType(c.getTypeOfSymbol(prop), optional), propTarget)
		if plan.kind == conversionPlanKindUnsupported {
			return
		}
		plan.properties = append(plan.properties, conversionPlanProperty{name: prop.Name(), optional: optional, plan: propPlan})
	}
	for _, prop := range c.getPropertiesOfType(target) {
		if c.getPropertyOfType(source, prop.Name()) != nil {
			continue
		}
		if info := c.getApplicableIndexInfoForName(source, prop.Name()); info != nil {
			propPlan := convertProperty(prop.Name(), info.valueType, targetType(prop.Name()))
			if plan.kind == conversionPlanKindUnsupported {
				return
			}
			plan.properties = append(plan.properties, conversionPlanProperty{name: prop.Name(), optional: true, plan: propPlan})
		} else if open {
			// The type argument may declare this property.
			plan.fail(diagnostics.Converting_type_0_to_type_1_depends_on_a_type_parameter_which_is_not_supported_yet)
			return
		}
	}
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
	convertElement := func(index int) *conversionPlan {
		source := p.getElementTypeAt(plan.source, index)
		target := p.getElementTypeAt(plan.target, index)
		if source == nil || target == nil {
			return nil
		}
		return p.build(source, target, plan.open)
	}
	for i := range fixedLength {
		plan.elements = append(plan.elements, convertElement(i))
	}
	plan.rest = convertElement(fixedLength)
}

func (p *conversionPlanner) fillFunction(plan *conversionPlan) {
	c := p.c
	sourceSignature := p.getSingleSignature(plan.source)
	targetSignature := p.getSingleSignature(plan.target)
	if sourceSignature == nil || targetSignature == nil {
		plan.fail(diagnostics.Converting_type_0_to_type_1_is_not_supported_yet)
		return
	}
	if len(sourceSignature.TypeParameters()) != 0 && !core.Same(sourceSignature.TypeParameters(), targetSignature.TypeParameters()) {
		sourceSignature = c.instantiateSignatureInContextOf(sourceSignature, targetSignature, nil /*inferenceContext*/, c.compareTypesAssignable)
	}
	plan.kind = conversionPlanKindFunction
	// The type argument may be a function with further optional parameters.
	plan.drops = plan.open

	sourceCount := c.getParameterCount(sourceSignature)
	targetCount := c.getParameterCount(targetSignature)
	sourceHasRest := c.hasEffectiveRestParameter(sourceSignature)
	targetHasRest := c.hasEffectiveRestParameter(targetSignature)
	if (c.getNonArrayRestType(sourceSignature) != nil || c.getNonArrayRestType(targetSignature) != nil) &&
		c.getNonArrayRestType(sourceSignature) != c.getNonArrayRestType(targetSignature) {
		plan.fail(diagnostics.Converting_type_0_to_type_1_depends_on_a_type_parameter_which_is_not_supported_yet)
		return
	}
	if !targetHasRest && (sourceHasRest || sourceCount > targetCount) {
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
		if plan.open || !everyType(sourceResult, func(t *Type) bool { return t.flags&(TypeFlagsVoidLike|TypeFlagsNever) != 0 }) {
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
	if depth > 5 || source == target || target.flags&TypeFlagsAnyOrUnknown != 0 {
		return true
	}
	if p.isGeneric(target) {
		return !everyType(p.constraintOf(target), isPrimitiveConversionType) || isPrimitiveConversionType(source)
	}
	if source.flags&TypeFlagsUnion != 0 || target.flags&TypeFlagsUnion != 0 {
		return someType(source, func(s *Type) bool {
			return someType(target, func(t *Type) bool { return p.mayFit(s, t, open, depth+1) })
		})
	}
	source = p.constraintOf(source)
	if isPrimitiveConversionType(source) || isPrimitiveConversionType(target) {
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
	if kind == valueKindArray {
		// If only the empty array matches, it is the same value as either type.
		sourceElement := c.getIndexTypeOfType(source, c.numberType)
		targetElement := c.getIndexTypeOfType(target, c.numberType)
		return sourceElement == nil || targetElement == nil || sourceElement.flags&TypeFlagsNever != 0 ||
			p.mayFit(sourceElement, targetElement, open, depth+1)
	}
	if kind != valueKindRecord {
		return true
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
		}
		return &printer.ConversionTest{Kind: printer.ConversionTestKindTypeof, Text: kindA}
	case isUnitType(a) && isUnitType(b):
		if a.flags&TypeFlagsLiteral == 0 || b.flags&TypeFlagsLiteral == 0 || p.c.getRegularTypeOfLiteralType(a) == p.c.getRegularTypeOfLiteralType(b) {
			return nil
		}
		value := a.AsLiteralType().value
		if value == nil {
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
			return &printer.ConversionTest{Kind: printer.ConversionTestKindProperty, Text: prop.Name(), Operands: []*printer.ConversionTest{test}}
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
	return a.Kind == b.Kind && a.Text == b.Text && a.Value == b.Value && slices.EqualFunc(a.Operands, b.Operands, isSameConversionTest)
}

func combineConversionTests(kind printer.ConversionTestKind, tests []*printer.ConversionTest) *printer.ConversionTest {
	if len(tests) == 1 {
		return tests[0]
	}
	// A property can be read only after the tests that rule out null and undefined.
	slices.SortStableFunc(tests, func(a *printer.ConversionTest, b *printer.ConversionTest) int {
		return core.IfElse(readsProperty(a), 1, 0) - core.IfElse(readsProperty(b), 1, 0)
	})
	return &printer.ConversionTest{Kind: kind, Operands: tests}
}

func readsProperty(test *printer.ConversionTest) bool {
	return test.Kind == printer.ConversionTestKindProperty || test.Kind == printer.ConversionTestKindHas ||
		test.Kind == printer.ConversionTestKindHasNot || core.Some(test.Operands, readsProperty)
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

// finish decides which of the new plans are needed. A plan is needed if it drops something itself or if a
// part of it is needed, so the smallest solution is the right one for recursive types.
func (p *conversionPlanner) finish() {
	for changed := true; changed; {
		changed = false
		for _, plan := range p.plans {
			if plan.needed {
				continue
			}
			needed := plan.drops
			if plan.kind == conversionPlanKindChoice {
				needed = core.Every(plan.elements, isNeeded) || plan.ordered && core.Some(plan.elements, isNeeded)
			} else if !needed {
				plan.forEachPart(func(part *conversionPlan) { needed = needed || isNeeded(part) })
			}
			if needed {
				plan.needed = true
				changed = true
			}
		}
	}
	// The order of a union doesn't matter where all members give the same result. Plans can depend on each other.
	for changed := true; changed; {
		changed = false
		for _, plan := range p.plans {
			if plan.ordered && plan.needed && core.Every(plan.elements[1:], func(element *conversionPlan) bool {
				return isSameConversion(plan.elements[0], element, make(map[[2]*conversionPlan]bool))
			}) {
				plan.elements = plan.elements[:1]
				plan.problem = nil
				plan.ordered = false
				changed = true
			}
		}
	}
	p.plans = nil
}

// isSameConversion reports whether two plans treat every value in the same way.
func isSameConversion(a *conversionPlan, b *conversionPlan, assumed map[[2]*conversionPlan]bool) bool {
	a, b = skipChoices(a), skipChoices(b)
	if a == b {
		return true
	}
	if a == nil || b == nil || a.kind != b.kind || a.problem != nil || b.problem != nil ||
		len(a.properties) != len(b.properties) || len(a.elements) != len(b.elements) || !slices.Equal(a.members, b.members) ||
		a.hasRest != b.hasRest || a.dropResult != b.dropResult {
		return false
	}
	key := [2]*conversionPlan{a, b}
	if assumed[key] {
		return true
	}
	assumed[key] = true
	for i, property := range a.properties {
		other := b.properties[i]
		if property.name != other.name || property.optional != other.optional || !isSameConversion(property.plan, other.plan, assumed) {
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

// skipChoices returns the plan that applies to every value of the given one, or nil if none is needed.
func skipChoices(plan *conversionPlan) *conversionPlan {
	for isNeeded(plan) {
		if plan.kind != conversionPlanKindChoice || plan.problem != nil {
			return plan
		}
		plan = plan.elements[0]
	}
	return nil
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
			output.Properties = append(output.Properties, printer.ConversionProperty{Name: property.name, Optional: property.optional, Conversion: convert(property.plan)})
		}
		output.Rest = convert(plan.rest)
	case conversionPlanKindArray:
		output.Kind = printer.ConversionKindArray
		output.Elements = core.Map(plan.elements, convert)
		output.Rest = convert(plan.rest)
	case conversionPlanKindFunction:
		output.Kind = printer.ConversionKindFunction
		output.Elements = core.Map(plan.elements, convert)
		output.Rest = convert(plan.rest)
		output.HasRest = plan.hasRest
		output.Result = convert(plan.result)
		output.DropResult = plan.dropResult
	case conversionPlanKindVoid:
		output.Kind = printer.ConversionKindVoid
	case conversionPlanKindUnion, conversionPlanKindSplit:
		output.Kind = printer.ConversionKindUnion
		cases, ok := p.getCases(plan)
		if !ok {
			plan.problem = diagnostics.Converting_type_0_to_type_1_can_match_several_members_of_a_union_which_is_not_supported_yet
			if plan.open || core.Some(plan.members, p.isGeneric) {
				plan.problem = diagnostics.Converting_type_0_to_type_1_depends_on_a_type_parameter_which_is_not_supported_yet
			}
			report(plan)
			return nil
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
	if plan == nil || plan.problem != nil || own != nil && own.target != plan.target {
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

// getCases groups the members of a union by how they are converted, and finds tests to tell the groups
// apart. It fails if two members with different conversions aren't exclusive.
func (p *conversionPlanner) getCases(plan *conversionPlan) ([]*conversionPlanCase, bool) {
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

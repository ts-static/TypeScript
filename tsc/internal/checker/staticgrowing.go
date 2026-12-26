package checker

import (
	"slices"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
	"github.com/microsoft/TypeScript/tsc/internal/diagnostics"
)

// A conversion between types that contain ever larger versions of themselves can't be planned part by part, because the parts
// never end. It is possible nevertheless if it is steady, which means that every level needs the same code:
//
//	type Nested<T> = { v: T; n?: Nested<T[]> };
//	type Named<S> = { v: S; name: string; n?: Named<S> };
//
// Each level of a conversion from `Named<[]>` to `Nested<string[]>` drops `name`, and nothing else changes. So one function that
// calls itself does all of them.
//
// To find this function, a growingConversion plans the conversion of the declared types, whose type arguments are filled with
// type parameters of its own. As a declarationProof does, it can also keep the type arguments of one side. Where the plan needs
// the conversion of a type parameter, as from `[]` to `T`, it takes the one of the first level, from `[]` to `string[]`. Then
// it checks every place where the declared types occur again. In `n`, `T` is `T[]`, so the conversion from `[]` to `T[]` has to be
// the same as the one from `[]` to `T`. If all of them are, the plan is right on every level, by induction on the size of the
// value.
//
// A type argument that is the same on every level keeps its type instead, see getConstantParameters. Two type parameters whose
// arguments are always the same are one.
//
// Nothing may depend on what a type parameter stands for, except for its conversion. If the member of a union that takes a value
// does, no member may change it, see keepsValue. A function that could need a label is an error.

// A growingFrame is a pair of declared types whose conversion is planned once.
type growingFrame struct {
	plan       *conversionPlan
	parameters []*Type // Of both types
	// For each type parameter of the target, the index of the one of the source that has the same type argument, or -1. Then only one
	// of them is used.
	shared  []int
	parts   []growingPart
	defined []*Type // The type parameters that never stand for a type with `undefined`
	// Pairs of which at least one is a type parameter, and whose conversion never changes a value, see keepsValue
	unchanged []declarationPair
	// Pairs of a type and a type parameter whose type argument never takes a value of the type, see requireNeverTaken
	notTaken []declarationPair
	uses     []growingUse
}

// A growingPart is a pair of types of which at least one is a type parameter, and the plan for its conversion.
type growingPart struct {
	source, target *Type
	plan           *conversionPlan
}

// A growingUse is a place where a pair of declared types occurs, and the type arguments there.
type growingUse struct {
	frame   *growingFrame // The pair of declared types that contains it, or nil for the types that are converted
	mapper  *TypeMapper
	isFirst bool
	// The number of elements of `parts`, `defined`, `unchanged` and `notTaken` for which the type arguments have been checked
	checkedParts     int
	checkedDefined   int
	checkedUnchanged int
	checkedNotTaken  int
}

type growingConversion struct {
	kept       proofSide
	shares     bool        // Whether type parameters with the same type argument are the same
	env        *versionEnv // For the types that are converted
	frames     map[declarationPair]*growingFrame
	order      []*growingFrame
	current    *growingFrame
	parameters map[*Type]bool
	mentions   map[*Type]bool
	versions   map[*Type]int // How often a declaration is among the types that are kept
	unchanged  map[declarationPair]bool
	same       [][2]*conversionPlan
	failed     bool
}

type growingKey struct {
	source, target *Type
	env            *versionEnv
}

// A growingCheck belongs to a plan that is right only if some plans are the same. They can depend on one that wasn't finished yet.
type growingCheck struct {
	key  growingKey
	plan *conversionPlan
	same [][2]*conversionPlan
}

// grows reports whether a type that isn't a union contains many versions of itself, so that it may have endlessly many parts.
func (p *conversionPlanner) grows(t *Type) bool {
	return t.flags&TypeFlagsObject != 0 && !p.c.isArrayOrTupleType(t) && !p.c.isNominalType(t) && p.hasGrowingPart(t)
}

// isEndless reports whether the parts of a type never end, or whether there are at least too many of them.
func (p *conversionPlanner) isEndless(t *Type) bool {
	return p.hasGrowingPart(t) && p.searchParts(t, true /*functions*/, true /*limit*/, func(*Type) bool { return false })
}

// surveyGrowing looks at the declarations of a type that has a part that grows. Looking at the parts themselves would find ever
// larger ones. It returns nil for other types, and if the declarations don't show everything.
func (p *conversionPlanner) surveyGrowing(t *Type) *typeSurvey {
	if !p.hasGrowingPart(t) {
		return nil
	}
	survey := p.surveyTypes([]*Type{t})
	if survey.isUnknown || len(survey.nominals) != 0 {
		return nil
	}
	return survey
}

// surveyFindsFunction reports whether the values of the types can have a function, also in a type parameter that belongs to the code around the
// type. The type parameters of a growingConversion never stand for a function that could need a label.
func (p *conversionPlanner) surveyFindsFunction(survey *typeSurvey) bool {
	return survey.hasFunction || core.Some(survey.open, func(parameter *Type) bool { return !p.c.growingParameters[parameter] })
}

// holdsFunctionWhileGrowing is holdsFunction for a type that has a part that grows. It isn't known for other types.
func (p *conversionPlanner) holdsFunctionWhileGrowing(t *Type) (result bool, isKnown bool) {
	survey := p.surveyGrowing(t)
	return survey != nil && p.surveyFindsFunction(survey), survey != nil
}

// mentionsLabelsWhileGrowing is mayMentionLabels for a type that has a part that grows. It isn't known for other types.
func (p *conversionPlanner) mentionsLabelsWhileGrowing(t *Type) (result bool, isKnown bool) {
	survey := p.surveyGrowing(t)
	if survey == nil || !survey.hasChoice || !p.surveyFindsFunction(survey) {
		return false, survey != nil
	}
	if t.flags&TypeFlagsObject == 0 || p.isGeneric(t) || p.kindOf(t) != valueKindFunction {
		return true, true
	}
	// Often, only the parameters and the result grow.
	return core.Some(p.c.getSignaturesOfType(t, SignatureKindCall), func(signature *Signature) bool {
		return p.someSignaturePart(signature, func(part *Type) bool { return part == t || p.mayMentionLabels(part) })
	}), true
}

func (p *conversionPlanner) hasGrowingPart(t *Type) bool {
	result, ok := p.c.growingTypes[t]
	if !ok {
		result = p.searchNestedParts(t, true /*functions*/, true /*limit*/, maxNestedInstantiations, func(*Type) bool { return false })
		if p.c.growingTypes == nil {
			p.c.growingTypes = make(map[*Type]bool)
		}
		p.c.growingTypes[t] = result
	}
	return result
}

// buildGrowing plans the conversion of a type that grows, or to one. It fails if the levels need different code. The caller then
// plans the conversion part by part, in case the types end, and has to remove the pair from notSteady after that.
func (p *conversionPlanner) buildGrowing(source *Type, target *Type, sourceUnion *Type, targetUnion *Type) (*conversionPlan, bool) {
	c := p.c
	if source == target || source.flags&target.flags&TypeFlagsObject == 0 || !p.grows(source) && !p.grows(target) {
		return nil, false
	}
	key := growingKey{source, target, p.env}
	if plan, ok := c.growingPlans[key]; ok {
		return plan, true
	}
	pair := declarationPair{getGrowingDeclaration(c, source), getGrowingDeclaration(c, target)}
	if slices.Contains(p.notSteady, pair) || p.growingDepth >= maxNestedInstantiations || !c.isTypeAssignableTo(p.fill(source), p.fill(target)) {
		return nil, false
	}
	survey := p.surveyTypes([]*Type{source, target})
	if survey.isUnknown || survey.hasFunction && (survey.hasChoice || sourceUnion != p.fill(source) || targetUnion != p.fill(target)) {
		return nil, false
	}
	env := p.env
	// The type arguments are converted on their own, and can contain types that grow, too.
	p.growingDepth++
	defer func() {
		p.growing, p.env = nil, env
		p.growingDepth--
	}()
	for attempt, kept := range []proofSide{proofSideNone, proofSideNone, proofSideSource, proofSideTarget} {
		g := &growingConversion{
			kept: kept, shares: attempt == 0, env: env, frames: make(map[declarationPair]*growingFrame),
			parameters: make(map[*Type]bool), mentions: make(map[*Type]bool), versions: make(map[*Type]int),
			unchanged: make(map[declarationPair]bool),
		}
		p.growing, p.env = g, nil
		start := len(p.plans)
		plan := p.buildGrowingInstance(source, target)
		for i := 0; i < len(g.order) && !g.failed; i++ {
			if p.checkGrowingUses(g.order[i]) {
				// There can be new parts and uses in any of them.
				i = -1
			}
		}
		if g.failed {
			continue
		}
		findNeeded(p.plans[start:])
		if core.Some(p.plans[start:], func(plan *conversionPlan) bool {
			return plan.problem == diagnostics.Converting_type_0_to_type_1_needs_ever_larger_types
		}) || !areSameConversions(g.same) {
			continue
		}
		p.growingChecks = append(p.growingChecks, growingCheck{key, plan, g.same})
		return plan, true
	}
	p.notSteady = append(p.notSteady, pair)
	return nil, false
}

func getGrowingDeclaration(c *Checker, t *Type) *Type {
	if declaration, parameters, _ := c.getDeclarationOfInstance(t); len(parameters) != 0 {
		return declaration
	}
	return t
}

func areSameConversions(pairs [][2]*conversionPlan) bool {
	return core.Every(pairs, func(pair [2]*conversionPlan) bool {
		return isSameConversion(pair[0], pair[1], make(map[[2]*conversionPlan]bool))
	})
}

// buildInFrame plans a conversion with the type parameters of a pair of declared types.
func (p *conversionPlanner) buildInFrame(frame *growingFrame, source *Type, target *Type) *conversionPlan {
	g := p.growing
	outer := g.current
	g.current = frame
	defer func() { g.current = outer }()
	return p.buildGrowingPart(source, target)
}

// checkGrowingUses compares the conversions of the type arguments in all places where a pair of declared types occurs. It
// returns whether there was something to do.
func (p *conversionPlanner) checkGrowingUses(frame *growingFrame) bool {
	c, g := p.c, p.growing
	changed := false
	// Building plans can add uses. The caller looks at these in the next round, because something has changed then.
	for i := range len(frame.uses) {
		for !g.failed && frame.uses[i].checkedParts < len(frame.parts) {
			changed = true
			use := &frame.uses[i]
			part := frame.parts[use.checkedParts]
			use.checkedParts++
			if use.isFirst {
				continue
			}
			plan := p.buildInFrame(use.frame, c.instantiateType(part.source, use.mapper), c.instantiateType(part.target, use.mapper))
			g.same = append(g.same, [2]*conversionPlan{part.plan, plan})
		}
		for !g.failed && frame.uses[i].checkedDefined < len(frame.defined) {
			changed = true
			use := &frame.uses[i]
			parameter := frame.defined[use.checkedDefined]
			use.checkedDefined++
			g.failed = !use.isFirst && !p.isDefinedAt(*use, parameter)
		}
		for !g.failed && frame.uses[i].checkedUnchanged < len(frame.unchanged) {
			changed = true
			use := &frame.uses[i]
			pair := frame.unchanged[use.checkedUnchanged]
			use.checkedUnchanged++
			outer := g.current
			g.current = use.frame
			g.failed = !p.keepsValue(c.instantiateType(pair.source, use.mapper), c.instantiateType(pair.target, use.mapper))
			g.current = outer
		}
		for !g.failed && frame.uses[i].checkedNotTaken < len(frame.notTaken) {
			changed = true
			use := &frame.uses[i]
			pair := frame.notTaken[use.checkedNotTaken]
			use.checkedNotTaken++
			outer := g.current
			g.current = use.frame
			p.requireNeverTaken(c.instantiateType(pair.source, use.mapper), c.instantiateType(pair.target, use.mapper))
			g.current = outer
		}
	}
	return changed
}

// requireNeverTaken lets the conversion fail if a type argument could take a value on some level. An earlier member of a union changes
// the value, so the levels where the type argument takes it, too, would need other code.
func (p *conversionPlanner) requireNeverTaken(source *Type, target *Type) {
	g := p.growing
	for _, t := range p.normalize(target).Distributed() {
		pair := declarationPair{source, t}
		switch {
		case !g.parameters[t]:
			if p.mayFit(g.env.fill(p.c, source), g.env.fill(p.c, t), false /*open*/, 0) {
				g.failed = true
			}
		case len(g.current.notTaken) == maxDeclarationRequirements:
			g.failed = true
		default:
			g.current.notTaken = core.AppendIfUnique(g.current.notTaken, pair)
		}
	}
}

// buildGrowingPart is buildIn for types that can mention the type parameters of a growingConversion.
func (p *conversionPlanner) buildGrowingPart(source *Type, target *Type) *conversionPlan {
	g := p.growing
	source, target = p.normalize(source), p.normalize(target)
	switch {
	case g.failed || source == target || source.flags&(TypeFlagsAny|TypeFlagsNever) != 0 || target.flags&(TypeFlagsAnyOrUnknown|TypeFlagsNonPrimitive) != 0:
		return nil
	case g.parameters[source] || g.parameters[target]:
		return p.convertParameter(source, target)
	case !p.mentionsGrowing(source) && !p.mentionsGrowing(target):
		p.growing, p.env = nil, g.env
		defer func() { p.growing, p.env = g, nil }()
		if !p.c.isTypeAssignableTo(p.fill(source), p.fill(target)) {
			g.failed = true
			return nil
		}
		return p.build(source, target, false /*open*/)
	}
	if source.flags&target.flags&TypeFlagsObject != 0 && !p.c.isArrayOrTupleType(source) && !p.c.isArrayOrTupleType(target) &&
		(getGrowingDeclaration(p.c, source) != source || getGrowingDeclaration(p.c, target) != target) {
		return p.buildGrowingInstance(source, target)
	}
	return p.plan(conversionPlanKey{source: source, target: target, sourceUnion: source, targetUnion: target}, p.fillGrowing)
}

// mentionsGrowing reports whether a type mentions the type parameters of the growingConversion.
func (p *conversionPlanner) mentionsGrowing(t *Type) bool {
	g := p.growing
	if g.current == nil {
		return false
	}
	result, ok := g.mentions[t]
	if !ok {
		result = p.c.mentionsSome(t, g.parameters)
		g.mentions[t] = result
	}
	return result
}

// convertParameter returns the plan for a pair of types of which at least one is a type parameter. It is the one for the type
// arguments of the first place where the declared types occur.
func (p *conversionPlanner) convertParameter(source *Type, target *Type) *conversionPlan {
	c, g, frame := p.c, p.growing, p.growing.current
	if index := slices.IndexFunc(frame.parts, func(part growingPart) bool { return part.source == source && part.target == target }); index >= 0 {
		return frame.parts[index].plan
	}
	if len(frame.parts) == maxDeclarationRequirements {
		g.failed = true
		return nil
	}
	first := frame.uses[0]
	plan := p.buildInFrame(first.frame, c.instantiateType(source, first.mapper), c.instantiateType(target, first.mapper))
	frame.parts = append(frame.parts, growingPart{source, target, plan})
	return plan
}

// omitsUndefinedWhileGrowing reports whether a property has to be left out if it is `undefined`. The target can leave it out, and
// doesn't accept `undefined` itself, as far as this is known.
func (p *conversionPlanner) omitsUndefinedWhileGrowing(defined *Type, hasUndefined bool, target *Type) bool {
	if !hasUndefined && p.isDefinedWhileGrowing(defined) {
		return false
	}
	// A type argument that accepts `undefined` keeps it.
	p.growing.failed = p.growing.failed || !p.isDefinedWhileGrowing(target)
	return true
}

// keepsUndefinedWhileGrowing reports whether a property can stay as it is because the target accepts `undefined` whenever the
// source has it.
func (p *conversionPlanner) keepsUndefinedWhileGrowing(source *Type, target *Type) bool {
	return everyType(source, func(t *Type) bool { return slices.Contains(target.Distributed(), t) || p.isDefinedWhileGrowing(t) })
}

// isDefinedWhileGrowing reports whether a type never contains `undefined`, whatever the type parameters stand for.
func (p *conversionPlanner) isDefinedWhileGrowing(t *Type) bool {
	g := p.growing
	return everyType(t, func(t *Type) bool {
		if !g.parameters[t] {
			filled := g.env.fill(p.c, t)
			return !p.acceptsUndefined(filled) && !p.argumentMayBeUndefined(filled)
		}
		if slices.Contains(g.current.defined, t) {
			return true
		}
		if !p.isDefinedAt(g.current.uses[0], t) {
			return false
		}
		g.current.defined = append(g.current.defined, t)
		return true
	})
}

// isDefinedAt is isDefinedWhileGrowing for the type argument of a type parameter.
func (p *conversionPlanner) isDefinedAt(use growingUse, parameter *Type) bool {
	g := p.growing
	outer := g.current
	g.current = use.frame
	defer func() { g.current = outer }()
	return p.isDefinedWhileGrowing(p.c.instantiateType(parameter, use.mapper))
}

// buildGrowingInstance plans the conversion between two declared types.
func (p *conversionPlanner) buildGrowingInstance(source *Type, target *Type) *conversionPlan {
	c, g := p.c, p.growing
	open := func(t *Type, side proofSide) (*Type, []*Type, []*Type) {
		declaration, parameters, arguments := c.getDeclarationOfInstance(t)
		if len(parameters) == 0 || g.kept == side {
			return t, nil, nil
		}
		// A type argument that is the same on every level doesn't need a type parameter that hides it.
		var constant, constantArguments, others, otherArguments []*Type
		for i, isConstant := range p.getConstantParameters(declaration, parameters) {
			if isConstant && !p.mentionsGrowing(arguments[i]) {
				constant, constantArguments = append(constant, parameters[i]), append(constantArguments, arguments[i])
			} else {
				others, otherArguments = append(others, parameters[i]), append(otherArguments, arguments[i])
			}
		}
		if len(constant) != 0 {
			declaration = c.instantiateType(declaration, newTypeMapper(constant, constantArguments))
		}
		return declaration, others, otherArguments
	}
	sourceDeclaration, sourceParameters, sourceArguments := open(source, proofSideSource)
	targetDeclaration, targetParameters, targetArguments := open(target, proofSideTarget)
	key := declarationPair{sourceDeclaration, targetDeclaration}
	frame := g.frames[key]
	if frame == nil {
		if len(g.order) == maxDeclarationRequirements {
			g.failed = true
			return nil
		}
		if keptType := core.IfElse(g.kept == proofSideTarget, target, source); g.kept != proofSideNone {
			declaration := getGrowingDeclaration(c, keptType)
			if g.versions[declaration]++; g.versions[declaration] > maxKeptVersions {
				g.failed = true
				return nil
			}
		}
		proof := &declarationProof{parameters: g.parameters}
		sourceBody, sourceRenamed := proof.renameParameters(c, sourceDeclaration, sourceParameters)
		shared := core.Map(targetArguments, func(argument *Type) int {
			if !g.shares {
				return -1
			}
			return slices.IndexFunc(sourceArguments, func(t *Type) bool { return c.isTypeIdenticalTo(t, argument) })
		})
		for i, index := range shared {
			if index >= 0 {
				targetDeclaration = c.instantiateType(targetDeclaration, newTypeMapper(targetParameters[i:i+1], sourceRenamed[index:index+1]))
			}
		}
		targetBody, targetRenamed := proof.renameParameters(c, targetDeclaration, targetParameters)
		frame = &growingFrame{parameters: slices.Concat(sourceRenamed, targetRenamed), shared: shared}
		if c.growingParameters == nil {
			c.growingParameters = make(map[*Type]bool)
		}
		for _, parameter := range frame.parameters {
			c.growingParameters[parameter] = true
		}
		// The conversions of the first type arguments are the ones that the plan uses, so they don't have to be compared.
		frame.uses = []growingUse{{frame: g.current, mapper: newTypeMapper(frame.parameters, slices.Concat(sourceArguments, targetArguments)), isFirst: true}}
		g.frames[key] = frame
		g.order = append(g.order, frame)
		outer := g.current
		g.current = frame
		defer func() { g.current = outer }()
		return p.plan(conversionPlanKey{source: sourceBody, target: targetBody, sourceUnion: sourceBody, targetUnion: targetBody}, func(plan *conversionPlan) {
			frame.plan = plan
			p.fillGrowing(plan)
		})
	}
	for i, index := range frame.shared {
		if index >= 0 && !c.isTypeIdenticalTo(sourceArguments[index], targetArguments[i]) {
			g.failed = true
			return nil
		}
	}
	frame.uses = append(frame.uses, growingUse{frame: g.current, mapper: newTypeMapper(frame.parameters, slices.Concat(sourceArguments, targetArguments))})
	return frame.plan
}

// getConstantParameters reports for each type parameter of a declared type whether the type has the same type argument for it
// wherever it occurs in itself, as `T` in `type A<S, T> = { v: S; n?: A<S[], T> }`.
func (p *conversionPlanner) getConstantParameters(declaration *Type, parameters []*Type) []bool {
	c := p.c
	if result, ok := c.constantParameters[declaration]; ok {
		return result
	}
	result := core.Map(parameters, func(*Type) bool { return true })
	survey := p.surveyDeclarations([]*Type{declaration}, func(declared *Type, arguments []*Type) {
		if declared == declaration {
			for i, argument := range arguments {
				result[i] = result[i] && argument == parameters[i]
			}
		}
	})
	if survey.isUnknown || len(survey.nominals) != 0 {
		result = make([]bool, len(parameters))
	}
	if c.constantParameters == nil {
		c.constantParameters = make(map[*Type][]bool)
	}
	c.constantParameters[declaration] = result
	return result
}

// fillGrowing is fillMember for types that mention the type parameters of a growingConversion.
func (p *conversionPlanner) fillGrowing(plan *conversionPlan) {
	c, g := p.c, p.growing
	source, target := plan.source, plan.target
	if source.flags&TypeFlagsUnion != 0 {
		plan.kind = conversionPlanKindUnion
		plan.members = source.Types()
		for _, member := range source.Types() {
			plan.elements = append(plan.elements, p.buildGrowingPart(member, target))
		}
		return
	}
	if p.isGeneric(source) || core.Some(target.Distributed(), func(t *Type) bool { return !g.parameters[t] && p.isGeneric(t) }) {
		g.failed = true
		return
	}
	if isPrimitiveConversionType(source) && !c.isNumericLiteral(source) {
		// Only a literal can become another value.
		plan.kind = conversionPlanKindChoice
		plan.elements = []*conversionPlan{nil}
		return
	}
	members := target.Distributed()
	if len(members) > 1 && c.findIdentical(source, core.Filter(members, func(t *Type) bool { return !g.parameters[t] })) != nil {
		// As in firstMatch, the value stays as it is. A type parameter in front could only take it if it stands for the same type.
		plan.kind = conversionPlanKindChoice
		plan.elements = []*conversionPlan{nil}
		return
	}
	// The members that can take the value, up to the first one that does so for all type arguments.
	var candidates []*Type
	for _, t := range members {
		if !g.parameters[t] {
			if !p.mayFit(source, t, false /*open*/, 0) {
				continue
			}
			if c.isTypeAssignableTo(source, t) {
				candidates = append(candidates, t)
				break
			}
			if !p.mentionsGrowing(source) && !p.mentionsGrowing(t) && !c.isEndlessComparison(source, t) {
				continue
			}
		}
		candidates = append(candidates, t)
	}
	switch {
	case len(candidates) == 0:
		g.failed = true
	case len(candidates) == 1 && candidates[0] == target:
		if p.kindOf(source) == valueKindFunction && core.Some([]*Type{source, target}, func(t *Type) bool {
			signature := p.getSingleSignature(t)
			return signature == nil || len(signature.TypeParameters()) != 0
		}) {
			g.failed = true
			return
		}
		p.fillSingle(plan)
	default:
		plan.kind = conversionPlanKindChoice
		if len(candidates) == 1 {
			plan.elements = []*conversionPlan{p.buildGrowingPart(source, candidates[0])}
			p.checkChoice(plan, source, candidates[0], members)
			return
		}
		// It depends on the type parameters which member takes the value. That doesn't matter if none of them changes it.
		plan.elements = []*conversionPlan{nil}
		g.failed = g.failed || !core.Every(candidates, func(t *Type) bool { return p.keepsValue(source, t) })
	}
}

// keepsValue reports whether converting a value never changes it, on every level where it fits the target at all. For example,
// a value of `{ i: S }` stays the same as one of `{ i: "a" }`, whatever `S` stands for, but one of `{ i: S; j: T }` loses `j`.
func (p *conversionPlanner) keepsValue(source *Type, target *Type) bool {
	c, g := p.c, p.growing
	source, target = p.normalize(source), p.normalize(target)
	pair := declarationPair{source, target}
	if source == target || g.unchanged[pair] {
		return true
	}
	if len(g.unchanged) == maxDifferencePairs {
		return false
	}
	// If this is wrong, the whole conversion fails.
	g.unchanged[pair] = true
	if g.parameters[source] || g.parameters[target] {
		if len(g.current.unchanged) == maxDeclarationRequirements {
			return false
		}
		g.current.unchanged = append(g.current.unchanged, pair)
		return true
	}
	if source.flags&TypeFlagsUnion != 0 {
		return core.Every(source.Types(), func(t *Type) bool { return p.keepsValue(t, target) })
	}
	if !p.mentionsGrowing(source) && !p.mentionsGrowing(target) {
		filledSource, filledTarget := g.env.fill(c, source), g.env.fill(c, target)
		if c.isTypeAssignableTo(filledSource, filledTarget) {
			g.same = append(g.same, [2]*conversionPlan{p.buildGrowingPart(source, target), nil})
			return true
		}
		if c.isEndlessComparison(filledSource, filledTarget) {
			return false
		}
		if p.isGeneric(source) || p.isGeneric(target) {
			// A value of a type parameter of the program only fits where its type does.
			return true
		}
	}
	if target.flags&TypeFlagsUnion != 0 {
		return core.Every(target.Types(), func(t *Type) bool { return p.keepsValue(source, t) })
	}
	if isPrimitiveConversionType(source) || isPrimitiveConversionType(target) {
		// It doesn't fit.
		return true
	}
	if p.isGeneric(source) || p.isGeneric(target) {
		return false
	}
	if kind := p.kindOf(source); kind != p.kindOf(target) {
		return true
	} else if kind == valueKindArray {
		return p.keepsElements(source, target)
	} else if kind == valueKindRecord {
		return p.keepsProperties(source, target)
	}
	return false
}

func (p *conversionPlanner) keepsElements(source *Type, target *Type) bool {
	fixedLength := 0
	for _, t := range []*Type{source, target} {
		if isTupleType(t) {
			tuple := t.TargetTupleType()
			if tuple.combinedFlags&ElementFlagsVariadic != 0 || tuple.fixedLength < len(tuple.elementInfos)-1 {
				return false
			}
			fixedLength = max(fixedLength, tuple.fixedLength)
		}
	}
	for i := range fixedLength + 1 {
		sourceElement, targetElement := p.getElementTypeAt(source, i), p.getElementTypeAt(target, i)
		if sourceElement != nil && targetElement != nil && !p.keepsValue(sourceElement, targetElement) {
			return false
		}
	}
	return true
}

func (p *conversionPlanner) keepsProperties(source *Type, target *Type) bool {
	c := p.c
	sourceInfos, targetInfos := c.getIndexInfosOfType(source), c.getIndexInfosOfType(target)
	getType := func(prop *ast.Symbol) *Type {
		return c.removeMissingType(c.getTypeOfSymbol(prop), prop.Flags()&ast.SymbolFlagsOptional != 0)
	}
	for _, prop := range c.getPropertiesOfType(target) {
		if c.getPropertyOfType(source, prop.Name()) != nil {
			continue
		}
		if prop.Flags()&ast.SymbolFlagsOptional == 0 {
			// It doesn't fit.
			return true
		}
		if len(sourceInfos) != 0 {
			return false
		}
	}
	if len(sourceInfos) > 1 || len(targetInfos) > 1 || len(sourceInfos) > len(targetInfos) {
		return false
	}
	if len(sourceInfos) != 0 && !(p.keepsUndefinedWhileGrowing(sourceInfos[0].valueType, targetInfos[0].valueType) && p.keepsValue(sourceInfos[0].valueType, targetInfos[0].valueType)) {
		return false
	}
	return core.Every(c.getPropertiesOfType(source), func(prop *ast.Symbol) bool {
		targetProp := c.getPropertyOfType(target, prop.Name())
		var targetType *Type
		if targetProp != nil {
			targetType = getType(targetProp)
		} else if info := c.getApplicableIndexInfoForName(target, prop.Name()); info != nil {
			targetType = info.valueType
		} else {
			return false
		}
		sourceType := getType(prop)
		if prop.Flags()&ast.SymbolFlagsOptional == 0 && (targetProp == nil || targetProp.Flags()&ast.SymbolFlagsOptional != 0) && !p.keepsUndefinedWhileGrowing(sourceType, targetType) {
			// A property that is `undefined` could be left out.
			return false
		}
		return p.keepsValue(sourceType, targetType)
	})
}

// fitsByConversion reports whether every value of a type that grows fits another one because its type converts to that, without a
// literal that becomes another number. It counts the failures for each pair of declared types, because the levels below usually
// fail, too, and there can be hundreds of them.
func (p *conversionPlanner) fitsByConversion(source *Type, target *Type, failures map[declarationPair]int) bool {
	c := p.c
	if source.flags&target.flags&TypeFlagsObject == 0 || !p.grows(source) && !p.grows(target) {
		return false
	}
	pair := declarationPair{getGrowingDeclaration(c, source), getGrowingDeclaration(c, target)}
	if failures[pair] >= maxNestedInstantiations || !c.isTypeAssignableTo(source, target) {
		return false
	}
	plan := c.getConversionPlan(source, target, false /*open*/)
	if plan == nil || plan.problem == nil && !plan.convertsNumbers() && !plan.some(make(map[*conversionPlan]bool), func(plan *conversionPlan) bool { return plan.problem != nil }) {
		return true
	}
	failures[pair]++
	return false
}

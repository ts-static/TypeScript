package checker

import (
	"maps"
	"math"
	"slices"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
	"github.com/microsoft/TypeScript/tsc/internal/diagnostics"
)

// TypeScript stops comparing two types that contain ever larger versions of themselves, and takes them to be related. In
// ts-static, that would give values a false type. So the comparison continues, and is a failure if it finds no end. Before, a
// declarationProof tries to compare all versions at once:
//
//	type N<T> = { v: T; n?: N<T[]> };
//	type O<T> = { v: T; w: string; n?: O<T[]> };
//
// To show that `O<S>` converts to `N<T>`, it collects what the two bodies require of `S` and `T`, here that `S` converts to
// `T`. The nested pair `O<S[]>` and `N<T[]>` has to meet the same requirements, which is so if `S[]` converts to `T[]`, and
// this adds nothing new. If it does, everything is checked again until nothing changes. A program has finitely many
// declarations, and a proof with too many requirements fails, so this ends.
//
// If that fails, the type arguments of one side are kept as they are. With `type A<S> = { v: S; w: string; n?: A<S> }`, every
// `A<[]>` converts to `N<string[]>`, because the source stays the same on each level, and `[]` converts to `string[]`,
// `string[][]` and so on.
//
// The result is a consistent set of pairs, as described under "Recursive types" in docs/ts-static/type-theory.md: all pairs of
// versions whose type arguments meet the requirements.
//
// A failed proof doesn't show that the types aren't related. That needs a difference between them, which a differenceSearch
// looks for on the first levels. If there is none, the comparison is undecided, see isEndlessComparison. The answer "no" isn't
// safe then: a value would become a later member of a union, although an earlier one takes it.

const (
	maxDeclarationRequirements = 20
	maxDeclarationRounds       = 50
	// How many versions of one declaration a proof keeps, before it takes them to grow without end
	maxKeptVersions = 10
	// How many levels, and how many pairs for each number of levels, a search for a difference looks at
	maxDifferenceDepth = 40
	maxDifferencePairs = 2000
)

// proofSide says for which type a proof keeps the type arguments, instead of proving something about all of them.
type proofSide int32

const (
	proofSideNone proofSide = iota
	proofSideSource
	proofSideTarget
)

type declarationPair struct {
	source, target *Type
}

// declarationRequirements says for which type arguments one declared type is related to another.
type declarationRequirements struct {
	source, target               *Type   // The bodies, with new type parameters
	sourceParameters, parameters []*Type // The type parameters of the source, and those of both
	required                     []declarationPair
	failed                       bool
}

type declarationProof struct {
	pairs      map[declarationPair]*declarationRequirements
	order      []*declarationRequirements
	parameters map[*Type]bool           // All new type parameters
	current    *declarationRequirements // The pair of declarations whose bodies are compared, or nil for the two types themselves
	results    *Relation                // They only hold while the same bodies are compared
	steps      int
	changed    bool
	kept       proofSide
	versions   map[*Type]int // How often a declaration is among the types that are kept
}

// proveByDeclaration reports whether the declarations of two types show that they are related.
func (r *Relater) proveByDeclaration(source *Type, target *Type) bool {
	return r.proveKeeping(proofSideNone, source, target) || r.proveKeeping(proofSideSource, source, target) || r.proveKeeping(proofSideTarget, source, target)
}

func (r *Relater) proveKeeping(kept proofSide, source *Type, target *Type) bool {
	saveReliabilityFlags := r.c.reliabilityFlags
	defer func() { r.c.reliabilityFlags = saveReliabilityFlags }()
	proof := &declarationProof{kept: kept, pairs: make(map[declarationPair]*declarationRequirements), parameters: make(map[*Type]bool), versions: make(map[*Type]int)}
	compare := func(current *declarationRequirements, compare func(inner *Relater) Ternary) bool {
		proof.current, proof.results = current, &Relation{}
		inner := r.c.getRelater()
		defer r.c.putRelater(inner)
		inner.relation, inner.relationCount, inner.proof = r.relation, r.relationCount, proof
		return compare(inner) != TernaryFalse && !inner.overflow
	}
	for range maxDeclarationRounds {
		proof.changed = false
		if !compare(nil, func(inner *Relater) Ternary { return inner.isRelatedToSimple(source, target) }) {
			return false
		}
		// Comparing bodies can add pairs, so the length changes.
		next := 0
		for next < len(proof.order) {
			pair := proof.order[next]
			next++
			if !pair.failed && !compare(pair, func(inner *Relater) Ternary {
				return inner.structuredTypeRelatedTo(pair.source, pair.target, false /*reportErrors*/, IntersectionStateNone)
			}) {
				pair.failed = true
				proof.changed = true
			}
		}
		if !proof.changed {
			return true
		}
	}
	return false
}

// relateInProof relates two types if one of them is a type parameter of the proof, or both are versions of declared types.
// Otherwise, it returns false as its second result, and their parts have to be compared.
func (r *Relater) relateInProof(source *Type, target *Type) (Ternary, bool) {
	c, proof := r.c, r.proof
	if proof.steps++; proof.steps > maxConversionPlans {
		return TernaryFalse, true
	}
	if proof.parameters[source] || proof.parameters[target] {
		if target.flags&TypeFlagsAnyOrUnknown != 0 && target != c.dataType || source.flags&TypeFlagsNever != 0 {
			return TernaryTrue, true
		}
		return proof.require(source, target), true
	}
	if isUndecidedInProof(c, source) || isUndecidedInProof(c, target) {
		return TernaryFalse, true
	}
	if source.flags&TypeFlagsObject == 0 || target.flags&TypeFlagsObject == 0 {
		return TernaryFalse, false
	}
	sourceDeclaration, sourceParameters, sourceArguments := c.getDeclarationOfInstance(source)
	targetDeclaration, targetParameters, targetArguments := c.getDeclarationOfInstance(target)
	if len(sourceParameters) == 0 && len(targetParameters) == 0 || c.isArrayOrTupleType(source) || c.isArrayOrTupleType(target) {
		return TernaryFalse, false
	}
	var keptDeclaration *Type
	switch proof.kept {
	case proofSideSource:
		keptDeclaration, sourceParameters, sourceArguments = sourceDeclaration, nil, nil
	case proofSideTarget:
		keptDeclaration, targetParameters, targetArguments = targetDeclaration, nil, nil
	}
	if len(sourceParameters) == 0 {
		sourceDeclaration = source
	}
	if len(targetParameters) == 0 {
		targetDeclaration = target
	}
	key := declarationPair{sourceDeclaration, targetDeclaration}
	pair := proof.pairs[key]
	if pair == nil {
		if keptDeclaration != nil {
			if proof.versions[keptDeclaration]++; proof.versions[keptDeclaration] > maxKeptVersions {
				// The type grows, so there is always another pair.
				proof.steps = maxConversionPlans
				return TernaryFalse, true
			}
		}
		pair = &declarationRequirements{}
		pair.source, pair.sourceParameters = proof.renameParameters(c, sourceDeclaration, sourceParameters)
		var parameters []*Type
		pair.target, parameters = proof.renameParameters(c, targetDeclaration, targetParameters)
		pair.parameters = slices.Concat(pair.sourceParameters, parameters)
		proof.pairs[key] = pair
		proof.order = append(proof.order, pair)
		proof.changed = true
	}
	if pair.failed {
		return TernaryFalse, true
	}
	mapper := newTypeMapper(pair.parameters, slices.Concat(sourceArguments, targetArguments))
	// Comparing the type arguments can add requirements to the same pair.
	for _, required := range slices.Clone(pair.required) {
		if r.isRelatedToSimple(c.instantiateType(required.source, mapper), c.instantiateType(required.target, mapper)) == TernaryFalse {
			return TernaryFalse, true
		}
	}
	return TernaryTrue, true
}

// renameParameters returns a declared type with type parameters of its own, because it can be on both sides. They have no
// constraints, so nothing but the requirements is known about them.
func (proof *declarationProof) renameParameters(c *Checker, declaration *Type, parameters []*Type) (*Type, []*Type) {
	if len(parameters) == 0 {
		return declaration, nil
	}
	renamed := core.Map(parameters, func(parameter *Type) *Type {
		result := c.newTypeParameter(parameter.symbol)
		result.AsTypeParameter().constraint = c.noConstraintType
		proof.parameters[result] = true
		return result
	})
	return c.instantiateType(declaration, newTypeMapper(parameters, renamed)), renamed
}

// require adds a requirement for the type parameters of the bodies that are compared.
func (proof *declarationProof) require(source *Type, target *Type) Ternary {
	pair, required := proof.current, declarationPair{source, target}
	if slices.Contains(pair.required, required) {
		return TernaryTrue
	}
	if len(pair.required) == maxDeclarationRequirements {
		return TernaryFalse
	}
	pair.required = append(pair.required, required)
	proof.changed = true
	return TernaryTrue
}

// orderTargets returns the members of a union in the order in which a proof tries them. A type parameter is related to every type
// by adding a requirement, so the members that may need none, or one that holds more often, come first. For a source `{ i: S }`,
// `{ i: T }` comes before `{ i: "a" }`, because `S` has to convert to `"a"` for all versions there.
func (proof *declarationProof) orderTargets(c *Checker, source *Type, targets []*Type) []*Type {
	isParameter, mentions := proof.parameters[source], c.mentionsSome(source, proof.parameters)
	distance := func(t *Type) int {
		switch {
		case proof.parameters[t] != isParameter:
			return 2
		case c.mentionsSome(t, proof.parameters) != mentions:
			return 1
		}
		return 0
	}
	result := slices.Clone(targets)
	slices.SortStableFunc(result, func(a *Type, b *Type) int { return distance(a) - distance(b) })
	return result
}

// mentionsSome is mentionsAny for new type parameters, which are in no declaration. It doesn't fill anything in where the
// declarations show the answer, because the type arguments can be nested deeply.
func (c *Checker) mentionsSome(t *Type, parameters map[*Type]bool) bool {
	survey := (&conversionPlanner{c: c}).surveyTypes([]*Type{t})
	if core.Some(survey.open, func(parameter *Type) bool { return parameters[parameter] }) {
		return true
	}
	return (survey.isUnknown || len(survey.nominals) != 0) && c.mentionsAny(t, slices.Collect(maps.Keys(parameters)))
}

// isUndecidedInProof is true for types that can change their shape when a type argument is filled in. What holds for a type
// parameter doesn't have to hold for all versions then.
func isUndecidedInProof(c *Checker, t *Type) bool {
	return t.flags&(TypeFlagsInstantiable&^TypeFlagsTypeParameter) != 0 || c.isGenericMappedType(t)
}

// relateEndless relates two types that contain several versions of themselves, where TypeScript would stop.
func (r *Relater) relateEndless(source *Type, target *Type, reportErrors bool, intersectionState IntersectionState) Ternary {
	if !r.isEndless {
		if r.proveByDeclaration(source, target) {
			return TernaryTrue
		}
		if r.c.findDifference(source, target, r.relation) != 0 {
			// The declarations don't say so, so a variance doesn't either.
			r.c.reliabilityFlags |= RelationComparisonResultReportsUnmeasurable
			r.hasDeepDifference = true
			return TernaryFalse
		}
		r.isEndless = true
	}
	if r.endlessSteps++; r.endlessSteps > maxConversionPlans || max(len(r.sourceStack), len(r.targetStack)) >= maxConversionDepth {
		return r.failEndless()
	}
	return r.structuredTypeRelatedTo(source, target, reportErrors, intersectionState)
}

// failEndless takes two types to be unrelated because their comparison finds no end.
func (r *Relater) failEndless() Ternary {
	if r.search != nil {
		return TernaryTrue
	}
	r.c.reliabilityFlags |= RelationComparisonResultReportsEndless | RelationComparisonResultReportsUnmeasurable
	return TernaryFalse
}

// A differenceSearch compares two types down to a number of levels, and takes everything below to be related. So a failure shows
// that the types aren't related, however deep they are.
type differenceSearch struct {
	limit   int
	pairs   int
	results Relation             // Only failures, which hold on every level
	depths  map[CacheHashKey]int // The level on which a pair was compared last
	related map[CacheHashKey]int // The highest level on which no difference was found
}

type differenceKey struct {
	source, target *Type
	relation       *Relation
}

// enter reports whether a pair has to be compared on a level.
func (s *differenceSearch) enter(id CacheHashKey, depth int) bool {
	if depth >= s.limit || s.pairs >= maxDifferencePairs {
		return false
	}
	if related, ok := s.related[id]; ok && related <= depth {
		return false
	}
	s.pairs++
	s.depths[id] = depth
	return true
}

// leave records that no difference was found.
func (s *differenceSearch) leave(id CacheHashKey) {
	s.related[id] = s.depths[id]
}

// findDifference returns the number of levels after which two types are found to be unrelated, or 0 if this isn't found out.
func (c *Checker) findDifference(source *Type, target *Type, relation *Relation) int {
	key := differenceKey{source, target, relation}
	if limit, ok := c.differences[key]; ok {
		return limit
	}
	result := 0
	for limit := 5; limit <= maxDifferenceDepth && result == 0; limit *= 2 {
		r := c.getRelater()
		r.relation = relation
		if !r.isRelatedWithin(limit, source, target, false /*reportErrors*/, nil /*headMessage*/) {
			result = limit
		}
		isCut := r.search.pairs >= maxDifferencePairs
		c.putRelater(r)
		if isCut {
			break
		}
	}
	if c.differences == nil {
		c.differences = make(map[differenceKey]int)
	}
	c.differences[key] = result
	return result
}

// isRelatedWithin compares two types down to a number of levels.
func (r *Relater) isRelatedWithin(limit int, source *Type, target *Type, reportErrors bool, headMessage *diagnostics.Message) bool {
	c := r.c
	saveReliabilityFlags := c.reliabilityFlags
	defer func() { c.reliabilityFlags = saveReliabilityFlags }()
	c.reliabilityFlags = 0
	r.search = &differenceSearch{limit: limit, depths: make(map[CacheHashKey]int), related: make(map[CacheHashKey]int)}
	r.relationCount = math.MaxInt
	// The comparison can need the answer for other types, such as those of a condition, which can be undecided.
	return r.isRelatedToEx(source, target, RecursionFlagsBoth, reportErrors, headMessage, IntersectionStateNone) != TernaryFalse ||
		c.reliabilityFlags&RelationComparisonResultReportsEndless != 0
}

// explainEndless replaces the error for two types that grow by one that names a difference, or says that none was found.
func (r *Relater) explainEndless(source *Type, target *Type, headMessage *diagnostics.Message) {
	c := r.c
	limit := c.findDifference(source, target, r.relation)
	if limit == 0 {
		if r.relation == c.assignableRelation {
			r.errorChain = nil
			r.reportError(diagnostics.Converting_type_0_to_type_1_needs_ever_larger_types, c.TypeToString(source), c.TypeToString(target))
		}
		return
	}
	for first := 1; first < limit; first++ {
		// The difference that is closest to the top is the easiest one to understand.
		nearest := c.getRelater()
		nearest.relation = r.relation
		isRelated := nearest.isRelatedWithin(first, source, target, false /*reportErrors*/, nil /*headMessage*/)
		c.putRelater(nearest)
		if !isRelated {
			limit = first
			break
		}
	}
	other := c.getRelater()
	other.relation, other.errorNode = r.relation, r.errorNode
	if !other.isRelatedWithin(limit, source, target, true /*reportErrors*/, headMessage) && other.errorChain != nil {
		r.errorNode, r.errorChain, r.relatedInfo = other.errorNode, other.errorChain, other.relatedInfo
	}
	c.putRelater(other)
}

// checkMeasuredArguments is called when the variance of a generic type depends on itself. TypeScript ignores this use, which is
// right only if the type parameters are passed on as they are. Otherwise, the types have to be compared by their parts.
func (r *Relater) checkMeasuredArguments(symbol *ast.Symbol, parameters []*Type, sources []*Type, targets []*Type) {
	c := r.c
	if !c.static {
		return
	}
	isOwnMarker := func(t *Type) bool {
		return t.objectFlags&ObjectFlagsMarkerType != 0 && c.markerTypeSymbols[t.AsTypeParameter().markerTypeIndex] == symbol
	}
	for i, parameter := range parameters {
		if !(sources[i] == parameter && targets[i] == parameter || isOwnMarker(sources[i]) && isOwnMarker(targets[i])) {
			c.reliabilityFlags |= RelationComparisonResultReportsUnmeasurable
			return
		}
	}
}

// isEndlessComparison reports whether it is unknown if two types are assignable, because their comparison finds no end. Where the
// answer "no" allows something, such as skipping a member of a union, this has to be an error.
func (c *Checker) isEndlessComparison(source *Type, target *Type) bool {
	if !c.static {
		return false
	}
	saveReliabilityFlags := c.reliabilityFlags
	defer func() { c.reliabilityFlags = saveReliabilityFlags }()
	c.reliabilityFlags = 0
	return !c.isTypeAssignableTo(source, target) && c.reliabilityFlags&RelationComparisonResultReportsEndless != 0 &&
		c.findDifference(source, target, c.assignableRelation) == 0
}

// checkConstraint reports a type argument that doesn't satisfy its constraint, if there is a node.
func (c *Checker) checkConstraint(typeArgument *Type, constraint *Type, node *ast.Node) bool {
	if node != nil && c.isEndlessComparison(typeArgument, constraint) {
		c.error(node, diagnostics.Checking_whether_type_0_satisfies_the_constraint_1_needs_ever_larger_types, c.TypeToString(typeArgument), c.TypeToString(constraint))
		return false
	}
	return c.checkTypeAssignableTo(typeArgument, constraint, node, diagnostics.Type_0_does_not_satisfy_the_constraint_1)
}

// convertsToConditional reports whether a value that isn't of the same conditional type can convert to one. If the type is
// distributed over the members of a type parameter, it has no values for `never`, and no constraint excludes `never`.
func (c *Checker) convertsToConditional(t *ConditionalType) bool {
	return !c.static || !t.root.isDistributive
}

// haveSameCondition reports whether two conditional types always choose the same result.
func (c *Checker) haveSameCondition(source *ConditionalType, target *ConditionalType) bool {
	if source.root.isDistributive == target.root.isDistributive && c.isTypeIdenticalTo(source.checkType, target.checkType) {
		return true
	}
	// With type arguments, both can still have the same result. So a variance says nothing about them.
	c.reliabilityFlags |= RelationComparisonResultReportsUnmeasurable
	return false
}

// convertsToMapped reports whether a record can convert to a mapped type that depends on a type parameter. A mapped type over
// `keyof T` is `T` itself for a string, and an array for an array. Only records convert
// to one, and their keys have to be among those of the type.
func (r *Relater) convertsToMapped(source *Type, target *Type) bool {
	c := r.c
	if !c.static || !c.isGenericMappedType(target) || c.isGenericObjectType(source) {
		return true
	}
	if c.hasNoKeys(source) {
		return false
	}
	if variable := c.getHomomorphicTypeVariable(target); variable != nil && !c.isAlwaysRecord(variable) {
		return false
	}
	return r.isRelatedTo(c.getIndexTypeEx(source, IndexFlagsNoIndexSignatures), c.getConstraintTypeFromMappedType(target), RecursionFlagsBoth, false /*reportErrors*/) != TernaryFalse
}

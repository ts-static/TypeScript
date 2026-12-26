package checker

import (
	"slices"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
	"github.com/microsoft/TypeScript/tsc/internal/diagnostics"
)

// JavaScript can't see the type of a function. If only the types of functions tell two members of a union apart, the
// union is ambiguous, and these functions have a label (ADR 0007). It is the index of the function's type among the
// function types at its place in the union.
//
// The labels in a value therefore depend on the union that it is a value of, and not only on its own type. A plan has
// this union next to each type. For a part of a value, such as a property, it is the union of the types that this part
// has in all members that are ambiguous with each other.
//
// Whether two members are ambiguous doesn't depend on any labels, so this never depends on itself.

type unionLabels struct {
	// The function types that have an index, in their order. Empty if there are fewer than two.
	functions []*Type
	// For every other member that is ambiguous with another one, all members that are ambiguous with each other, directly
	// or through other members.
	groups map[*Type][]*Type
}

// getUnionLabels finds the members of a union whose functions have labels.
func (p *conversionPlanner) getUnionLabels(union *Type) *unionLabels {
	c := p.c
	if labels, ok := c.unionLabels[union]; ok {
		return labels
	}
	labels := &unionLabels{}
	if union.flags&TypeFlagsUnion != 0 {
		var functions, others []*Type
		for _, member := range union.Types() {
			if isPrimitiveConversionType(member) || p.isGeneric(member) {
				continue
			}
			switch {
			case p.kindOf(member) == valueKindFunction:
				if p.c.findIdentical(member, functions) == nil {
					functions = append(functions, member)
				}
			case p.holdsFunction(member) && !p.containsGeneric(member):
				others = append(others, member)
			}
		}
		if len(functions) > 1 {
			labels.functions = functions
		}
		labels.groups = p.getAmbiguousGroups(others)
	}
	if c.unionLabels == nil {
		c.unionLabels = make(map[*Type]*unionLabels)
	}
	c.unionLabels[union] = labels
	return labels
}

func (p *conversionPlanner) getAmbiguousGroups(members []*Type) map[*Type][]*Type {
	group := make([]int, len(members))
	for i := range members {
		group[i] = i
	}
	for i, a := range members {
		for j := i + 1; j < len(members); j++ {
			if group[i] == group[j] {
				continue
			}
			if _, ok := p.getMemberTest([]*Type{a}, []*Type{members[j]}, nil /*union*/, 0); !ok {
				from, to := group[j], group[i]
				for k := range group {
					if group[k] == from {
						group[k] = to
					}
				}
			}
		}
	}
	var groups map[*Type][]*Type
	for i, member := range members {
		var types []*Type
		for j, other := range members {
			if group[i] == group[j] {
				types = append(types, other)
			}
		}
		if len(types) > 1 {
			if groups == nil {
				groups = make(map[*Type][]*Type)
			}
			groups[member] = types
		}
	}
	return groups
}

// getLabelIn returns the label that a function of a type has in a union, or -1.
func (p *conversionPlanner) getLabelIn(t *Type, union *Type) int {
	functions := p.getUnionLabels(union).functions
	if len(functions) == 0 {
		return -1
	}
	if member := p.c.findIdentical(t, functions); member != nil {
		return slices.Index(functions, member)
	}
	return slices.IndexFunc(functions, func(function *Type) bool { return p.includes(function, t) })
}

// getGroupIn returns the members of a union that are ambiguous with a record or array type, including itself, or nil.
func (p *conversionPlanner) getGroupIn(t *Type, union *Type) []*Type {
	groups := p.getUnionLabels(union).groups
	if group := groups[t]; group != nil || len(groups) == 0 {
		return group
	}
	for _, member := range union.Types() {
		if groups[member] != nil && p.c.isTypeIdenticalTo(t, member) {
			return groups[member]
		}
	}
	for _, before := range p.c.getTypesBefore(t)[1:] {
		// A comparison narrowed the type, but the value still has the labels of the declared one.
		if group := p.getGroupIn(before, union); group != nil {
			return group
		}
	}
	return nil
}

// getLabelledUnion returns the smallest union that gives a value of a type the same labels as the given one. It is the
// type itself if the value has no other labels.
func (p *conversionPlanner) getLabelledUnion(t *Type, union *Type) *Type {
	switch {
	case union == nil || union == t || union.flags&TypeFlagsUnion == 0 || isPrimitiveConversionType(t):
		return t
	case t.flags&TypeFlagsUnion != 0:
		if core.Some(t.Types(), func(member *Type) bool { return p.getLabelledUnion(member, union) != member }) {
			return union
		}
		return t
	case p.isGeneric(t):
		return t
	case p.kindOf(t) == valueKindFunction:
		return core.IfElse(p.getLabelIn(t, union) >= 0, union, t)
	}
	if group := p.getGroupIn(t, union); group != nil {
		return p.c.getUnionType(group)
	}
	return t
}

// A partKey names a property of a record, all other properties of a dictionary, or an element of an array.
type partKey struct {
	name      string
	isRest    bool
	isElement bool
	index     int // Elements after the fixed ones of a tuple all have the same type
}

func propertyKey(name string) partKey {
	return partKey{name: name}
}

func elementKey(index int) partKey {
	return partKey{isElement: true, index: index}
}

// getPart returns the type of a part of a record or array, or nil if there is none.
func (p *conversionPlanner) getPart(t *Type, key partKey) *Type {
	c := p.c
	if key.isElement {
		if p.kindOf(t) != valueKindArray {
			return nil
		}
		return p.getElementTypeAt(t, key.index)
	}
	kind := p.kindOf(t)
	if kind == valueKindNominal {
		// A value of a nominal type is never converted, but its fields can be read.
		if prop := c.getPropertyOfType(t, key.name); key.isRest || prop == nil || prop.Flags()&ast.SymbolFlagsMethod != 0 {
			return nil
		}
	} else if kind != valueKindRecord {
		return nil
	}
	if key.isRest {
		infos := c.getIndexInfosOfType(t)
		if len(infos) == 0 {
			return nil
		}
		return c.getUnionType(core.Map(infos, func(info *IndexInfo) *Type { return info.valueType }))
	}
	if prop := c.getPropertyOfType(t, key.name); prop != nil {
		return c.removeMissingType(c.getTypeOfSymbol(prop), prop.Flags()&ast.SymbolFlagsOptional != 0)
	}
	if info := c.getApplicableIndexInfoForName(t, key.name); info != nil {
		return info.valueType
	}
	return nil
}

// getPartKeys returns all parts of a record or array that can hold data.
func (p *conversionPlanner) getPartKeys(t *Type) []partKey {
	c := p.c
	var keys []partKey
	switch p.kindOf(t) {
	case valueKindArray:
		length := 0
		if isTupleType(t) {
			length = t.TargetTupleType().fixedLength
		}
		for i := range length {
			keys = append(keys, elementKey(i))
		}
		if !isTupleType(t) || t.TargetTupleType().combinedFlags&ElementFlagsVariable != 0 {
			keys = append(keys, elementKey(length))
		}
	case valueKindRecord:
		for _, prop := range c.getPropertiesOfType(t) {
			if !p.isLibraryMethod(prop) {
				keys = append(keys, propertyKey(prop.Name()))
			}
		}
		if len(c.getIndexInfosOfType(t)) != 0 {
			keys = append(keys, partKey{isRest: true})
		}
	}
	return keys
}

// isLibraryMethod reports whether a property is a method of the library, which has to be called on its object. It never
// has a label.
func (p *conversionPlanner) isLibraryMethod(symbol *ast.Symbol) bool {
	return core.Some(symbol.Declarations(), ast.IsMethodSignatureDeclaration) && p.c.isDeclaredInLibrary(symbol)
}

// hasLibraryMethod reports whether a record type of the library has a method, as `Iterable` does.
func (p *conversionPlanner) hasLibraryMethod(t *Type) bool {
	return p.kindOf(t) == valueKindRecord && core.Some(p.c.getPropertiesOfType(t), p.isLibraryMethod)
}

// getPartUnion returns the union that decides about the labels in a part of a value, where t is the type of the value
// and union the one that decides about its own labels.
func (p *conversionPlanner) getPartUnion(t *Type, union *Type, key partKey) *Type {
	group := p.getGroupIn(t, union)
	if group == nil {
		return p.getPart(t, key)
	}
	// If parts have no fixed names or positions, all of them are taken together.
	isOpenEnded := core.Some(group, func(member *Type) bool {
		if p.kindOf(member) == valueKindArray {
			return !isTupleType(member) || member.TargetTupleType().combinedFlags&ElementFlagsVariable != 0
		}
		return len(p.c.getIndexInfosOfType(member)) != 0
	})
	var types []*Type
	for _, member := range group {
		keys := []partKey{key}
		if isOpenEnded {
			keys = p.getPartKeys(member)
		}
		for _, key := range keys {
			if part := p.getPart(member, key); part != nil {
				types = append(types, part)
			}
		}
	}
	return p.c.getUnionType(types)
}

// getSharedPartUnion is getPartUnion for two members of a union. It returns nil if they aren't ambiguous with each other,
// because their labels are then not comparable.
func (p *conversionPlanner) getSharedPartUnion(a *Type, b *Type, union *Type, key partKey) *Type {
	if union == nil {
		return nil
	}
	if group := p.getGroupIn(a, union); group == nil || !core.Some(group, func(t *Type) bool { return t == b || p.c.isTypeIdenticalTo(t, b) }) {
		return nil
	}
	return p.getPartUnion(a, union, key)
}

func (p *conversionPlanner) someDataPart(t *Type, f func(part *Type) bool) bool {
	switch {
	case t.flags&TypeFlagsUnion != 0:
		return core.Some(t.Types(), f)
	case t.flags&(TypeFlagsObject|TypeFlagsIntersection) == 0 || p.isGeneric(t):
		return false
	}
	return core.Some(p.getPartKeys(t), func(key partKey) bool {
		part := p.getPart(t, key)
		return part != nil && f(part)
	})
}

func (p *conversionPlanner) someSignaturePart(signature *Signature, f func(part *Type) bool) bool {
	return core.Some(signature.parameters, func(parameter *ast.Symbol) bool { return f(p.c.getTypeOfSymbol(parameter)) }) ||
		f(p.c.getReturnTypeOfSignature(signature))
}

// searchParts reports whether f is true for a type or a part of it. With functions, it also looks at the parameters and
// results of functions. A type with too many parts gives the value of limit.
//
// The other searches ask questions that depend on more than one part at a time: findChangedLabels compares each union with the one
// that the type arguments give, surveyTypes looks at declarations, and dataSearch at constraints. containsAny looks at more parts.
func (p *conversionPlanner) searchParts(t *Type, functions bool, limit bool, f func(t *Type) bool) bool {
	return p.searchNestedParts(t, functions, limit, 0 /*maxNested*/, f)
}

// searchNestedParts is searchParts that also gives the value of limit for parts of a type that contains ever larger versions of
// itself, after this many levels.
func (p *conversionPlanner) searchNestedParts(t *Type, functions bool, limit bool, maxNested int, f func(t *Type) bool) bool {
	var stack []*Type
	visited := make(map[*Type]bool)
	var visit func(t *Type) bool
	visit = func(t *Type) bool {
		if isPrimitiveConversionType(t) || visited[t] {
			return false
		}
		if len(visited) > maxConversionPlans || maxNested != 0 && p.c.isDeeplyNestedType(t, stack, maxNested) {
			return limit
		}
		visited[t] = true
		if maxNested != 0 {
			stack = append(stack, t)
			defer func() { stack = stack[:len(stack)-1] }()
		}
		if f(t) {
			return true
		}
		if functions && t.flags&TypeFlagsUnion == 0 && !p.isGeneric(t) && p.kindOf(t) == valueKindFunction {
			return core.Some(p.c.getSignaturesOfType(t, SignatureKindCall), func(signature *Signature) bool { return p.someSignaturePart(signature, visit) })
		}
		return p.someDataPart(t, visit)
	}
	return visit(t)
}

// holdsFunction reports whether a value of a type can be or contain a function.
func (p *conversionPlanner) holdsFunction(t *Type) bool {
	result, ok := p.c.holdsFunction[t]
	if !ok {
		var isKnown bool
		if result, isKnown = p.holdsFunctionWhileGrowing(t); !isKnown {
			result = p.searchParts(t, false /*functions*/, true /*limit*/, func(t *Type) bool {
				return t.flags&TypeFlagsUnion == 0 && (p.isGeneric(t) || p.kindOf(t) == valueKindFunction)
			})
		}
		if p.c.holdsFunction == nil {
			p.c.holdsFunction = make(map[*Type]bool)
		}
		p.c.holdsFunction[t] = result
	}
	return result
}

// mayMentionLabels reports whether a type mentions a union that could be ambiguous, also in the parameters and results of
// functions.
func (p *conversionPlanner) mayMentionLabels(t *Type) bool {
	result, ok := p.c.mayMentionLabels[t]
	if !ok {
		var isKnown bool
		if result, isKnown = p.mentionsLabelsWhileGrowing(t); !isKnown {
			result = p.searchParts(t, true /*functions*/, true /*limit*/, func(t *Type) bool {
				return t.flags&TypeFlagsUnion != 0 && core.CountWhere(t.Types(), p.holdsFunction) > 1
			})
		}
		if p.c.mayMentionLabels == nil {
			p.c.mayMentionLabels = make(map[*Type]bool)
		}
		p.c.mayMentionLabels[t] = result
	}
	return result
}

// containsGeneric reports whether data in a value of this type depends on a type parameter.
func (p *conversionPlanner) containsGeneric(t *Type) bool {
	return p.searchParts(t, false /*functions*/, true /*limit*/, func(t *Type) bool { return t.flags&TypeFlagsUnion == 0 && p.isGeneric(t) })
}

// haveSameLabels reports whether a value of a type has the labels for one union if it has those for another one.
func (p *conversionPlanner) haveSameLabels(t *Type, from *Type, to *Type) bool {
	type use struct{ t, from, to *Type }
	visited := make(map[use]bool)
	var visit func(t *Type, from *Type, to *Type) bool
	visit = func(t *Type, from *Type, to *Type) bool {
		from, to = p.getLabelledUnion(t, from), p.getLabelledUnion(t, to)
		if from == to || visited[use{t, from, to}] {
			return true
		}
		visited[use{t, from, to}] = true
		switch {
		case t.flags&TypeFlagsUnion != 0:
			return core.Every(t.Types(), func(member *Type) bool { return visit(member, from, to) })
		case p.kindOf(t) == valueKindFunction:
			label := p.getLabelIn(t, to)
			return label < 0 || label == p.getLabelIn(t, from)
		}
		return core.Every(p.getPartKeys(t), func(key partKey) bool {
			part := p.getPart(t, key)
			return part == nil || visit(part, p.getPartUnion(t, from, key), p.getPartUnion(t, to, key))
		})
	}
	return visit(t, from, to)
}

// A labelChange is a difference between a generic signature and the same signature with type arguments that the body of the
// function doesn't provide for.
type labelChange struct {
	// The type with and without the type arguments.
	instantiated *Type
	declared     *Type
	// Compiling the function for the type arguments doesn't help.
	isError bool
	// The parts of the type grow without end, so the labels may or may not change.
	endless bool
}

func (change *labelChange) problem(c *Checker) *versionProblem {
	if change.endless {
		return &versionProblem{
			message: diagnostics.This_generic_function_cannot_be_used_with_these_type_arguments_because_type_0_contains_ever_larger_types,
			args:    []any{c.TypeToString(change.instantiated)},
		}
	}
	return &versionProblem{
		message: diagnostics.With_these_type_arguments_type_0_becomes_1_which_this_generic_function_cannot_produce,
		args:    []any{c.TypeToString(change.declared), c.TypeToString(change.instantiated)},
	}
}

// If a type occurs this often inside of itself, each time with new type arguments, it is taken to grow without end.
const maxNestedInstantiations = 5

// findChangedLabels looks for a union in a generic signature whose labels change when type arguments are filled in. The
// body of the function was compiled for the declared union, and can't add labels to the values of a type parameter. It
// also finds an `Omit` that isn't right for the type arguments. It returns nil if nothing changes.
//
// In `type P<T> = { v: T; n?: P<[T, T]> }`, the parts never end. Then only the declarations can show that nothing changes.
//
// It isn't searchParts, because the parts of ambiguous members are looked at together, and because it has to know whether it
// stopped early.
func (p *conversionPlanner) findChangedLabels(signature *Signature) *labelChange {
	generic := signature.target
	if generic == nil || signature.mapper == nil || len(generic.TypeParameters()) == 0 {
		return nil
	}
	c := p.c
	fill := func(t *Type) *Type { return c.getReducedType(c.instantiateType(t, signature.mapper)) }
	// The labels of a member that isn't a type parameter itself.
	keepsLabels := func(member *Type, union *Type, actual *Type) bool {
		if p.kindOf(member) == valueKindFunction {
			return p.getLabelIn(member, union) == p.getLabelIn(fill(member), actual)
		}
		return slices.Equal(core.Map(p.getGroupIn(member, union), fill), p.getGroupIn(fill(member), actual))
	}
	var change *labelChange
	endless := false
	visited := make(map[*Type]bool)
	var stack []*Type
	var visit func(t *Type) bool
	visit = func(t *Type) bool {
		t = c.getReducedType(t)
		if isPrimitiveConversionType(t) || visited[t] || !c.couldContainTypeVariables(t) {
			return false
		}
		if len(visited) > maxConversionPlans || c.isDeeplyNestedType(t, stack, maxNestedInstantiations) {
			endless = true
			return true
		}
		visited[t] = true
		stack = append(stack, t)
		defer func() { stack = stack[:len(stack)-1] }()
		if p.changesWithOmit(t, fill) {
			change = &labelChange{instantiated: fill(t), declared: t, isError: true}
			return true
		}
		if t.flags&TypeFlagsUnion != 0 {
			actual := fill(t)
			for _, member := range t.Types() {
				if isPrimitiveConversionType(member) {
					continue
				}
				if p.isGeneric(member) && !p.haveSameLabels(fill(member), fill(member), actual) || !p.isGeneric(member) && !keepsLabels(member, t, actual) {
					change = &labelChange{instantiated: actual, declared: t}
					return true
				}
				if p.getGroupIn(member, t) != nil && core.Some(p.getPartKeys(member), func(key partKey) bool { return visit(p.getPartUnion(member, t, key)) }) {
					return true
				}
			}
		} else if !p.isGeneric(t) && p.kindOf(t) == valueKindFunction {
			return core.Some(c.getSignaturesOfType(t, SignatureKindCall), func(signature *Signature) bool { return p.someSignaturePart(signature, visit) })
		}
		return p.someDataPart(t, visit)
	}
	p.someSignaturePart(generic, func(t *Type) bool {
		if !visit(t) {
			return false
		}
		if endless {
			declared := p.surveyTypes([]*Type{t})
			if !declared.isUnknown && (!declared.hasChoice || !declared.hasFunction && !p.surveyTypes(core.Map(generic.TypeParameters(), fill)).mayHaveFunction()) {
				endless = false
				return false
			}
			change = &labelChange{instantiated: fill(t), declared: t, isError: declared.isUnknown, endless: true}
		}
		return true
	})
	return change
}

// A typeSurvey says what occurs in some types, their parts, and all type arguments in them.
type typeSurvey struct {
	hasFunction bool
	// A union has several members that aren't primitive. Without one, no function has a label, whatever the type arguments are.
	hasChoice bool
	// A type is computed from others, so its declaration doesn't show its parts.
	isUnknown bool
	// The search has stopped, because such a type is in a declaration, or because there are too many types.
	isUnfinished bool
	// The nominal types that occur. Their parts are ignored.
	nominals []*Type
	// A type of the library has methods that need their object. They are ignored, too, because they never have a label.
	hasLibraryMethod bool
	// The type parameters that don't belong to the declarations, and types that are computed from them. The code around the types
	// knows them only by their constraints.
	open []*Type
}

func (s *typeSurvey) mayHaveFunction() bool {
	return s.hasFunction || s.isUnknown
}

// surveyTypes looks at the declaration of each generic type, and at the type arguments that are written for it, instead of
// filling them in. A program has only finitely many of these, so this ends for types that grow without end. Type parameters
// are ignored, because they have no labels until they are filled in.
//
// It isn't searchParts, because its answer holds for all type arguments. It can't replace that either: it doesn't know which types
// are filled in where, so it would find labels that a type doesn't have.
func (p *conversionPlanner) surveyTypes(types []*Type) *typeSurvey {
	return p.surveyDeclarations(types, nil /*visitInstance*/)
}

// surveyDeclarations is surveyTypes that also calls visitInstance for each use of a declared type, with its type arguments.
func (p *conversionPlanner) surveyDeclarations(types []*Type, visitInstance func(declared *Type, arguments []*Type)) *typeSurvey {
	c := p.c
	survey := &typeSurvey{}
	// A type parameter of the code around a declaration is also one of its parameters, so the same type is looked at both inside and
	// outside of the declaration.
	type place struct{ t, declaration *Type }
	visited := make(map[place]bool)
	var stack, parameters []*Type
	var declaration *Type // The declared type that is searched, or nil outside of declarations
	var visit func(t *Type) bool
	visitAll := func(types []*Type) bool { return core.Some(types, visit) }
	// Returns true to stop.
	visit = func(t *Type) bool {
		if isPrimitiveConversionType(t) || visited[place{t, declaration}] {
			return false
		}
		isComputed := isUndecidedInProof(c, t)
		if isComputed && declaration != nil || len(visited) > maxConversionPlans || c.isDeeplyNestedType(t, stack, maxNestedInstantiations) {
			survey.isUnknown, survey.isUnfinished = true, true
			return true
		}
		visited[place{t, declaration}] = true
		if isComputed || t.flags&TypeFlagsTypeParameter != 0 {
			survey.isUnknown = survey.isUnknown || isComputed
			if !slices.Contains(parameters, t) {
				survey.open = append(survey.open, t)
			}
			return false
		}
		stack = append(stack, t)
		defer func() { stack = stack[:len(stack)-1] }()
		switch {
		case t.flags&TypeFlagsUnion != 0:
			if core.CountWhere(t.Types(), func(member *Type) bool { return !isPrimitiveConversionType(member) }) > 1 {
				survey.hasChoice = true
			}
			return visitAll(t.Types())
		case t.flags&TypeFlagsIntersection != 0:
			return visitAll(t.Types())
		case p.kindOf(t) == valueKindNominal:
			// Its values aren't converted, and findChangedLabels doesn't look into it either.
			survey.nominals = append(survey.nominals, t)
			return false
		case p.kindOf(t) == valueKindFunction:
			survey.hasFunction = true
		}
		if declared, declaredParameters, arguments := c.getDeclarationOfInstance(t); declared != nil {
			if visitInstance != nil {
				visitInstance(declared, arguments)
			}
			if visitAll(arguments) {
				return true
			}
			outer, outerParameters := declaration, parameters
			defer func() { declaration, parameters = outer, outerParameters }()
			declaration, parameters = declared, declaredParameters
			return visit(declared)
		}
		if p.kindOf(t) == valueKindFunction {
			return core.Some(c.getSignaturesOfType(t, SignatureKindCall), func(signature *Signature) bool { return p.someSignaturePart(signature, visit) })
		}
		survey.hasLibraryMethod = survey.hasLibraryMethod || p.hasLibraryMethod(t)
		return p.someDataPart(t, visit)
	}
	visitAll(types)
	return survey
}

// getDeclarationOfInstance returns the declared type of which an object type is an instance, with its type parameters and the
// type arguments that replace them. The declaration is nil for other types, whose parts are known only by looking at them. These
// include:
//   - Arrays, tuples and mapped types, whose parts show their type arguments
//   - A declared type itself, whose type arguments would be its own type parameters
//   - `typeof f<T>`, because its symbol is that of `f`, which knows nothing about the `T` around the type
func (c *Checker) getDeclarationOfInstance(t *Type) (declaration *Type, parameters []*Type, arguments []*Type) {
	const anonymousInstance = ObjectFlagsAnonymous | ObjectFlagsInstantiated
	switch {
	case c.isArrayOrTupleType(t):
		return nil, nil, nil
	case t.objectFlags&ObjectFlagsReference != 0 && t.Target() != t && t.Target().objectFlags&ObjectFlagsClassOrInterface != 0:
		parameters = t.TargetInterfaceType().TypeParameters()
		// The last type argument can be the one for `this`.
		if arguments = c.getTypeArguments(t); len(arguments) >= len(parameters) {
			arguments = arguments[:len(parameters)]
		}
	case t.objectFlags&anonymousInstance == anonymousInstance && t.objectFlags&ObjectFlagsInstantiationExpressionType == 0 && t.Target() != nil:
		// See getObjectTypeInstantiation. An alias doesn't have the type parameters of a function around it.
		parameters = c.typeNodeLinks.Get(t.symbol.Declarations()[0]).getOuterTypeParameters()
		arguments = core.Map(parameters, func(parameter *Type) *Type { return c.instantiateType(parameter, t.Mapper()) })
	}
	if len(parameters) == 0 || len(arguments) != len(parameters) {
		return nil, nil, nil
	}
	return t.Target(), parameters, arguments
}

// A valueReader describes which parts of a value are read, and which labels they need there. Without union and part, the
// value is read, but needs no other labels.
type valueReader struct {
	// The whole value is used at a type, which is this one or a member of it.
	union *Type
	// With union: the value is first converted to this type. Nil if that changes nothing. With failed: it would have to be, but the
	// pattern reads it in another way, too.
	target *Type
	// Returns the reader for a part of the value, or nil if the part isn't read. The value has the type member, and the
	// part the type partType.
	part func(member *Type, key partKey, partType *Type) *valueReader
	// The labels can't be found.
	failed bool
	// With failed: the value is also needed for its methods or a missing property, so this is a problem without any labels, too.
	needsMethod bool
	// With union: this is a property access, which binds a method itself. Only a missing label is added.
	isAccess bool
	// With part: the only properties that are read, or nil if they aren't known.
	names []string
	// With part: reports whether a property that is read can be missing, and inherited instead, in a value of a type, see
	// inherited.go. Nil if it never is.
	inherits func(member *Type) bool
	// With part: the number of elements that a pattern for an array reads one by one.
	positions int
	// With part: the texts that a pattern for an array splits, or nil if there are none.
	texts *Type
	// With failed: the same text is read both whole and in parts.
	needsText bool
}

func (r *valueReader) keepsLabels() bool {
	return r.union == nil && r.part == nil && !r.failed
}

// getReadPlan plans how to change a value of a type so that the parts that are read from it have the right labels. The
// parts that aren't read may be missing afterwards.
func (c *Checker) getReadPlan(t *Type, union *Type, reader *valueReader) *conversionPlan {
	p := &conversionPlanner{c: c}
	plan := p.buildRead(p.normalize(t), union, reader)
	p.finish()
	if !isNeeded(plan) {
		return nil
	}
	return plan
}

func (p *conversionPlanner) buildRead(t *Type, union *Type, reader *valueReader) *conversionPlan {
	hasLabels := !p.onlyMethods && !everyType(t, isPrimitiveConversionType) && p.holdsFunction(t)
	if reader.keepsLabels() || !hasLabels && reader.part == nil && reader.target == nil && !reader.needsMethod && !reader.needsText {
		return nil
	}
	if reader.target != nil && !reader.failed {
		// The value is open if it was reached through a constraint.
		return p.buildIn(t, reader.target, union, reader.union, p.onlyMethods)
	}
	if reader.union != nil {
		target := t
		if p.c.isTypeAssignableTo(t, reader.union) && !everyType(t, func(member *Type) bool {
			return someType(reader.union, func(other *Type) bool { return member == other || p.c.isTypeIdenticalTo(member, other) })
		}) {
			// The type of the variable leaves out a member that converts to another one.
			target = reader.union
		}
		return p.buildIn(t, target, union, reader.union, false /*open*/)
	}
	plan := &conversionPlan{label: -1, isRead: true}
	plan.source, plan.target = t, t
	plan.sourceUnion = p.getLabelledUnion(t, union)
	plan.targetUnion = plan.sourceUnion
	p.plans = append(p.plans, plan)
	switch {
	case reader.needsText:
		plan.fail(diagnostics.A_text_that_is_read_both_whole_and_in_parts_by_one_pattern_is_not_supported_yet_Destructure_the_text_in_a_declaration_of_its_own)
		return plan
	case reader.needsMethod:
		plan.fail(diagnostics.Destructuring_a_method_or_a_property_that_can_be_missing_from_a_value_of_type_0_is_not_supported_yet_in_this_pattern_Read_it_with_or_instead)
		return plan
	case reader.target != nil:
		plan.fail(diagnostics.Destructuring_a_computed_key_of_a_value_of_type_0_is_not_supported_yet_in_this_pattern_Read_it_with_instead)
		return plan
	case reader.failed:
		plan.fail(diagnostics.Converting_type_0_to_type_1_is_not_supported_yet)
		return plan
	case reader.texts != nil && someType(t, p.c.isText):
		p.fillReadOfTexts(plan, reader)
		return plan
	case t.flags&TypeFlagsUnion != 0:
		plan.kind = conversionPlanKindUnion
		for _, member := range t.Types() {
			plan.members = append(plan.members, member)
			plan.elements = append(plan.elements, p.buildRead(member, plan.sourceUnion, reader))
		}
		return plan
	case p.isGeneric(t):
		return p.buildMethodRead(t, reader)
	case p.kindOf(t) == valueKindFunction:
		return nil
	case p.kindOf(t) == valueKindOther || p.kindOf(t) == valueKindNominal:
		p.fillReadOfNominal(plan, reader)
		return plan
	}
	read := func(key partKey) (part *conversionPlan, isRead bool) {
		partType := p.getPart(t, key)
		if partType == nil {
			return nil, false
		}
		partReader := reader.part(t, key, partType)
		if partReader == nil {
			return nil, false
		}
		return p.buildRead(p.normalize(partType), p.getPartUnion(t, plan.sourceUnion, key), partReader), true
	}
	if p.kindOf(t) == valueKindArray {
		if methods := p.getMethodReads(t, reader); len(methods) != 0 {
			p.fillReadOfNominal(plan, reader)
			return plan
		}
		plan.kind = conversionPlanKindArray
		length := reader.positions
		if isTupleType(t) {
			tuple := t.TargetTupleType()
			length = max(length, tuple.fixedLength)
			if tuple.combinedFlags&ElementFlagsVariable == 0 {
				length = tuple.fixedLength
			}
			if tuple.combinedFlags&ElementFlagsVariadic != 0 || length < len(tuple.elementInfos)-1 {
				// The elements after a rest element have no fixed position.
				plan.problem = diagnostics.Converting_type_0_to_type_1_is_not_supported_yet
			}
		}
		for i := range length {
			element, _ := read(elementKey(i))
			plan.elements = append(plan.elements, element)
		}
		plan.rest, _ = read(elementKey(length))
		return plan
	}
	plan.kind = conversionPlanKindRecord
	// The type of an open value doesn't mention all of its properties.
	plan.keepsOthers = p.onlyMethods && reader.names == nil
	plan.noPrototype = reader.inherits != nil && reader.inherits(t)
	plan.drops = plan.noPrototype
	if reader.names != nil {
		for _, name := range reader.names {
			if p.c.getPropertyOfType(t, name) != nil || slices.ContainsFunc(plan.properties, func(property conversionPlanProperty) bool { return property.name == name }) {
				continue
			}
			if part, isRead := read(propertyKey(name)); isRead {
				plan.properties = append(plan.properties, conversionPlanProperty{name: name, optional: true, plan: part})
			}
		}
	} else if rest, isRead := read(partKey{isRest: true}); isRead {
		// This copies all properties.
		plan.kind = conversionPlanKindDictionary
		plan.rest = rest
	}
	for _, prop := range p.c.getPropertiesOfType(t) {
		if p.isLibraryMethod(prop) {
			continue
		}
		if part, isRead := read(propertyKey(prop.Name())); isRead || plan.kind == conversionPlanKindDictionary {
			plan.properties = append(plan.properties, conversionPlanProperty{name: prop.Name(), optional: prop.Flags()&ast.SymbolFlagsOptional != 0, plan: part})
		}
	}
	return plan
}

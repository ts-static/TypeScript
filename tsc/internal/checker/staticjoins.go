package checker

import (
	"slices"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
	"github.com/microsoft/TypeScript/tsc/internal/diagnostics"
)

// An array literal that is a tuple joins its parts without converting them, so `[...x, ...y]` with `x: X` and `y: Y` has the type
// `[...X, ...Y]`. But a part can be at a place whose type is a union with the types of other parts, and then its functions need the
// labels of that union (labels.go). If the type arguments decide about the places, the function gets a version for them.

// joinFunctionTypes returns one function type for an intersection of function types, or the type itself if it isn't one. The call of a
// method of a union of arrays expects such an intersection: `((v: A) => X) & ((v: B) => X)` in `(b ? as : bs).map(f)`. With
// `(v: A | B) => X`, the value itself decides how it is converted. This isn't possible for functions with labels, because the
// elements of `as` don't have those of `A | B`.
func (c *Checker) joinFunctionTypes(t *Type) *Type {
	if t.flags&TypeFlagsIntersection == 0 {
		return t
	}
	joined, ok := c.joinedFunctions[t]
	if !ok {
		joined = core.OrElse(c.joinSignatures(t.Types()), t)
		if c.joinedFunctions == nil {
			c.joinedFunctions = make(map[*Type]*Type)
		}
		c.joinedFunctions[t] = joined
	}
	return joined
}

func (c *Checker) joinSignatures(types []*Type) *Type {
	p := &conversionPlanner{c: c}
	var first *Signature
	var parameters [][]*Type
	for _, t := range types {
		signature := p.getSingleSignature(t)
		if signature == nil || len(signature.TypeParameters()) != 0 || c.hasEffectiveRestParameter(signature) {
			return nil
		}
		if first == nil {
			first = signature
			parameters = make([][]*Type, len(signature.parameters))
		} else if len(signature.parameters) != len(first.parameters) || signature.minArgumentCount != first.minArgumentCount ||
			!c.isTypeIdenticalTo(c.getReturnTypeOfSignature(signature), c.getReturnTypeOfSignature(first)) {
			return nil
		}
		for i, parameter := range signature.parameters {
			parameters[i] = append(parameters[i], c.getTypeOfSymbol(parameter))
		}
	}
	symbols := make([]*ast.Symbol, len(parameters))
	for i, types := range parameters {
		union := c.getUnionTypeEx(types, c.getJoinReduction(), nil, nil)
		if p.mayMentionLabels(union) {
			return nil
		}
		symbols[i] = c.newParameter(first.parameters[i].Name(), union)
	}
	signature := c.newSignature(SignatureFlagsNone, nil, nil, nil, symbols, c.getReturnTypeOfSignature(first), nil, int(first.minArgumentCount))
	return c.newAnonymousType(nil, nil, []*Signature{signature}, nil, nil)
}

// mayHoldFunction is holdsFunction for a type of which only the constraint is known.
func (p *conversionPlanner) mayHoldFunction(t *Type) bool {
	return someType(t, func(t *Type) bool {
		constraint := p.constraintOf(t)
		return constraint.flags&TypeFlagsAnyOrUnknown != 0 || p.holdsFunction(constraint)
	})
}

func (c *Checker) getOpenJoinProblem(source *Type, target *Type) *versionProblem {
	return &versionProblem{
		message: diagnostics.Converting_type_0_to_type_1_depends_on_a_type_parameter_which_is_not_supported_yet,
		args:    []any{c.TypeToString(source), c.TypeToString(target)}, isOpen: true,
	}
}

// visitJoinedTuple gives the functions in the parts of an array literal the labels that they need at their places.
func (w *conversionWalker) visitJoinedTuple(node *ast.Node) {
	c := w.c
	elements := node.Elements()
	if ast.IsAssignmentTarget(node) || !someType(w.typeOf(node), isTupleType) || !core.Some(elements, ast.IsSpreadElement) {
		return
	}
	p := &conversionPlanner{c: c}
	types := []*Type{w.typeOf(node)}
	holdsFunction := make([]bool, len(elements))
	for i, element := range elements {
		if ast.IsOmittedExpression(element) {
			continue
		}
		t := w.typeOf(getSpreadValue(element))
		types = append(types, t)
		holdsFunction[i] = core.Some(c.getArgumentGroup(element, t).types, p.mayHoldFunction)
	}
	for i, element := range elements {
		// Its place has only its own type, unless it can move or something else can move there.
		if !holdsFunction[i] || !core.Some(elements[:i], ast.IsSpreadElement) && !core.Some(holdsFunction[i+1:], core.Identity) {
			continue
		}
		w.readJoined(getSpreadValue(element), types, func(w *conversionWalker, t *Type, union *Type) (*valueReader, *Type, *versionProblem) {
			return w.getJoinReader(node, i)
		})
	}
}

// readJoined is readExpression for a value that is joined with others. The types are all those that the result depends on. The
// callback returns how the value is read, and the type for error messages. It is called again for each version.
func (w *conversionWalker) readJoined(node *ast.Node, types []*Type, find func(w *conversionWalker, t *Type, union *Type) (*valueReader, *Type, *versionProblem)) {
	c := w.c
	getTypes := w.prepareRead(node)
	getResult := func(w *conversionWalker) versionResult {
		t, union := getTypes(w)
		if c.isErrorType(t) {
			// The checker has reported this.
			return versionResult{}
		}
		reader, target, problem := find(w, t, union)
		if problem != nil {
			problem.isOpen = problem.isOpen || core.Some(types, func(t *Type) bool { return c.couldContainTypeVariables(w.env.fill(c, t)) })
			return versionResult{problem: problem}
		}
		return (&conversionPlanner{c: c}).getResult(c.getReadPlan(t, union, reader), t, target)
	}
	w.addResult(node, types, false /*open*/, getResult(w), func(env *versionEnv) versionResult {
		return getResult(&conversionWalker{c: c, env: env})
	})
}

// The largest number of combinations of tuples that is looked at if several parts are unions of them.
const maxJoinedTuples = 100

// getJoinReader returns the labels that a part of an array literal needs.
func (w *conversionWalker) getJoinReader(node *ast.Node, index int) (*valueReader, *Type, *versionProblem) {
	c := w.c
	p := &conversionPlanner{c: c}
	elements := node.Elements()
	literalType := w.typeOf(node)
	// Each spread of a union is one of its members.
	combinations := [][]*Type{nil}
	for _, element := range elements {
		members := []*Type{c.undefinedType}
		if !ast.IsOmittedExpression(element) {
			t := w.typeOf(getSpreadValue(element))
			members[0] = t
			if ast.IsSpreadElement(element) {
				if w.isGeneric(t) {
					return nil, nil, c.getOpenJoinProblem(t, literalType)
				}
				members = t.Distributed()
			}
		}
		var next [][]*Type
		for _, combination := range combinations {
			for _, member := range members {
				next = append(next, append(slices.Clip(combination), member))
			}
		}
		if combinations = next; len(combinations) > maxJoinedTuples {
			return &valueReader{failed: true}, literalType, nil
		}
	}
	readonly := everyType(literalType, func(t *Type) bool { return isTupleType(t) && t.TargetTupleType().readonly })
	type elementOfMember struct {
		member *Type
		index  int
	}
	// The unions that decide about the labels of an element at each of its places
	unions := make(map[elementOfMember][]*Type)
	for _, combination := range combinations {
		placed := c.placeElements(core.MapIndex(elements, func(element *ast.Node, i int) *movedGroup { return c.getArgumentGroup(element, combination[i]) }))
		joined := literalType
		if literalType.flags&TypeFlagsUnion != 0 {
			joined = c.getArgumentTuple(elements, combination, readonly)
		}
		// All parts from here on have the same key.
		fixedLength := 0
		if isTupleType(joined) {
			fixedLength = joined.TargetTupleType().fixedLength
		}
		for i, element := range placed.groups[index] {
			key := elementOfMember{combination[index], i}
			for place := element.first; place <= min(element.last, max(element.first, fixedLength)); place++ {
				if union := p.getPartUnion(joined, literalType, elementKey(min(place, fixedLength))); union != nil {
					unions[key] = append(unions[key], union)
				}
			}
		}
	}
	choose := func(t *Type, unions []*Type) *valueReader {
		if len(unions) == 0 {
			return &valueReader{}
		}
		return core.OrElse(p.chooseLabels(t, unions), &valueReader{failed: true})
	}
	if !ast.IsSpreadElement(elements[index]) {
		t := w.typeOf(elements[index])
		return choose(t, unions[elementOfMember{t, 0}]), literalType, nil
	}
	return &valueReader{part: func(member *Type, key partKey, partType *Type) *valueReader {
		if !key.isElement {
			return nil
		}
		start, end := 0, 1
		if isTupleType(member) {
			// The key after the fixed elements stands for all others.
			tuple := member.TargetTupleType()
			start, end = key.index, key.index+1
			if start >= tuple.fixedLength {
				start, end = tuple.fixedLength, len(tuple.elementInfos)
			}
		}
		var all []*Type
		for i := start; i < end; i++ {
			all = append(all, unions[elementOfMember{member, i}]...)
		}
		return choose(partType, all)
	}}, literalType, nil
}

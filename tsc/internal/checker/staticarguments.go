package checker

import (
	"slices"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
	"github.com/microsoft/TypeScript/tsc/internal/diagnostics"
	"github.com/microsoft/TypeScript/tsc/internal/jsnum"
)

// An argument after the spread of an array, or of a tuple with optional elements, reaches an earlier parameter if elements are
// missing: `f(...names, 1)` passes 1 as the first argument if `names` is empty. TypeScript checks each argument only against the
// parameter at its written place. In ts-static, it has to convert to every parameter that it can reach, in the same way. This is the
// rule for the elements of tuples, see staticmoves.go.

// getArgumentGroup returns the elements that an argument, or an element of an array literal, stands for. One that depends on a type
// parameter stands for the elements of its constraint.
func (c *Checker) getArgumentGroup(node *ast.Node, t *Type) *movedGroup {
	if !ast.IsSpreadElement(node) {
		return &movedGroup{types: []*Type{t}, infos: []TupleElementInfo{{flags: ElementFlagsRequired}}}
	}
	group := c.newMovedGroup(t, TupleElementInfo{flags: ElementFlagsVariadic})
	if !group.mentionsTypeParameter() {
		return group
	}
	if constraint := c.getBaseConstraintOfType(t); constraint != nil && isTupleType(constraint) {
		if group := c.newMovedGroup(constraint, TupleElementInfo{flags: ElementFlagsVariadic}); !group.mentionsTypeParameter() {
			return group
		}
	}
	return &movedGroup{types: []*Type{c.getElementTypeOfSpread(t)}, infos: []TupleElementInfo{{flags: ElementFlagsRest}}, isSpread: true}
}

func (c *Checker) getElementTypeOfSpread(t *Type) *Type {
	if c.isArrayLikeType(t) {
		return c.getIndexedAccessType(t, c.numberType)
	}
	return c.checkIteratedTypeOrElementType(IterationUseSpread, t, c.undefinedType, nil /*errorNode*/)
}

// getArgumentTuple returns the type of the array of all arguments, or of an array literal that is a tuple.
func (c *Checker) getArgumentTuple(nodes []*ast.Node, types []*Type, readonly bool) *Type {
	elements, infos := slices.Clone(types), make([]TupleElementInfo, len(types))
	for i, node := range nodes {
		switch {
		case !ast.IsSpreadElement(node):
			infos[i].flags = ElementFlagsRequired
		case c.isArrayLikeType(types[i]):
			infos[i].flags = ElementFlagsVariadic
		default:
			elements[i], infos[i].flags = c.getElementTypeOfSpread(types[i]), ElementFlagsRest
		}
	}
	return c.createTupleTypeEx(elements, infos, readonly)
}

// checksArgumentsTogether reports whether the length of the arguments counts, and they can end with elements that have a known place,
// because the type of the rest parameter isn't an array. Then their written places say nothing if some of them can move.
func (c *Checker) checksArgumentsTogether(args []*ast.Node, signature *Signature) bool {
	if !signatureHasRestParameter(signature) || !c.hasMovingArgument(args) {
		return false
	}
	rest := c.getParameterList(signature).rest
	return !c.isArrayType(rest) && !IsTypeAny(rest)
}

// checkMovedArguments checks the arguments of a call at all places that they can have. The caller has checked the written ones.
func (c *Checker) checkMovedArguments(node *ast.Node, signature *Signature, relation *Relation, checkMode CheckMode, reportErrors bool, diagnosticOutput *[]*ast.Diagnostic) bool {
	if !ast.IsCallExpression(node) && !ast.IsNewExpression(node) || !core.Some(node.Arguments(), ast.IsSpreadElement) {
		return true
	}
	arguments := node.Arguments()
	types := make([]*Type, len(arguments))
	groups := make([]*movedGroup, len(arguments))
	position := 0
	firstMoving := -1
	for i, argument := range arguments {
		if ast.IsSpreadElement(argument) {
			types[i] = c.checkSpreadArgument(argument)
		} else {
			types[i] = c.getRegularTypeOfObjectLiteral(c.checkExpressionWithContextualType(argument, c.getTypeAtPosition(signature, position), nil /*inferenceContext*/, checkMode))
		}
		groups[i] = c.getArgumentGroup(argument, types[i])
		if firstMoving < 0 && core.Some(groups[i].infos, func(info TupleElementInfo) bool { return info.flags&ElementFlagsRequired == 0 }) {
			firstMoving = i
		}
		if isTupleType(types[i]) && ast.IsSpreadElement(argument) {
			position += len(groups[i].infos)
		} else {
			position++
		}
	}
	if firstMoving < 0 {
		return true
	}
	getErrorNode := func(node *ast.Node) *ast.Node { return core.IfElse(reportErrors, node, nil) }

	parameters := c.getParameterList(signature)
	if rest := parameters.rest; rest != nil && !c.isArrayType(rest) && !IsTypeAny(rest) {
		return c.checkTypeRelatedToEx(c.getArgumentTuple(arguments, types, false /*readonly*/), parameters.getTupleOfArguments(c), relation,
			getErrorNode(arguments[firstMoving]), diagnostics.Argument_of_type_0_is_not_assignable_to_parameter_of_type_1, diagnosticOutput)
	}
	placed := c.placeElements(groups)
	count := len(parameters.fixed)
	for i, elements := range placed.groups {
		if checkMode&CheckModeSkipContextSensitive != 0 && c.isContextSensitive(arguments[i]) {
			continue
		}
		for _, element := range elements {
			for place := element.first; place <= min(element.last, max(element.first, count)); place++ {
				if t := c.tryGetTypeAtPosition(signature, place); t != nil && !c.checkTypeRelatedToEx(element.t, t, relation, getErrorNode(arguments[i]),
					diagnostics.An_argument_of_type_0_can_also_reach_a_parameter_of_type_1_because_the_number_of_arguments_before_it_is_not_known_A_single_element_as_in_f_xs_0_y_keeps_the_others_in_their_places, diagnosticOutput) {
					return false
				}
			}
		}
	}
	for place := placed.minLength; place < min(placed.maxLength, count); place++ {
		if !c.checkTypeRelatedToEx(c.undefinedType, parameters.fixed[place], relation, getErrorNode(arguments[firstMoving]),
			diagnostics.A_parameter_of_type_1_can_get_the_value_0_because_the_number_of_arguments_is_not_known, diagnosticOutput) {
			return false
		}
	}
	return true
}

// hasMovingArgument reports whether other arguments can move because of the spread of an array, or of a tuple with optional
// elements. The arguments are those of getEffectiveCallArguments.
func (c *Checker) hasMovingArgument(args []*ast.Node) bool {
	return core.Some(args, func(arg *ast.Node) bool {
		if isSpreadArgument(arg) {
			return true
		}
		t := c.getSpreadTupleOf(arg)
		return t != nil && t.TargetTupleType().combinedFlags&ElementFlagsNonRequired != 0
	})
}

// getSpreadTupleOf returns the tuple type that an argument is an element of, or nil.
func (c *Checker) getSpreadTupleOf(arg *ast.Node) *Type {
	if !ast.IsSyntheticExpression(arg) || !ast.IsSpreadElement(arg.Parent) {
		return nil
	}
	if t := c.checkSpreadArgument(arg.Parent); isTupleType(t) {
		return t
	}
	return nil
}

// canBeReplaced reports whether an argument is an optional element of a tuple, and the parameter doesn't get `undefined` if it is
// missing: a rest parameter gets shorter, and a later argument can be at its place. Then checkMovedArguments decides whether the
// parameter can be missing.
func (c *Checker) canBeReplaced(args []*ast.Node, index int, signature *Signature) bool {
	types, infos := c.getRestOfSpreadTuple(args, index)
	return types != nil && infos[0].flags&ElementFlagsOptional != 0 && (index+len(types) < len(args) || c.isRestPosition(signature, index))
}

// getRestOfSpreadTuple returns the elements of a tuple from the one that an argument is. It returns nil for other arguments.
func (c *Checker) getRestOfSpreadTuple(args []*ast.Node, index int) ([]*Type, []TupleElementInfo) {
	t := c.getSpreadTupleOf(args[index])
	if t == nil {
		return nil, nil
	}
	start := index
	for start > 0 && ast.IsSyntheticExpression(args[start-1]) && args[start-1].Parent == args[index].Parent {
		start--
	}
	return c.getElementTypes(t)[index-start:], t.TargetTupleType().elementInfos[index-start:]
}

// getMovedRestType returns the type of a rest parameter, given the parts of the arguments that are written for it. The arguments
// before can leave some of them to earlier parameters. It returns nil if this depends on a type parameter.
func (c *Checker) getMovedRestType(before []*ast.Node, types []*Type, infos []TupleElementInfo, readonly bool) *Type {
	var allTypes []*Type
	var allInfos []TupleElementInfo
	for i := 0; i < len(before); i++ {
		if spread, spreadInfos := c.getRestOfSpreadTuple(before, i); spread != nil {
			elements := core.MapIndex(spread, func(t *Type, i int) *Type {
				// Elements only move to the front, so these can't reach the rest parameter, unless there can be any number of them.
				return core.IfElse(spreadInfos[i].flags&ElementFlagsVariable != 0, t, c.neverType)
			})
			allTypes = append(allTypes, c.createTupleTypeEx(elements, spreadInfos, false /*readonly*/))
			allInfos = append(allInfos, TupleElementInfo{flags: ElementFlagsVariadic})
			i += len(spread) - 1
			continue
		}
		if !isSpreadArgument(before[i]) {
			allTypes = append(allTypes, c.neverType)
			allInfos = append(allInfos, TupleElementInfo{flags: ElementFlagsRequired})
			continue
		}
		allTypes = append(allTypes, c.getElementTypeOfSpread(c.checkSpreadArgument(before[i])))
		allInfos = append(allInfos, TupleElementInfo{flags: ElementFlagsRest})
	}
	t := c.createTupleTypeEx(append(allTypes, types...), append(allInfos, infos...), readonly)
	if !isTupleType(t) {
		return t
	}
	if t.TargetTupleType().combinedFlags&ElementFlagsVariadic != 0 {
		return nil
	}
	if length := t.TargetTupleType().fixedLength; len(before) > length {
		if element := c.getElementTypeOfSliceOfTupleType(t, length, 0, false, false); element != nil {
			return c.createArrayTypeEx(element, readonly)
		}
	}
	return c.createTupleTypeEx(c.getElementTypes(t)[len(before):], t.TargetTupleType().elementInfos[len(before):], readonly)
}

// A parameterList has the types of the parameters of a signature. The rest is nil if there is no rest parameter.
type parameterList struct {
	fixed []*Type
	rest  *Type
}

func (c *Checker) getParameterList(signature *Signature) *parameterList {
	result := &parameterList{}
	for i, parameter := range signature.parameters {
		if i == len(signature.parameters)-1 && signatureHasRestParameter(signature) {
			result.rest = c.getTypeOfSymbol(parameter)
		} else {
			result.fixed = append(result.fixed, c.getTypeOfParameter(parameter))
		}
	}
	return result
}

// getTupleOfArguments returns the type that the array of all arguments must have. A parameter that accepts `undefined` can be missing.
func (l *parameterList) getTupleOfArguments(c *Checker) *Type {
	types := append(slices.Clone(l.fixed), l.rest)
	infos := make([]TupleElementInfo, len(types))
	infos[len(l.fixed)].flags = ElementFlagsVariadic
	isOptional := !isTupleType(l.rest) || l.rest.TargetTupleType().minLength == 0
	for i := len(l.fixed) - 1; i >= 0; i-- {
		isOptional = isOptional && c.isTypeAssignableTo(c.undefinedType, types[i])
		infos[i].flags = core.IfElse(isOptional, ElementFlagsOptional, ElementFlagsRequired)
	}
	return c.createTupleTypeEx(types, infos, false /*readonly*/)
}

func (l *parameterList) fill(c *Checker, env *versionEnv) *parameterList {
	result := &parameterList{fixed: core.Map(l.fixed, func(t *Type) *Type { return env.fill(c, t) })}
	if l.rest != nil {
		result.rest = env.fill(c, l.rest)
	}
	return result
}

// getLimit returns the first place after which all places have the same types.
func (l *parameterList) getLimit() int {
	if l.rest != nil && isTupleType(l.rest) {
		return len(l.fixed) + l.rest.TargetTupleType().fixedLength
	}
	return len(l.fixed)
}

// An argumentPlace is a parameter that an argument can reach, or a part of the rest parameter.
type argumentPlace struct {
	target *Type
	// The union that decides about the labels of functions, see labels.go
	union *Type
}

// at returns what an argument at a place can become, if at least minAfter others follow it. With isExact, there are never more.
func (l *parameterList) at(p *conversionPlanner, place int, minAfter int, isExact bool) []argumentPlace {
	c := p.c
	if place < len(l.fixed) {
		return []argumentPlace{{l.fixed[place], l.fixed[place]}}
	}
	if l.rest == nil {
		return nil
	}
	index := place - len(l.fixed)
	if !isTupleType(l.rest) || l.rest.TargetTupleType().combinedFlags&ElementFlagsVariadic != 0 {
		t := c.getIndexedAccessType(l.rest, core.IfElse(isTupleType(l.rest), c.getNumberLiteralType(jsnum.Number(index)), c.numberType))
		return []argumentPlace{{t, t}}
	}
	tuple := l.rest.TargetTupleType()
	if index < tuple.fixedLength {
		t := p.getElementTypeAt(l.rest, index)
		return []argumentPlace{{t, t}}
	}
	if tuple.combinedFlags&ElementFlagsRest == 0 {
		return nil
	}
	union := p.getElementTypeAt(l.rest, tuple.fixedLength)
	types := c.getElementTypes(l.rest)[tuple.fixedLength:]
	if last := len(types) - 1; isExact && minAfter < last {
		types = types[last-minAfter : last-minAfter+1]
	} else {
		// The elements at the end that it can't reach have others before them.
		types = types[:max(1, len(types)-minAfter)]
	}
	return core.Map(types, func(t *Type) argumentPlace { return argumentPlace{t, union} })
}

// chooseTarget finds the conversion that is right at all places that a value can have. It returns nil if there is none, and also a
// type if the value doesn't fit it.
func (p *conversionPlanner) chooseTarget(t *Type, union *Type, places []argumentPlace) (*valueReader, *Type) {
	c := p.c
	if everyType(t, func(t *Type) bool {
		return t.flags&(TypeFlagsUndefined|TypeFlagsAnyOrUnknown|TypeFlagsInstantiable) == 0
	}) {
		withoutUndefined := func(t *Type) *Type {
			return c.filterType(t, func(t *Type) bool { return t.flags&TypeFlagsUndefined == 0 })
		}
		places = core.Map(places, func(place argumentPlace) argumentPlace {
			return argumentPlace{withoutUndefined(place.target), withoutUndefined(place.union)}
		})
	}
	var different []argumentPlace
	for _, place := range places {
		if !slices.Contains(different, place) {
			different = append(different, place)
		}
	}
	if len(different) == 0 {
		return &valueReader{}, nil
	}
	for _, place := range different {
		if !c.isTypeAssignableTo(t, place.target) {
			return nil, place.target
		}
	}
	first := different[0]
	if len(different) == 1 {
		return &valueReader{target: first.target, union: first.union}, nil
	}
	isWhole := func(target *Type) bool {
		return everyType(t, func(member *Type) bool {
			if isPrimitiveConversionType(member) {
				return c.isTypeAssignableTo(member, target) && c.getConversionPlan(member, target, false /*open*/) == nil
			}
			return someType(target, func(t *Type) bool { return t == member || c.isTypeIdenticalTo(t, member) })
		})
	}
	if core.Every(different, func(place argumentPlace) bool { return isWhole(place.target) }) {
		return p.chooseLabels(t, core.Map(different, func(place argumentPlace) *Type { return place.union })), nil
	}
	text := ""
	for i, place := range different {
		planner := &conversionPlanner{c: c}
		plan := planner.buildIn(t, place.target, union, place.union, false /*open*/)
		planner.finish()
		result := versionResult{}
		if isNeeded(plan) {
			conversion, failed := planner.tryConversion(plan)
			if failed != nil {
				// This gives an error, or is known only when the type arguments are.
				return &valueReader{target: place.target, union: place.union}, nil
			}
			result.conversion = conversion
		}
		var w resultWriter
		w.writeResult(result)
		if i == 0 {
			text = w.text.String()
		} else if text != w.text.String() {
			return nil, nil
		}
	}
	return &valueReader{target: first.target, union: first.union}, nil
}

// chooseLabels finds the union whose labels are right in all of the given unions, for a value that stays a member of each. A label
// that a union doesn't need is ignored there. It returns nil if there is none.
func (p *conversionPlanner) chooseLabels(t *Type, unions []*Type) *valueReader {
	for _, union := range unions {
		if core.Every(unions, func(other *Type) bool { return p.haveSameLabels(t, union, other) }) {
			return &valueReader{union: union}
		}
	}
	return nil
}

// An argumentMove is a call whose arguments can reach different parameters.
type argumentMove struct {
	node       *ast.Node
	parameters *parameterList
}

// getArgumentMove returns nil if each argument has a known place, except for a spread at the end that reaches a rest parameter.
// Then getArgumentTargets finds the types.
func (w *conversionWalker) getArgumentMove(node *ast.Node, signature *Signature) *argumentMove {
	c := w.c
	arguments := node.Arguments()
	if !core.Some(arguments, ast.IsSpreadElement) {
		return nil
	}
	parameters := c.getParameterList(signature)
	rest := parameters.rest
	hasTrailing := rest != nil && isTupleType(rest) && rest.TargetTupleType().combinedFlags&ElementFlagsRest != 0 &&
		rest.TargetTupleType().fixedLength < len(rest.TargetTupleType().elementInfos)-1
	position := 0
	for i, argument := range arguments {
		if !ast.IsSpreadElement(argument) {
			position++
			continue
		}
		t := w.typeOf(argument.Expression())
		group := c.getArgumentGroup(argument, t)
		if w.isGeneric(t) && (len(parameters.fixed) != 0 || i != len(arguments)-1) {
			return &argumentMove{node, parameters}
		}
		isEndless := core.Some(group.infos, func(info TupleElementInfo) bool { return info.flags&ElementFlagsVariable != 0 })
		if isEndless && (rest == nil || hasTrailing || isTupleType(t) && (position < len(parameters.fixed) || group.hasSlack())) || i != len(arguments)-1 && (isEndless || group.hasSlack()) {
			return &argumentMove{node, parameters}
		}
		position += len(group.infos)
	}
	return nil
}

// getPlaces returns the places of an argument whose type isn't a union of arrays. If it is a spread, offset is the index of the
// element, and isEndless says that later elements are meant too.
func (m *argumentMove) getPlaces(w *conversionWalker, parameters *parameterList, index int, member *Type, offset int, isEndless bool) []argumentPlace {
	c := w.c
	groups := core.MapIndex(m.node.Arguments(), func(argument *ast.Node, i int) *movedGroup {
		return c.getArgumentGroup(argument, core.IfElse(i == index, member, w.typeOf(getSpreadValue(argument))))
	})
	placed := c.placeElements(groups)
	first, last := placed.starts[index][0]+offset, endlessPlace
	if start := placed.starts[index][1]; !isEndless && start != endlessPlace {
		last = start + offset
	}
	after := slices.Clone(groups[index].infos[min(offset+1, len(groups[index].infos)):])
	for _, group := range groups[index+1:] {
		after = append(after, group.infos...)
	}
	isRequired := func(info TupleElementInfo) bool { return info.flags&ElementFlagsRequired != 0 }
	isRest := core.Some(groups[index].infos[min(offset, len(groups[index].infos)-1):], func(info TupleElementInfo) bool { return info.flags&ElementFlagsRest != 0 })
	minAfter, isExact := core.CountWhere(after, isRequired), !isEndless && !isRest && core.Every(after, isRequired)
	if isEndless && offset < len(groups[index].infos) {
		// The last of the elements that are meant has only the later arguments after it.
		minAfter -= core.CountWhere(groups[index].infos[offset+1:], isRequired)
	}
	p := &conversionPlanner{c: c}
	var places []argumentPlace
	for place := first; place <= min(last, max(first, parameters.getLimit())); place++ {
		places = append(places, parameters.at(p, place, minAfter, isExact)...)
	}
	return places
}

func getSpreadValue(node *ast.Node) *ast.Node {
	if ast.IsSpreadElement(node) {
		return node.Expression()
	}
	return node
}

// dependsOnTypeArguments reports whether the conversion of an argument can depend on how many elements a type parameter stands for.
func (m *argumentMove) dependsOnTypeArguments(w *conversionWalker, index int) bool {
	c := w.c
	p := &conversionPlanner{c: c}
	arguments := m.node.Arguments()
	if !core.Some(arguments, func(argument *ast.Node) bool {
		return ast.IsSpreadElement(argument) && w.isGeneric(w.typeOf(argument.Expression()))
	}) {
		return false
	}
	t := w.typeOf(getSpreadValue(arguments[index]))
	isSpread := ast.IsSpreadElement(arguments[index])
	if core.Some(c.getArgumentGroup(arguments[index], t).types, p.mayHoldFunction) {
		return true
	}
	if !isSpread || !w.isGeneric(t) {
		return false
	}
	element := c.getElementTypeOfSpread(t)
	return core.Some(m.getPlaces(w, m.parameters.fill(c, w.env), index, t, 0, true /*isEndless*/), func(place argumentPlace) bool {
		return !c.isTypeAssignableTo(element, place.target) || c.getConversionPlan(element, place.target, false /*open*/) != nil
	})
}

// convertMovedArgument converts an argument to the parameters that it can reach.
func (w *conversionWalker) convertMovedArgument(m *argumentMove, index int, declared *parameterList) {
	c := w.c
	node := m.node.Arguments()[index]
	value := getSpreadValue(node)
	types := append(slices.Clone(m.parameters.fixed), core.Map(m.node.Arguments(), func(argument *ast.Node) *Type { return w.typeOf(getSpreadValue(argument)) })...)
	if m.parameters.rest != nil {
		types = append(types, m.parameters.rest)
	}
	getProblem := func(t *Type, unfit *Type) *versionProblem {
		if unfit != nil {
			return &versionProblem{message: diagnostics.Converting_type_0_to_type_1_is_not_supported_yet, args: []any{c.TypeToString(t), c.TypeToString(unfit)}}
		}
		return &versionProblem{
			message: diagnostics.This_argument_of_type_0_needs_a_different_conversion_for_each_parameter_that_it_can_reach_because_the_number_of_arguments_before_it_is_not_known_A_single_element_as_in_f_xs_0_y_keeps_the_others_in_their_places,
			args:    []any{c.TypeToString(t)},
		}
	}
	if m.parameters.rest == nil || c.isArrayType(m.parameters.rest) {
		t := w.typeOf(value)
		group := c.getArgumentGroup(node, t)
		for offset, element := range group.types {
			element = c.removeMissingType(element, group.infos[offset].flags&ElementFlagsOptional != 0)
			for _, place := range m.getPlaces(w, m.parameters, index, t, offset, group.infos[offset].flags&ElementFlagsRest != 0) {
				if !c.isTypeAssignableTo(element, place.target) {
					c.unfitConversions = append(c.unfitConversions, unfitConversion{value, element, place.target})
					w.skip(value)
					return
				}
			}
		}
	}
	dependsOnTypeArguments := m.dependsOnTypeArguments(w, index)
	if node == value {
		if !dependsOnTypeArguments {
			t := w.typeOf(value)
			places := m.getPlaces(w, m.parameters, index, t, 0, false /*isEndless*/)
			reader, unfit := (&conversionPlanner{c: c}).chooseTarget(t, w.getLabelUnion(value), places)
			if unfit != nil {
				c.unfitConversions = append(c.unfitConversions, unfitConversion{value, t, unfit})
				return
			}
			if reader != nil && reader.target != nil && reader.target == reader.union &&
				(!w.dependsOnVersion(types...) || core.Every(places, func(place argumentPlace) bool { return place == places[0] })) {
				// A literal is converted where it is written.
				target := reader.target
				if declared != nil {
					if places := m.getPlaces(w, declared, index, t, 0, false /*isEndless*/); len(places) != 0 {
						target = w.getPartTarget(t, target, places[0].target)
					}
				}
				w.convert(value, target)
				return
			}
		}
		w.readJoined(value, types, func(w *conversionWalker, t *Type, union *Type) (*valueReader, *Type, *versionProblem) {
			if dependsOnTypeArguments && m.dependsOnTypeArguments(w, index) {
				return nil, nil, c.getOpenJoinProblem(t, t)
			}
			reader, unfit := (&conversionPlanner{c: c}).chooseTarget(t, union, m.getPlaces(w, m.parameters.fill(c, w.env), index, t, 0, false /*isEndless*/))
			if reader == nil {
				return nil, nil, getProblem(t, unfit)
			}
			return reader, core.OrElse(reader.target, t), nil
		})
		return
	}
	if t := w.typeOf(value); w.isGeneric(t) && !dependsOnTypeArguments {
		w.skip(value)
		return
	} else if c.isArrayType(t) && !dependsOnTypeArguments {
		places := m.getPlaces(w, m.parameters, index, t, 0, true /*isEndless*/)
		if len(places) != 0 && places[0].target == places[0].union && core.Every(places, func(place argumentPlace) bool { return place == places[0] }) {
			w.convert(value, c.createArrayType(places[0].target))
			return
		}
	}
	w.readJoined(value, types, func(w *conversionWalker, t *Type, union *Type) (*valueReader, *Type, *versionProblem) {
		if dependsOnTypeArguments && m.dependsOnTypeArguments(w, index) {
			return nil, nil, c.getOpenJoinProblem(t, t)
		}
		parameters := m.parameters.fill(c, w.env)
		result := &valueReader{}
		if someType(t, func(t *Type) bool {
			return !isTupleType(t) || t.TargetTupleType().combinedFlags&ElementFlagsVariable != 0
		}) {
			result.positions = parameters.getLimit()
		}
		var problem *versionProblem
		result.part = func(member *Type, key partKey, partType *Type) *valueReader {
			if !key.isElement {
				return nil
			}
			offset, isEndless := key.index, false
			if !isTupleType(member) {
				isEndless = offset >= result.positions
			} else if tuple := member.TargetTupleType(); tuple.combinedFlags&ElementFlagsVariable != 0 && offset >= tuple.fixedLength {
				if isEndless = true; tuple.fixedLength < len(tuple.elementInfos)-1 {
					offset = tuple.fixedLength
				} else {
					isEndless = offset >= result.positions
				}
			}
			reader, unfit := (&conversionPlanner{c: c}).chooseTarget(partType, partType, m.getPlaces(w, parameters, index, member, offset, isEndless))
			switch {
			case unfit != nil && w.env == nil:
				c.unfitConversions = append(c.unfitConversions, unfitConversion{value, partType, unfit})
			case reader == nil:
				problem = getProblem(partType, unfit)
			}
			return reader
		}
		// This calls the function above for each element.
		c.getReadPlan(t, union, result)
		return result, t, problem
	})
}

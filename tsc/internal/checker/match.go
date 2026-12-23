package checker

import (
	"slices"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
	"github.com/microsoft/TypeScript/tsc/internal/diagnostics"
	"github.com/microsoft/TypeScript/tsc/internal/printer"
)

// In ts-static, `match(value, ...handlers)` calls the first handler whose parameter type the value fits, see "Matching" in
// docs/ts-static/type-theory.md. The library declares it, but its signature can't express that the type of a parameter
// without annotation depends on the earlier handlers. So every call gets a signature of its own.
//
// A member of the value's type whose values all fit the type of a handler is ruled out for the later ones. If only some of
// them do, the contents of the value decide, see fits.go.

// A matchCall describes a call of `match`. It depends on the value and the annotations of the handlers, but not on their
// bodies, because the types of their parameters come from it.
type matchCall struct {
	value    *Type
	handlers []*matchHandler
	problems []matchProblem
	// There is an error, so that no code can be emitted.
	failed bool
	// A handler isn't a function that can be called with the value, so the result is unknown.
	malformed bool
}

type matchHandler struct {
	node     *ast.Node
	function *ast.Node
	// The type of the parameter.
	target *Type
	// The type of the values that the handler receives, before they are converted. Its members are `whole`, or a part of
	// another member.
	source *Type
	// The type of the values that the earlier handlers leave.
	received *Type
	// The members that always fit, the literals that a value of another member can be, the members of which only the
	// contents decide, and all members that a value can have if it isn't one of these.
	whole     []*Type
	literals  []*Type
	uncertain []*Type
	others    []*Type
	// A function type with this parameter, which gives a parameter without annotation its type.
	contextualType *Type
}

type matchProblem struct {
	node    *ast.Node
	message *diagnostics.Message
	args    []any
}

func (m *matchCall) fail(node *ast.Node, message *diagnostics.Message, args ...any) {
	m.failed = true
	m.problems = append(m.problems, matchProblem{node, message, args})
}

// isLibraryMatch reports whether an identifier in an expression refers to the `match` of the library.
func (c *Checker) isLibraryMatch(node *ast.Node) bool {
	if !c.static || !ast.IsIdentifier(node) || node.Text() != "match" {
		return false
	}
	symbol := c.getResolvedSymbol(node)
	return symbol != nil && symbol == c.globals.Get("match") && c.isDeclaredInLibrary(symbol)
}

// isMatchCall reports whether a node is a call of the library's `match` in the only form that is allowed.
func (c *Checker) isMatchCall(node *ast.Node) bool {
	return c.static && ast.IsCallExpression(node) && c.isLibraryMatch(node.Expression()) && node.QuestionDotToken() == nil &&
		len(node.TypeArguments()) == 0 && len(node.Arguments()) != 0 && !ast.IsSpreadElement(node.Arguments()[0])
}

// getMatchCallOfHandler returns the call of `match` that a function is a handler of, or nil.
func (c *Checker) getMatchCallOfHandler(function *ast.Node) *ast.Node {
	if !c.static || !ast.IsFunctionExpressionOrArrowFunction(function) {
		return nil
	}
	call := ast.WalkUpParenthesizedExpressions(function.Parent)
	if !c.isMatchCall(call) || ast.SkipParentheses(call.Arguments()[0]) == function {
		return nil
	}
	return call
}

// isMatchHandler reports whether an argument is a function that `match` can call with one value.
func isMatchHandler(node *ast.Node) bool {
	if !ast.IsFunctionExpressionOrArrowFunction(node) || len(node.Parameters()) != 1 || len(node.TypeParameters()) != 0 {
		return false
	}
	parameter := node.Parameters()[0]
	return parameter.QuestionToken() == nil && parameter.Initializer() == nil && !hasDotDotDotToken(parameter) && !ast.IsThisParameter(parameter)
}

// getMatch finds out which values reach the handlers of a call, or returns nil for any other node.
func (c *Checker) getMatch(node *ast.Node) *matchCall {
	if !c.isMatchCall(node) {
		return nil
	}
	if m := c.matchCalls[node]; m != nil {
		return m
	}
	p := &conversionPlanner{c: c}
	arguments := node.Arguments()
	m := &matchCall{value: c.getRegularTypeOfLiteralType(c.getRegularTypeOfObjectLiteral(c.getTypeOfExpression(arguments[0])))}
	// After an error, the types that are left are unknown.
	isUnknown := m.value.flags&TypeFlagsAnyOrUnknown != 0
	m.failed = isUnknown
	rest := m.value
	for _, argument := range arguments[1:] {
		h := &matchHandler{node: argument, function: ast.SkipParentheses(argument)}
		m.handlers = append(m.handlers, h)
		if !isMatchHandler(h.function) {
			m.fail(argument, diagnostics.A_handler_of_match_must_be_a_function_that_is_written_in_the_call_and_has_exactly_one_parameter_without_a_default_value_or_type_parameters)
			m.malformed = true
			isUnknown = true
			h.target = c.errorType
			h.contextualType = c.errorType
			continue
		}
		parameter := h.function.Parameters()[0]
		isRest := parameter.Type() == nil
		isPattern := false
		switch {
		case !isRest:
			h.target = c.getTypeFromTypeNode(parameter.Type())
		case ast.IsIdentifier(parameter.Name()):
			h.target = rest
		default:
			if names, ok := c.getNamesOfPattern(parameter.Name()); !ok {
				m.fail(parameter, diagnostics.A_handler_of_match_can_only_have_a_pattern_without_a_type_annotation_if_it_lists_the_names_of_properties)
				h.target = c.errorType
			} else if !isUnknown && !c.isErrorType(rest) {
				isPattern = true
				h.target = c.filterType(rest, func(t *Type) bool { return p.declaresAll(t, names) })
				if h.target.flags&TypeFlagsNever != 0 && rest.flags&TypeFlagsNever == 0 {
					m.fail(parameter, diagnostics.This_handler_can_never_be_reached_because_no_member_of_type_0_declares_all_properties_of_this_pattern, c.TypeToString(rest))
					h.target = c.errorType
				}
			} else {
				h.target = c.errorType
			}
		}
		signature := c.newSignature(SignatureFlagsNone, nil, nil, nil, []*ast.Symbol{c.newParameter("value", h.target)}, c.unknownType, nil, 1)
		h.contextualType = c.newAnonymousType(nil, nil, []*Signature{signature}, nil, nil)
		if c.isErrorType(h.target) {
			m.failed = true
			isUnknown = true
		}
		if isUnknown {
			continue
		}
		members := core.Filter(rest.Distributed(), func(t *Type) bool { return t.flags&TypeFlagsNever == 0 })
		// What is left of each member.
		var left []*Type
		isSplit := false
		switch {
		case isPattern:
			for _, member := range members {
				if someType(h.target, func(t *Type) bool { return t == member }) {
					h.whole = append(h.whole, member)
				} else {
					h.others = append(h.others, member)
				}
			}
		case isRest:
			h.whole = members
		default:
			for _, member := range members {
				fit, literals := p.getFit(member, h.target)
				switch fit {
				case matchFitAlways:
					h.whole = append(h.whole, member)
					continue
				case matchFitLiterals:
					h.literals = append(h.literals, literals...)
				case matchFitContents:
					h.uncertain = append(h.uncertain, member)
					types := p.removeFitting(member, h.target)
					isSplit = isSplit || len(types) != 1 || types[0] != member
					left = append(left, types...)
					h.others = append(h.others, types...)
					continue
				case matchFitUnsupported:
					m.fail(parameter.Type(), diagnostics.Matching_a_value_of_type_0_against_type_1_is_not_supported_yet, c.TypeToString(member), c.TypeToString(h.target))
				case matchFitGeneric:
					m.fail(parameter.Type(), diagnostics.Matching_a_value_of_type_0_against_type_1_depends_on_a_type_parameter_which_is_not_supported_yet, c.TypeToString(member), c.TypeToString(h.target))
				}
				h.others = append(h.others, member)
				left = append(left, member)
				if fit != matchFitNever && fit != matchFitLiterals {
					// One error for each handler is enough.
					h.others = members
					break
				}
			}
			if len(h.whole) == 0 && len(h.literals) == 0 && len(h.uncertain) == 0 && len(members) != 0 && !m.failed {
				m.fail(parameter.Type(), diagnostics.This_handler_can_never_be_reached_because_the_value_has_type_0_here_which_never_fits_type_1, c.TypeToString(rest), c.TypeToString(h.target))
			}
		}
		if len(members) == 0 {
			m.fail(parameter, diagnostics.This_handler_can_never_be_reached_because_the_earlier_handlers_cover_every_value)
		}
		h.received = rest
		h.source = c.getUnionType(slices.Concat(h.whole, h.literals, h.uncertain))
		if isSplit {
			rest = c.getUnionType(left)
			continue
		}
		rest = c.filterType(rest, func(t *Type) bool { return !core.Some(h.whole, func(member *Type) bool { return member == t }) })
	}
	if !isUnknown && rest.flags&TypeFlagsNever == 0 {
		m.fail(node.Expression(), diagnostics.No_handler_of_this_match_covers_type_0, c.TypeToString(rest))
	}
	if len(c.flowLoopStack) == 0 {
		if c.matchCalls == nil {
			c.matchCalls = make(map[*ast.Node]*matchCall)
		}
		c.matchCalls[node] = m
	}
	return m
}

type matchFit int32

const (
	matchFitNever    matchFit = iota
	matchFitAlways            // The type converts to that of the handler
	matchFitLiterals          // Only the given literals fit
	matchFitContents          // Only some values fit, and their contents decide
	matchFitUnsupported
	matchFitGeneric // Depends on a type parameter
)

// getFit decides which values of a type that isn't a union fit the type of a handler.
func (p *conversionPlanner) getFit(member *Type, target *Type) (matchFit, []*Type) {
	switch {
	case target.flags&TypeFlagsNever != 0:
		return matchFitNever, nil
	case member.flags&TypeFlagsVoid != 0 && someType(target, func(t *Type) bool { return t.flags&TypeFlagsUndefined != 0 }):
		return matchFitAlways, nil
	case isPrimitiveConversionType(member):
		if p.convertsTo(member, target) && p.isPrimitiveConversion(member, target) {
			return matchFitAlways, nil
		}
		var literals []*Type
		for _, t := range target.Distributed() {
			if !p.mayFit(member, t, false /*open*/, 0) {
				continue
			}
			switch {
			case p.isGeneric(t):
				return matchFitGeneric, nil
			case t.flags&TypeFlagsLiteral == 0 || t.AsLiteralType().value == nil:
				return matchFitUnsupported, nil
			default:
				literals = append(literals, t)
			}
		}
		return core.IfElse(len(literals) == 0, matchFitNever, matchFitLiterals), literals
	case p.mentionsTypeParameter(member) || p.mentionsTypeParameter(target):
		// The rest of the types says nothing about every type argument.
		if p.convertsTo(member, target) {
			return matchFitAlways, nil
		}
		if everyType(target, func(t *Type) bool { return p.areExclusive(member, t) }) {
			return matchFitNever, nil
		}
		return matchFitGeneric, nil
	}
	switch relation := p.relateFit(member, target); {
	case relation.never:
		return matchFitNever, nil
	case relation.always || len(p.removeFitting(member, target)) == 0:
		// Together, the members of the target can take every value, even if none of them does so alone.
		return matchFitAlways, nil
	}
	return matchFitContents, nil
}

func (p *conversionPlanner) mentionsTypeParameter(t *Type) bool {
	return p.searchParts(t, true /*functions*/, true /*limit*/, func(t *Type) bool { return t.flags&TypeFlagsUnion == 0 && p.isGeneric(t) })
}

// areExclusive reports whether no value of a type can fit the type of a handler, for all type arguments. Neither type is a
// union.
func (p *conversionPlanner) areExclusive(member *Type, target *Type) bool {
	if p.getTest(member, target, false /*exact*/, 0) != nil {
		return true
	}
	if p.isGeneric(member) || p.isGeneric(target) || p.typeofKind(member) != "object" || p.typeofKind(target) != "object" {
		return false
	}
	name, ok := p.getOwnRequiredProperty(target, member)
	return ok && !p.c.maybeTypeOfKind(p.c.getTypeOfPropertyOfType(target, name), TypeFlagsVoidLike|TypeFlagsInstantiable|TypeFlagsAnyOrUnknown)
}

// getNamesOfPattern returns the properties that a pattern reads, such as `radius` for `{ radius: r }`. It fails for the
// pattern of an array, and for one that names no properties.
func (c *Checker) getNamesOfPattern(pattern *ast.Node) ([]string, bool) {
	if !ast.IsObjectBindingPattern(pattern) {
		return nil, false
	}
	var names []string
	for _, element := range pattern.Elements() {
		if hasDotDotDotToken(element) {
			continue
		}
		name := element.PropertyNameOrName()
		if ast.IsComputedPropertyName(name) {
			return nil, false
		}
		names = append(names, ast.GetPropertyNameForPropertyNameNode(name))
	}
	return names, len(names) != 0
}

// declaresAll reports whether a type is a record that declares all of the given properties.
func (p *conversionPlanner) declaresAll(t *Type, names []string) bool {
	t = p.constraintOf(t)
	return t.flags&TypeFlagsUnion == 0 && p.kindOf(t) == valueKindRecord && core.Every(names, func(name string) bool { return p.getTargetProperty(t, name) != nil })
}

// resolveMatchCall returns the signature of a call of `match`.
func (c *Checker) resolveMatchCall(node *ast.Node, m *matchCall) *Signature {
	if m.malformed {
		return c.resolveErrorCall(node)
	}
	c.checkExpression(node.Arguments()[0])
	parameters := []*ast.Symbol{c.newParameter("value", m.value)}
	var results []*Type
	for _, h := range m.handlers {
		t := c.checkExpression(h.node)
		parameters = append(parameters, c.newParameter("handler", t))
		for _, signature := range c.getSignaturesOfType(t, SignatureKindCall) {
			results = append(results, c.getReturnTypeOfSignature(signature))
		}
	}
	// As in a conditional expression, a result can lose properties that others don't have.
	result := c.getUnionTypeEx(results, UnionReductionSubtype, nil, nil)
	return c.newSignature(SignatureFlagsNone, nil, nil, nil, parameters, result, nil, len(parameters))
}

// checkMatch reports the errors of a call of `match`, or any other use of it.
func (r *staticRules) checkMatch(node *ast.Node) {
	c := r.c
	if !ast.IsIdentifier(node) {
		if m := c.getMatch(node); m != nil {
			for _, problem := range m.problems {
				c.error(problem.node, problem.message, problem.args...)
			}
		}
		return
	}
	if node.Text() != "match" {
		return
	}
	isUse := false
	if parent := node.Parent; ast.IsShorthandPropertyAssignment(parent) && parent.Name() == node {
		symbol := c.GetShorthandAssignmentValueSymbol(parent)
		isUse = symbol != nil && symbol == c.globals.Get("match") && c.isDeclaredInLibrary(symbol)
	} else if ast.IsExpressionNode(node) && !ast.IsRightSideOfQualifiedNameOrPropertyAccess(node) {
		isUse = c.isLibraryMatch(node) && !(ast.IsCallExpression(parent) && parent.Expression() == node && (c.isMatchCall(parent) || len(parent.Arguments()) == 0))
	}
	if isUse {
		c.error(node, diagnostics.X_match_can_only_be_called_directly_when_option_static_is_enabled_as_in_match_value_s_Colon_string_s_rest)
	}
}

// visitMatch finds the tests of a call of `match`, and the conversions of its value and results.
func (w *conversionWalker) visitMatch(node *ast.Node, m *matchCall) {
	c := w.c
	if m.failed {
		return
	}
	w.convert(node.Arguments()[0], m.value)
	result := w.typeOf(node)
	match := &printer.Match{}
	for _, h := range m.handlers {
		p := &conversionPlanner{c: c}
		var test *printer.ConversionTest
		var ok bool
		if len(h.uncertain) == 0 {
			test, ok = p.getMatchTest(h, m.value)
		} else {
			var result fitResult
			test, result = p.testFit([]fitSource{{h.received, m.value}}, h.target)
			ok = result == fitResultTest
		}
		if !ok {
			c.error(h.function.Parameters()[0], diagnostics.Matching_a_value_of_type_0_against_type_1_is_not_supported_yet, c.TypeToString(c.getUnionType(append(append([]*Type{}, h.whole...), h.others...))), c.TypeToString(h.target))
			return
		}
		handler := printer.MatchHandler{Function: h.node, Test: test}
		var plan *conversionPlan
		if p.mentionsTypeParameter(h.source) || p.mentionsTypeParameter(h.target) {
			plan = p.getPlan(h.source, h.target, m.value, false /*open*/)
		} else {
			plan = p.getFitPlan(h.source, h.target, m.value)
		}
		handler.Argument = w.getConversion(h.function.Parameters()[0], plan, h.source, h.target)
		returnType := c.getReturnTypeOfSignature(c.getSignatureFromDeclaration(h.function))
		if !c.isErrorType(returnType) && !c.isErrorType(result) {
			handler.Result = w.getConversion(h.function, c.getConversionPlan(returnType, result, false /*open*/), returnType, result)
		}
		match.Handlers = append(match.Handlers, handler)
	}
	if c.matches == nil {
		c.matches = make(map[*ast.Node]*printer.Match)
	}
	c.matches[node] = match
}

// getMatchTest returns a test for the values that a handler receives, or nil if it receives all that are left. It fails if
// they can't be told apart yet.
func (p *conversionPlanner) getMatchTest(h *matchHandler, union *Type) (*printer.ConversionTest, bool) {
	if len(h.others) == 0 {
		return nil, true
	}
	var whole []*Type
	var tests []*printer.ConversionTest
	testLiteral := func(t *Type) {
		tests = appendConversionTest(tests, &printer.ConversionTest{Kind: printer.ConversionTestKindEquals, Value: t.AsLiteralType().value})
	}
	for _, t := range h.whole {
		kind := p.typeofKind(p.constraintOf(t))
		if t.flags&TypeFlagsLiteral != 0 && t.AsLiteralType().value != nil && core.Some(h.others, func(other *Type) bool { return p.typeofKind(p.constraintOf(other)) == kind }) {
			// The kind doesn't have to be tested too.
			testLiteral(t)
		} else {
			whole = append(whole, t)
		}
	}
	for _, t := range h.literals {
		testLiteral(t)
	}
	if len(whole) != 0 {
		test := p.getUnionTest(whole, h.others, true /*exact*/, 0)
		if test == nil {
			var ok bool
			if test, ok = p.getMemberTest(whole, h.others, union, 0); !ok || test == nil {
				return nil, false
			}
		}
		tests = append(tests, test)
	}
	return combineConversionTests(printer.ConversionTestKindAny, tests), true
}

// GetMatch returns what to emit for a call of `match`, or nil for any other node.
func (r *EmitResolver) GetMatch(node *ast.Node) *printer.Match {
	r.checkerMu.Lock()
	defer r.checkerMu.Unlock()
	file := ast.GetSourceFileOfNode(node)
	if !r.checker.static || file == nil || file.IsDeclarationFile {
		return nil
	}
	r.checker.getConversionsOfFile(file)
	return r.checker.matches[node]
}

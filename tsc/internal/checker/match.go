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
	// Which values fit depends on a type parameter.
	dependsOnVersion bool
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
	return c.isLibraryValue(node, "match")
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
	p := &conversionPlanner{c: c, match: node}
	arguments := node.Arguments()
	m := &matchCall{value: c.getRegularTypeOfLiteralType(c.getRegularTypeOfObjectLiteral(c.getTypeOfExpression(arguments[0])))}
	// After an error, the types that are left are unknown.
	isUnknown := m.value.flags&TypeFlagsAnyOrUnknown != 0
	m.failed = isUnknown
	rest := m.value
	// The annotated types of the earlier handlers.
	var earlier []*Type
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
				fit, literals := p.getFit(member, h.target, m.value)
				switch fit {
				case matchFitAlways:
					h.whole = append(h.whole, member)
					continue
				case matchFitLiterals:
					h.literals = append(h.literals, literals...)
				case matchFitContents, matchFitGeneric:
					h.dependsOnVersion = h.dependsOnVersion || fit == matchFitGeneric
					h.uncertain = append(h.uncertain, member)
					types := p.removeFitting(member, h.target)
					isSplit = isSplit || len(types) != 1 || types[0] != member
					left = append(left, types...)
					h.others = append(h.others, types...)
					continue
				case matchFitUnsupported:
					m.fail(parameter.Type(), diagnostics.Matching_a_value_of_type_0_against_type_1_is_not_supported_yet, c.TypeToString(member), c.TypeToString(h.target))
				}
				h.others = append(h.others, member)
				left = append(left, member)
				if fit != matchFitNever && fit != matchFitLiterals {
					// One error for each handler is enough.
					h.others = members
					break
				}
			}
			if len(h.whole) == 0 && len(h.literals) == 0 && len(h.uncertain) == 0 {
				if len(members) != 0 && !m.failed {
					m.fail(parameter.Type(), diagnostics.This_handler_can_never_be_reached_because_the_value_has_type_0_here_which_never_fits_type_1, c.TypeToString(rest), c.TypeToString(h.target))
				}
			} else if p.isTaken(members, h.target, earlier, m.value) {
				m.fail(parameter.Type(), diagnostics.This_handler_can_never_be_reached_because_the_earlier_handlers_cover_every_value)
			}
			earlier = append(earlier, h.target)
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
	if !isUnknown && !m.failed {
		// The types that are left only because the search for an answer was given up. The last handler for them gets the error.
		var undecided *matchHandler
		rest = c.filterType(rest, func(t *Type) bool {
			index := core.FindLastIndex(m.handlers, func(h *matchHandler) bool {
				return slices.Contains(h.uncertain, t) && p.getEndlessProblem(t, h.target) != nil
			})
			if index < 0 {
				return true
			}
			undecided = m.handlers[index]
			return false
		})
		if undecided != nil {
			problem := p.getEndlessProblem(undecided.received, undecided.target)
			m.fail(undecided.function.Parameters()[0], problem.message, problem.args...)
		}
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

// getFit decides which values of a type that isn't a union fit the type of a handler. The union is the type of the value.
func (p *conversionPlanner) getFit(member *Type, target *Type, union *Type) (matchFit, []*Type) {
	switch {
	case target.flags&TypeFlagsNever != 0:
		return matchFitNever, nil
	case member.flags&TypeFlagsVoid != 0 && someType(target, func(t *Type) bool { return t.flags&TypeFlagsUndefined != 0 }):
		return matchFitAlways, nil
	case isPrimitiveConversionType(member):
		target = p.withoutConvertedNumbers(member, target)
		if target.flags&TypeFlagsNever == 0 && p.convertsTo(member, target) && p.isPrimitiveConversion(member, target) {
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
			case t.flags&TypeFlagsTemplateLiteral != 0:
				if _, ok := p.c.getTemplatePattern(t); !ok {
					return matchFitUnsupported, nil
				}
				return matchFitContents, nil
			case t.flags&TypeFlagsLiteral == 0 || t.AsLiteralType().value == nil:
				return matchFitUnsupported, nil
			default:
				literals = append(literals, t)
			}
		}
		return core.IfElse(len(literals) == 0, matchFitNever, matchFitLiterals), literals
	}
	switch relation := p.relateFit(member, target); {
	case relation.never:
		return matchFitNever, nil
	case relation.always || len(p.removeFitting(member, target)) == 0:
		// Together, the members of the target can take every value, even if none of them does so alone.
		return matchFitAlways, nil
	}
	if p.mentionsTypeParameter(member) || p.mentionsTypeParameter(target) {
		if _, result := p.testFit([]fitSource{{t: member, union: union}}, target); result != fitResultTest {
			return matchFitGeneric, nil
		}
	}
	return matchFitContents, nil
}

// getEndlessProblem returns the problem that the parts of one of two types never end, or nil if they do.
func (p *conversionPlanner) getEndlessProblem(source *Type, target *Type) *versionProblem {
	isEndless := func(t *Type) bool {
		return p.searchParts(t, true /*functions*/, true /*limit*/, func(*Type) bool { return false })
	}
	if !isEndless(source) && !isEndless(target) {
		return nil
	}
	sourceName, targetName := p.c.getTypeNamesForErrorDisplay(source, target)
	return &versionProblem{message: diagnostics.Converting_type_0_to_type_1_needs_ever_larger_types, args: []any{sourceName, targetName}}
}

// mentionsTypeParameter is also true for a type whose parts never end, because one of them could mention a type parameter. To
// find out whether type arguments can change something, use mentionsAny.
func (p *conversionPlanner) mentionsTypeParameter(t *Type) bool {
	return p.searchParts(t, true /*functions*/, true /*limit*/, func(t *Type) bool { return t.flags&TypeFlagsUnion == 0 && p.isGeneric(t) })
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

// declaresAll reports whether a type is a record or nominal type that declares all of the given properties, and none of them
// as private.
func (p *conversionPlanner) declaresAll(t *Type, names []string) bool {
	t = p.constraintOf(t)
	return t.flags&TypeFlagsUnion == 0 && (p.kindOf(t) == valueKindRecord || p.kindOf(t) == valueKindNominal) && core.Every(names, func(name string) bool {
		prop := p.c.getPropertyOfType(t, name)
		return p.getTargetProperty(t, name) != nil && (prop == nil || getDeclarationModifierFlagsFromSymbol(prop)&ast.ModifierFlagsPrivate == 0)
	})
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
	parent := node.Parent
	isUse := c.isUseOfLibraryValue(node, "match") &&
		!(ast.IsCallExpression(parent) && parent.Expression() == node && (c.isMatchCall(parent) || len(parent.Arguments()) == 0))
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
	types := []*Type{m.value, result}
	for _, h := range m.handlers {
		types = append(types, h.target)
	}
	declared := w.getDeclaredType(node)
	// The types to which the results of the handlers are converted.
	results := core.Map(m.handlers, func(h *matchHandler) *Type {
		return w.getPartTarget(c.getReturnTypeOfSignature(c.getSignatureFromDeclaration(h.function)), result, declared)
	})
	match, failed, problem := c.getMatchOfCall(m, results)
	isOpen := problem != nil && problem.isOpen && w.dependsOnVersion(types...)
	if isOpen || problem == nil && w.dependsOnLabels(types...) {
		w.addStep(&versionStep{node: node, types: types, hasDefault: problem == nil, fallbackOf: match, run: func(env *versionEnv) versionResult {
			found, reason := c.getMatchInVersion(env, m, results)
			return versionResult{match: found, problem: reason}
		}})
	}
	if problem != nil {
		if !isOpen {
			c.error(failed, problem.message, problem.args...)
			c.setMatchReported(node)
		}
		return
	}
	if c.matches == nil {
		c.matches = make(map[*ast.Node]*printer.Match)
	}
	c.matches[node] = match
}

// setMatchReported records that there is an error which says why nothing can be emitted for a call of `match`.
func (c *Checker) setMatchReported(node *ast.Node) {
	if c.reportedMatches == nil {
		c.reportedMatches = make(map[*ast.Node]bool)
	}
	c.reportedMatches[node] = true
}

// getMatchOfCall returns what to emit for a call of `match` if this is the same for every type argument, or else the node to
// blame and the problem.
func (c *Checker) getMatchOfCall(m *matchCall, results []*Type) (*printer.Match, *ast.Node, *versionProblem) {
	match := &printer.Match{}
	for i, h := range m.handlers {
		p := &conversionPlanner{c: c}
		parameter := h.function.Parameters()[0]
		if h.dependsOnVersion {
			if problem := p.getEndlessProblem(h.received, h.target); problem != nil {
				problem.isOpen = true
				return nil, parameter, problem
			}
			return nil, parameter, &versionProblem{
				message: diagnostics.Matching_a_value_of_type_0_against_type_1_depends_on_a_type_parameter_which_is_not_supported_yet,
				args:    []any{c.TypeToString(h.received), c.TypeToString(h.target)}, isOpen: true,
			}
		}
		var test *printer.ConversionTest
		var ok bool
		if len(h.uncertain) == 0 {
			test, ok = p.getMatchTest(h, m.value)
		}
		if !ok {
			var result fitResult
			test, result = p.testFit([]fitSource{{t: h.received, union: m.value}}, h.target)
			ok = result == fitResultTest
		}
		if !ok {
			isOpen := c.couldContainTypeVariables(h.received) || c.couldContainTypeVariables(h.target)
			if problem := p.getEndlessProblem(h.received, h.target); problem != nil {
				problem.isOpen = isOpen
				return nil, parameter, problem
			}
			return nil, parameter, &versionProblem{
				message: diagnostics.Matching_a_value_of_type_0_against_type_1_is_not_supported_yet,
				args:    []any{c.TypeToString(c.getUnionType(append(append([]*Type{}, h.whole...), h.others...))), c.TypeToString(h.target)},
				isOpen:  isOpen,
			}
		}
		handler := printer.MatchHandler{Function: h.node, Test: test}
		argument := p.getResult(p.getFitPlan(h.source, h.target, m.value), h.source, h.target)
		if argument.problem != nil {
			return nil, parameter, argument.problem
		}
		handler.Argument = argument.conversion
		if returnType := c.getReturnTypeOfSignature(c.getSignatureFromDeclaration(h.function)); !c.isErrorType(returnType) && !c.isErrorType(results[i]) {
			converted := p.getResult(c.getConversionPlan(returnType, results[i], false /*open*/), returnType, results[i])
			if converted.problem != nil {
				return nil, h.function, converted.problem
			}
			handler.Result = converted.conversion
		}
		match.Handlers = append(match.Handlers, handler)
	}
	return match, nil, nil
}

// getMatchInVersion is getMatchOfCall for a call that depends on the type arguments.
func (c *Checker) getMatchInVersion(env *versionEnv, m *matchCall, results []*Type) (*printer.Match, *versionProblem) {
	match := &printer.Match{}
	value := env.fill(c, m.value)
	for i, h := range m.handlers {
		p := &conversionPlanner{c: c, env: env}
		received, target := env.fill(c, h.received), env.fill(c, h.target)
		handler := printer.MatchHandler{Function: h.node}
		test, fit := (&conversionPlanner{c: c}).testFit([]fitSource{{t: received, union: value}}, target)
		switch fit {
		case fitResultNever:
			if i < len(m.handlers)-1 || len(match.Handlers) != 0 {
				continue
			}
		case fitResultUnsupported:
			isOpen := c.couldContainTypeVariables(received) || c.couldContainTypeVariables(target)
			if problem := p.getEndlessProblem(received, target); problem != nil {
				problem.isOpen = isOpen
				return nil, problem
			}
			return nil, &versionProblem{diagnostics.Matching_a_value_of_type_0_against_type_1_is_not_supported_yet, []any{c.TypeToString(received), c.TypeToString(target)}, isOpen}
		}
		handler.Test = test
		argument := p.getResult(p.getFitPlanInVersion(h, value), received, target)
		if argument.problem != nil {
			return nil, argument.problem
		}
		handler.Argument = argument.conversion
		if returnType := c.getReturnTypeOfSignature(c.getSignatureFromDeclaration(h.function)); !c.isErrorType(returnType) && !c.isErrorType(results[i]) {
			converted := c.convertInVersion(env, returnType, results[i], returnType)
			if converted.problem != nil {
				return nil, converted.problem
			}
			handler.Result = converted.conversion
		}
		match.Handlers = append(match.Handlers, handler)
		if fit == fitResultAlways {
			// The later handlers are never reached.
			break
		}
	}
	// One of the handlers covers every value.
	match.Handlers[len(match.Handlers)-1].Test = nil
	return match, nil
}

// getFitPlanInVersion is getFitPlan for a handler whose types depend on type parameters. As in a conversion, the types before
// these are filled in choose the member of the handler's type if they can.
func (p *conversionPlanner) getFitPlanInVersion(h *matchHandler, value *Type) *conversionPlan {
	target := p.fill(h.target)
	env := p.env
	fit := func(source *Type) *conversionPlan {
		p.env = nil
		defer func() { p.env = env }()
		return p.buildFit(env.fill(p.c, source), target, value, target, false /*open*/)
	}
	var plan *conversionPlan
	if chosen := core.Filter(h.whole, func(t *Type) bool { return p.c.couldContainTypeVariables(t) }); h.target.flags&TypeFlagsUnion == 0 || h.source == h.target || len(chosen) == 0 {
		plan = fit(h.source)
	} else {
		key := conversionPlanKey{source: h.source, target: h.target, sourceUnion: value, targetUnion: target, tested: value, env: env}
		plan = p.plan(key, func(plan *conversionPlan) {
			plan.kind = conversionPlanKindUnion
			for _, member := range h.source.Distributed() {
				for _, filled := range p.fill(member).Distributed() {
					if filled.flags&TypeFlagsNever != 0 {
						continue
					}
					plan.members = append(plan.members, filled)
					// All values of a member can fit the target although its type doesn't convert to it, because a missing
					// property counts as `undefined`. Then the contents decide.
					match, isUndecided := (*Type)(nil), false
					if slices.Contains(chosen, member) {
						match, isUndecided = p.chooseInVersion(member, filled, h.target)
					}
					if match != nil || isUndecided {
						plan.elements = append(plan.elements, p.buildMemberInVersion(member, filled, h.target, target, value, target))
					} else {
						plan.elements = append(plan.elements, fit(filled))
					}
				}
			}
		})
	}
	p.finish()
	if !isNeeded(plan) {
		return nil
	}
	return plan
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

// GetMatch returns what to emit for a call of `match`, or nil for any other node, and after an error.
func (r *EmitResolver) GetMatch(node *ast.Node) *printer.Match {
	r.checkerMu.Lock()
	defer r.checkerMu.Unlock()
	file := ast.GetSourceFileOfNode(node)
	if !r.checker.static || file == nil || file.IsDeclarationFile {
		return nil
	}
	r.checker.getConversionsOfFile(file)
	match := r.checker.matches[node]
	if match == nil && !r.checker.reportedMatches[node] {
		// The call would be emitted as it is, but there is no `match` at runtime.
		if m := r.checker.getMatch(node); m != nil && !m.failed {
			panic("A call of match can't be emitted, but there is no error")
		}
	}
	return match
}

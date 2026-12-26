package checker

import (
	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
	"github.com/microsoft/TypeScript/tsc/internal/diagnostics"
	"github.com/microsoft/TypeScript/tsc/internal/printer"
)

// This file records the steps of generic functions (see versions.go), and plans their conversions once the type arguments are
// known.

// getSignatureOfGenericFunction returns the declared signature of a function.
func (c *Checker) getSignatureOfGenericFunction(function *ast.Node) *Signature {
	if ast.IsFunctionExpressionOrArrowFunction(function) {
		// It can get type parameters from the type that is expected.
		c.getTypeOfExpression(function)
	}
	return c.getSignatureFromDeclaration(function)
}

// getGenericFunction returns the record of a function with type parameters or of a file, or nil for any other node.
func (c *Checker) getGenericFunction(node *ast.Node) *genericFunction {
	if function, ok := c.genericFunctions[node]; ok {
		return function
	}
	var function *genericFunction
	if ast.IsSourceFile(node) {
		function = &genericFunction{node: node}
	} else if ast.IsFunctionLike(node) && node.Body() != nil {
		if parameters := c.getSignatureOfGenericFunction(node).TypeParameters(); len(parameters) != 0 {
			function = &genericFunction{node: node, parameters: parameters, isNamed: isNamedFunction(node)}
		}
	}
	if c.genericFunctions == nil {
		c.genericFunctions = make(map[*ast.Node]*genericFunction)
	}
	c.genericFunctions[node] = function
	return function
}

// isNamedFunction reports whether a function is declared as `function f() {}` or `const f = () => {}`.
func isNamedFunction(node *ast.Node) bool {
	if ast.IsFunctionDeclaration(node) {
		return node.Name() != nil
	}
	declaration := ast.WalkUpParenthesizedExpressions(node.Parent)
	return ast.IsFunctionExpressionOrArrowFunction(node) && ast.IsVariableDeclaration(declaration) && declaration.Type() == nil &&
		ast.IsIdentifier(declaration.Name()) && ast.IsVariableStatement(declaration.Parent.Parent)
}

// getNamedFunction returns the generic function that an expression refers to by its name, or nil.
func (c *Checker) getNamedFunction(node *ast.Node) *genericFunction {
	return c.getFunctionOfSymbol(c.getSymbolOfReference(node))
}

// getSymbolOfReference returns what a name in an expression refers to, or nil.
func (c *Checker) getSymbolOfReference(node *ast.Node) *ast.Symbol {
	var symbol *ast.Symbol
	switch {
	case ast.IsIdentifier(node):
		if ast.IsShorthandPropertyAssignment(node.Parent) && node.Parent.Name() == node {
			symbol = c.GetShorthandAssignmentValueSymbol(node.Parent)
		} else if ast.IsExpressionNode(node) && !ast.IsRightSideOfQualifiedNameOrPropertyAccess(node) {
			symbol = c.getResolvedSymbol(node)
		}
	case ast.IsPropertyAccessExpression(node):
		c.getTypeOfExpression(node)
		symbol = c.symbolNodeLinks.Get(node).resolvedSymbol
	}
	if symbol == nil || symbol == c.unknownSymbol {
		return nil
	}
	return c.skipAlias(symbol)
}

func (c *Checker) skipAlias(symbol *ast.Symbol) *ast.Symbol {
	if symbol.Flags()&ast.SymbolFlagsAlias != 0 {
		symbol = c.resolveAlias(symbol)
	}
	return c.getExportSymbolOfValueSymbolIfExported(symbol)
}

// getFunctionOfSymbol returns the generic function that a symbol stands for, or nil.
func (c *Checker) getFunctionOfSymbol(symbol *ast.Symbol) *genericFunction {
	if symbol == nil {
		return nil
	}
	symbol = c.skipAlias(symbol)
	declaration := symbol.ValueDeclaration()
	if declaration == nil {
		return nil
	}
	if ast.IsVariableDeclaration(declaration) && declaration.Initializer() != nil {
		declaration = ast.SkipParentheses(declaration.Initializer())
	}
	if !ast.IsFunctionLike(declaration) || declaration.Body() == nil || !isNamedFunction(declaration) || c.isInDefaultLibrary(declaration) {
		return nil
	}
	return c.getGenericFunction(declaration)
}

func (c *Checker) isInDefaultLibrary(node *ast.Node) bool {
	return c.program.IsSourceFileDefaultLibrary(ast.GetSourceFileOfNode(node).PathKey())
}

// getArgumentsOfUse returns the type arguments that a signature gives to a function, or nil if it is still generic.
func (c *Checker) getArgumentsOfUse(function *genericFunction, signature *Signature) []*Type {
	if signature == nil || signature.mapper == nil || len(signature.TypeParameters()) != 0 {
		return nil
	}
	return core.Map(function.parameters, func(t *Type) *Type { return c.instantiateType(t, signature.mapper) })
}

// visitUse records a use of a generic function.
func (w *conversionWalker) visitUse(node *ast.Node) {
	c := w.c
	if !ast.IsIdentifier(node) && !ast.IsPropertyAccessExpression(node) {
		return
	}
	target := c.getNamedFunction(node)
	if target == nil {
		w.visitModule(node)
		return
	}
	use := &functionUse{node: node, target: target}
	switch parent := ast.WalkUpParenthesizedExpressions(node.Parent); {
	case ast.IsCallExpression(parent) && ast.SkipParentheses(parent.Expression()) == node:
		use.arguments = c.getArgumentsOfUse(target, c.getResolvedSignature(parent, nil, CheckModeNormal))
	case ast.IsExpressionWithTypeArguments(parent):
		if signatures := c.getSignaturesOfType(w.typeOf(parent), SignatureKindCall); len(signatures) == 1 {
			use.arguments = c.getArgumentsOfUse(target, signatures[0])
		}
	case ast.IsExportAssignment(parent):
		// Other files refer to the function itself.
		return
	default:
		use.arguments = w.valueArguments[node]
	}
	// The checker has reported a type argument that it can't infer.
	use.reported = core.Some(use.arguments, func(t *Type) bool { return t.flags&TypeFlagsAnyOrUnknown != 0 })
	w.function.uses = append(w.function.uses, use)
}

// visitModule records the functions of a module that is used as a value, as in `const { show } = module`.
func (w *conversionWalker) visitModule(node *ast.Node) {
	c := w.c
	parent := ast.WalkUpParenthesizedExpressions(node.Parent)
	if ast.IsPropertyAccessExpression(parent) && ast.SkipParentheses(parent.Expression()) == node || ast.IsExportAssignment(parent) {
		return
	}
	seen := make(map[*ast.Symbol]bool)
	var visit func(module *ast.Symbol, prefix string)
	visit = func(module *ast.Symbol, prefix string) {
		if module == nil || module.Flags()&ast.SymbolFlagsValueModule == 0 || seen[module] {
			return
		}
		seen[module] = true
		for name, symbol := range c.getExportsOfModule(module).All() {
			if function := c.getFunctionOfSymbol(symbol); function != nil {
				w.function.uses = append(w.function.uses, &functionUse{node: node, target: function, member: prefix + name})
			} else {
				visit(c.skipAlias(symbol), prefix+name+".")
			}
		}
	}
	visit(c.getSymbolOfReference(node), "")
}

// getTypeOfValueUse returns the type that a generic function has if it is used as a value of a type that isn't generic, or
// nil for any other expression.
func (w *conversionWalker) getTypeOfValueUse(node *ast.Node, source *Type, target *Type) *Type {
	c := w.c
	inner := ast.SkipParentheses(node)
	function := c.getNamedFunction(inner)
	if function == nil {
		return nil
	}
	p := &conversionPlanner{c: c}
	signature := p.getSingleSignature(source)
	if signature == nil {
		return nil
	}
	if len(signature.TypeParameters()) != 0 {
		// The first function type decides, as in a conversion.
		index := core.FindIndex(target.Distributed(), func(t *Type) bool {
			return !p.isGeneric(t) && p.kindOf(t) == valueKindFunction && (c.isTypeAssignableTo(source, t) || c.isEndlessComparison(source, t))
		})
		if index < 0 || !c.isTypeAssignableTo(source, target.Distributed()[index]) {
			// If the first one is undecided, the conversion reports it.
			return nil
		}
		expected := p.getSingleSignature(target.Distributed()[index])
		if expected == nil || len(expected.TypeParameters()) != 0 {
			return nil
		}
		signature = c.instantiateSignatureInContextOf(signature, expected, nil /*inferenceContext*/, c.compareTypesAssignable)
	}
	arguments := c.getArgumentsOfUse(function, signature)
	if arguments == nil {
		return nil
	}
	if w.valueArguments == nil {
		w.valueArguments = make(map[*ast.Node][]*Type)
	}
	w.valueArguments[inner] = arguments
	return c.getOrCreateTypeFromSignature(signature)
}

// isOpenProblem reports whether something that can't be done only depends on a type parameter.
func isOpenProblem(message *diagnostics.Message) bool {
	return message == diagnostics.Converting_type_0_to_type_1_depends_on_a_type_parameter_which_is_not_supported_yet ||
		message == diagnostics.Matching_a_value_of_type_0_against_type_1_depends_on_a_type_parameter_which_is_not_supported_yet
}

// dependsOnVersion reports whether some type mentions a type parameter of the functions around the current expression.
func (w *conversionWalker) dependsOnVersion(types ...*Type) bool {
	parameters := w.getParametersInScope()
	return core.Some(types, func(t *Type) bool { return w.c.mentionsAny(t, parameters) })
}

// dependsOnLabels is dependsOnVersion for a conversion that is known, except for the labels of functions.
func (w *conversionWalker) dependsOnLabels(types ...*Type) bool {
	p := &conversionPlanner{c: w.c}
	return core.Some(types, func(t *Type) bool { return p.mayMentionLabels(t) }) && w.dependsOnVersion(types...)
}

func (w *conversionWalker) addStep(step *versionStep) {
	w.function.steps = append(w.function.steps, step)
}

// addConversionStep adds a step for a conversion, and returns what stands for it.
func (w *conversionWalker) addConversionStep(node *ast.Node, types []*Type, run func(env *versionEnv) versionResult) *versionStep {
	step := &versionStep{node: node, types: types, placeholder: &printer.Conversion{Kind: printer.ConversionKindVersion}, run: run}
	w.addStep(step)
	return step
}

// addResult records the conversion of an expression, or reports why there is none. If the type arguments of the functions around it
// can change that, it adds a step instead, which finds the result again for each version. The types are all those that the result
// depends on. The value can also be open, see conversionWalker. `match` and `===` add their own steps, whose results aren't conversions.
func (w *conversionWalker) addResult(node *ast.Node, types []*Type, open bool, result versionResult, run func(env *versionEnv) versionResult) {
	problem := result.problem
	if problem == nil && w.dependsOnLabels(types...) || problem != nil && problem.isOpen && (open || w.dependsOnVersion(types...)) {
		if open {
			types = append(types, w.getParametersInScope()...)
		}
		step := w.addConversionStep(node, types, run)
		step.hasDefault, step.fallback = problem == nil, result.conversion
		w.conversions[node] = append(w.conversions[node], step.placeholder)
		return
	}
	if problem != nil {
		diagnostic := w.c.error(node, problem.message, problem.args...)
		if problem.message == diagnostics.Type_0_cannot_be_converted_to_type_1_because_they_are_different_kinds_of_values {
			w.c.explainEmptyConstraint(diagnostic, node, types[1])
		}
	} else if result.conversion != nil {
		w.conversions[node] = append(w.conversions[node], result.conversion)
	}
}

// getResult returns the conversion for a plan as the result of a step.
func (p *conversionPlanner) getResult(plan *conversionPlan, source *Type, target *Type) versionResult {
	if plan == nil {
		return versionResult{}
	}
	if problem := p.getProblemOfLoss(plan); problem != nil {
		return versionResult{problem: problem}
	}
	conversion, failed := p.tryConversion(plan)
	if failed == nil {
		return versionResult{conversion: conversion}
	}
	if failed.problem == diagnostics.Type_0_cannot_be_converted_to_type_1_because_they_are_different_kinds_of_values {
		// Name the parts of the types that are to blame.
		source, target = failed.source, failed.target
	}
	sourceName, targetName := p.c.getTypeNamesForErrorDisplay(source, target)
	return versionResult{problem: &versionProblem{failed.problem, []any{sourceName, targetName}, isOpenProblem(failed.problem)}}
}

// convertInVersion converts a value whose type depends on type parameters.
func (c *Checker) convertInVersion(env *versionEnv, source *Type, target *Type, union *Type) versionResult {
	p := &conversionPlanner{c: c, env: env}
	filledSource, filledTarget := env.fill(c, source), env.fill(c, target)
	return p.getResult(p.getPlan(source, target, env.fill(c, union), false /*open*/), filledSource, filledTarget)
}

// convertActual converts the value of an expression whose type came from a constraint.
func (c *Checker) convertActual(env *versionEnv, node *ast.Node, target *Type) versionResult {
	finder := &actualTypeFinder{p: &conversionPlanner{c: c, ignoresLoss: true}, env: env}
	source, filled := finder.getType(node), env.fill(c, target)
	if finder.isOpen {
		return finder.p.getResult(finder.p.getPlan(source, filled, source, true /*open*/), source, filled)
	}
	if finder.failed || !c.isTypeAssignableTo(source, filled) {
		return versionResult{problem: &versionProblem{message: diagnostics.Converting_type_0_to_type_1_is_not_supported_yet, args: []any{c.TypeToString(source), c.TypeToString(filled)}}}
	}
	return finder.p.getResult(finder.p.getPlan(source, filled, source, false /*open*/), source, filled)
}

// convertOpenArgument converts an argument from the type that a constraint mentions to the type of the parameter.
func (c *Checker) convertOpenArgument(env *versionEnv, callee *ast.Node, index int, source *Type) versionResult {
	finder := &actualTypeFinder{p: &conversionPlanner{c: c, ignoresLoss: true}, env: env}
	source = env.fill(c, source)
	function := finder.getType(callee)
	if finder.p.isGeneric(function) {
		finder.isOpen = true
	}
	if signature := finder.p.getSingleSignature(c.GetNonNullableType(function)); !finder.isOpen && !finder.failed && signature != nil && len(signature.TypeParameters()) == 0 {
		target := c.tryGetTypeAtPosition(signature, index)
		if target == nil {
			// The function has fewer parameters.
			return versionResult{}
		}
		if c.isTypeAssignableTo(source, target) {
			return finder.p.getResult(finder.p.getPlan(source, target, source, false /*open*/), source, target)
		}
	}
	return versionResult{problem: &versionProblem{
		message: diagnostics.A_function_that_is_known_only_by_a_constraint_may_expect_a_type_with_fewer_properties_than_0_Calling_it_with_such_an_argument_is_not_supported_yet,
		args:    []any{c.TypeToString(source)}, isOpen: finder.isOpen,
	}}
}

// An actualTypeFinder finds the type of an expression with the type arguments filled in, also if the checker only knew a
// constraint.
type actualTypeFinder struct {
	p   *conversionPlanner
	env *versionEnv
	// The value was reached through a type parameter that is still open.
	isOpen bool
	// The type isn't known, or reading a function would need another label, because the union that it is read from is
	// ambiguous.
	failed bool
}

func (f *actualTypeFinder) getType(node *ast.Node) *Type {
	p, c := f.p, f.p.c
	node = ast.SkipParentheses(node)
	declared := c.getRegularTypeOfObjectLiteral(c.getTypeOfExpression(node))
	filled := f.env.fill(c, declared)
	if p.isGeneric(declared) {
		return filled
	}
	var actual *Type
	switch {
	case ast.IsPropertyAccessExpression(node):
		actual = f.getPart(f.getType(node.Expression()), func(*Type) partKey { return propertyKey(node.Name().Text()) })
	case (&conversionWalker{c: c}).hasGenericKey(node):
		// The value was converted to this type, see visitGenericRead.
		if actual = f.env.fill(c, (&conversionWalker{c: c}).getTypeOfGenericRead(node)); p.isGeneric(actual) {
			f.isOpen = true
			return filled
		}
	case ast.IsElementAccessExpression(node):
		index := c.getTypeOfExpression(node.AsElementAccessExpression().ArgumentExpression)
		if !isTypeUsableAsPropertyName(index) {
			f.failed = true
			return filled
		}
		actual = f.getPart(f.getType(node.Expression()), func(member *Type) partKey { return p.getKeyOfName(member, getPropertyNameFromType(index)) })
	case ast.IsCallExpression(node):
		var results []*Type
		for _, t := range c.GetNonNullableType(f.getType(node.Expression())).Distributed() {
			if p.isGeneric(t) {
				f.isOpen = true
				t = p.constraintOf(t)
			}
			signature := p.getSingleSignature(t)
			if signature == nil || len(signature.TypeParameters()) != 0 {
				f.failed = true
				return filled
			}
			results = append(results, c.getReturnTypeOfSignature(signature))
		}
		actual = c.getUnionType(results)
	case ast.IsIdentifier(node):
		if symbol := c.getResolvedSymbol(node); symbol != nil && symbol.ValueDeclaration() != nil {
			if t := c.getTypeOfSymbol(symbol); p.isGeneric(t) {
				// Where a property is read, the checker replaces the declared type T by its constraint.
				if actual = f.env.fill(c, t); p.isGeneric(actual) {
					f.isOpen = true
					return filled
				}
			} else {
				actual = f.getTypeOfVariable(symbol.ValueDeclaration())
			}
		}
	}
	if actual == nil || f.failed {
		return filled
	}
	if p.acceptsUndefined(declared) {
		// The parts that were found don't mention that a property or element can be missing.
		actual = c.getUnionType([]*Type{actual, c.undefinedType})
	}
	// Narrowing can have ruled out some members.
	if narrowed := c.filterType(actual, func(t *Type) bool { return c.isTypeAssignableTo(t, filled) || c.isEndlessComparison(t, filled) }); narrowed.flags&TypeFlagsNever == 0 {
		return narrowed
	}
	return actual
}

func (f *actualTypeFinder) getPart(object *Type, key func(member *Type) partKey) *Type {
	p := f.p
	var types []*Type
	for _, member := range p.c.GetNonNullableType(object).Distributed() {
		if p.isGeneric(member) {
			f.isOpen = true
		}
		for _, member := range p.constraintOf(member).Distributed() {
			if part := p.getPart(member, key(member)); part != nil {
				types = append(types, part)
			}
		}
	}
	if len(types) == 0 {
		return nil
	}
	f.failed = f.failed || core.CountWhere(types, p.holdsFunction) > 1
	return p.c.getUnionType(types)
}

// getTypeOfVariable is getType for a variable or parameter. It returns nil if the declared type is right.
func (f *actualTypeFinder) getTypeOfVariable(declaration *ast.Node) *Type {
	c := f.p.c
	if !ast.IsBindingElement(declaration) {
		return nil
	}
	if hasDotDotDotToken(declaration) || declaration.Initializer() != nil {
		f.failed = true
		return nil
	}
	pattern := declaration.Parent
	parent := pattern.Parent
	var object *Type
	if ast.IsBindingElement(parent) {
		object = f.getTypeOfVariable(parent)
	} else if parent.Type() == nil && parent.Initializer() != nil {
		object = f.getType(parent.Initializer())
	}
	if object == nil {
		if object = c.getTypeForBindingElementParent(parent, CheckModeNormal); object == nil {
			f.failed = true
			return nil
		}
		object = f.env.fill(c, object)
	}
	if ast.IsArrayBindingPattern(pattern) {
		if c.getSplitTexts(pattern) != nil {
			// The parts of a text don't depend on type parameters.
			return nil
		}
		index := core.FindIndex(pattern.Elements(), func(element *ast.Node) bool { return element == declaration })
		return f.getPart(object, func(member *Type) partKey {
			if isTupleType(member) {
				return elementKey(min(index, member.TargetTupleType().fixedLength))
			}
			return elementKey(0)
		})
	}
	name := c.getLiteralTypeFromPropertyName(declaration.PropertyNameOrName())
	if !isTypeUsableAsPropertyName(name) {
		f.failed = true
		return nil
	}
	return f.getPart(object, func(*Type) partKey { return propertyKey(getPropertyNameFromType(name)) })
}

func (p *conversionPlanner) fill(t *Type) *Type {
	return p.env.fill(p.c, t)
}

// buildFilled plans a conversion between types in which the type arguments are filled in.
func (p *conversionPlanner) buildFilled(source *Type, target *Type, sourceUnion *Type, targetUnion *Type) *conversionPlan {
	env := p.env
	p.env = nil
	defer func() { p.env = env }()
	return p.buildIn(source, target, sourceUnion, targetUnion, false /*open*/)
}

// buildInVersion is buildIn for types that depend on type parameters. The unions are filled in. The types before that decide
// which member of the target is chosen, and those after it to which member of the source a value belongs.
func (p *conversionPlanner) buildInVersion(source *Type, target *Type, sourceUnion *Type, targetUnion *Type) *conversionPlan {
	filledSource, filledTarget := p.fill(source), p.fill(target)
	if source == target {
		return p.buildFilled(filledSource, filledSource, sourceUnion, targetUnion)
	}
	type sourceMember struct{ generic, filled *Type }
	var members []sourceMember
	for _, member := range source.Distributed() {
		for _, filled := range p.fill(member).Distributed() {
			if filled.flags&TypeFlagsNever == 0 {
				members = append(members, sourceMember{member, filled})
			}
		}
	}
	build := func(member sourceMember) *conversionPlan {
		return p.buildMemberInVersion(member.generic, member.filled, target, filledTarget, sourceUnion, targetUnion)
	}
	switch len(members) {
	case 0:
		return nil
	case 1:
		return build(members[0])
	}
	key := conversionPlanKey{
		source: source, target: target, env: p.env,
		sourceUnion: p.getLabelledUnion(filledSource, sourceUnion), targetUnion: p.getLabelledUnion(filledTarget, targetUnion),
	}
	return p.plan(key, func(plan *conversionPlan) {
		plan.kind = conversionPlanKindUnion
		for _, member := range members {
			plan.members = append(plan.members, member.filled)
			plan.elements = append(plan.elements, build(member))
		}
	})
}

// chooseInVersion returns the member of the target that a member of the source converts to, going by the types before the type
// arguments are filled in. It returns nil if only the filled types decide. As in firstMatch, the answer can be undecided.
func (p *conversionPlanner) chooseInVersion(source *Type, filledSource *Type, target *Type) (chosen *Type, isUndecided bool) {
	c := p.c
	if targets := target.Distributed(); p.isGeneric(source) {
		// A value that has type T is unchanged, also if `match` ruled out some values of T.
		chosen = core.Find(targets, func(t *Type) bool {
			return t == source || t == p.getMatchedType(source) || c.isTypeIdenticalTo(t, source)
		})
		if chosen == nil {
			constraint := p.constraintOf(source)
			chosen, isUndecided = p.firstMatch(constraint, core.Filter(targets, func(t *Type) bool {
				return !p.isGeneric(t) && (constraint.flags|t.flags)&TypeFlagsAnyOrUnknown == 0
			}))
		}
	} else {
		chosen, isUndecided = p.firstMatch(source, targets)
	}
	if chosen == nil || !c.isTypeAssignableTo(filledSource, p.fill(chosen)) {
		return nil, isUndecided || chosen != nil && c.isEndlessComparison(filledSource, p.fill(chosen))
	}
	return chosen, false
}

func (p *conversionPlanner) buildMemberInVersion(source *Type, filledSource *Type, target *Type, filledTarget *Type, sourceUnion *Type, targetUnion *Type) *conversionPlan {
	c := p.c
	chosen, isUndecided := p.chooseInVersion(source, filledSource, target)
	if isUndecided {
		key := conversionPlanKey{source: source, target: target, env: p.env, sourceUnion: sourceUnion, targetUnion: targetUnion}
		return p.plan(key, func(plan *conversionPlan) { plan.fail(diagnostics.Converting_type_0_to_type_1_needs_ever_larger_types) })
	}
	if chosen == nil {
		return p.buildFilled(filledSource, filledTarget, sourceUnion, targetUnion)
	}
	filledChosen := p.fill(chosen)
	if p.isGeneric(source) || p.isGeneric(chosen) || isPrimitiveConversionType(source) || !c.couldContainTypeVariables(source) && !c.couldContainTypeVariables(chosen) {
		return p.buildFilled(filledSource, filledChosen, sourceUnion, targetUnion)
	}
	key := conversionPlanKey{
		source: source, target: chosen, env: p.env,
		sourceUnion: p.getLabelledUnion(filledSource, sourceUnion), targetUnion: p.getLabelledUnion(filledChosen, targetUnion),
	}
	return p.plan(key, func(plan *conversionPlan) {
		p.fillSingle(plan)
		if isOpenProblem(plan.problem) {
			element := p.buildFilled(filledSource, filledChosen, sourceUnion, targetUnion)
			*plan = conversionPlan{conversionPlanKey: key, label: -1, kind: conversionPlanKindChoice, elements: []*conversionPlan{element}}
		}
	})
}

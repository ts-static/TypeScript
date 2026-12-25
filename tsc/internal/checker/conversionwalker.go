package checker

import (
	"slices"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
	"github.com/microsoft/TypeScript/tsc/internal/diagnostics"
	"github.com/microsoft/TypeScript/tsc/internal/printer"
)

// A conversionWalker finds the expressions of a file that need a conversion. Its result relies on one
// invariant: apart from "open" expressions, the value of an expression has exactly the properties of the
// expression's type.
//
// An expression is open if its value was reached through the constraint of a type parameter. With
// `v: T extends { a: { x: number } }`, the type of `v.a` is `{ x: number }`, but the value can have further
// properties, which have to be dropped before it is used.
type conversionWalker struct {
	c           *Checker
	conversions fileConversions
	visit       ast.Visitor
	// Expressions that are only inspected, or converted together with an enclosing expression.
	skipped map[*ast.Node]bool
	// Expressions that were passed to convert.
	converted map[*ast.Node]bool
	// Conversions that were moved into a literal. They are carried out after those of the parts themselves.
	moved []movedConversion
	// Conversions that are carried out last.
	late []movedConversion
	// The function whose steps are recorded, see versions.go.
	function *genericFunction
	// The type arguments of generic functions that are used as values of a type that isn't generic.
	valueArguments map[*ast.Node][]*Type
	declared       declaredContext
	// If this isn't nil, the type arguments are known, and the types of all expressions are filled in.
	env *versionEnv
}

// A declaredContext adds declared types to the contextual types of the checker.
type declaredContext struct {
	// The signatures that generic calls would have if the declared type of their result decided about the type arguments.
	signatures map[*ast.Node]*Signature
	// The types of the arrays that are expected where one is spread in an array literal or call.
	spreads map[*ast.Node]*Type
}

// getPartial returns the type that is expected of a record that is spread in an object literal. It doesn't have to have all
// properties of the object.
func (d *declaredContext) getPartial(c *Checker, t *Type) *Type {
	return c.mapType(t, func(t *Type) *Type {
		if t.flags&TypeFlagsObject == 0 || c.isNominalType(t) || c.isArrayLikeType(t) || c.isGenericObjectType(t) {
			return t
		}
		members := ast.NewSymbolTable()
		for _, property := range c.getPropertiesOfType(t) {
			optional := c.newSymbol(ast.SymbolFlagsProperty|ast.SymbolFlagsOptional, property.Name())
			c.valueSymbolLinks.Get(optional).resolvedType = c.getOptionalType(c.getTypeOfSymbol(property), true /*isProperty*/)
			members.Set(property.Name(), optional)
		}
		return c.newAnonymousType(nil /*symbol*/, members, nil /*callSignatures*/, nil /*constructSignatures*/, c.getIndexInfosOfType(t))
	})
}

type movedConversion struct {
	node       *ast.Node
	conversion *printer.Conversion
}

func (w *conversionWalker) skip(node *ast.Node) {
	if w.skipped == nil {
		w.skipped = make(map[*ast.Node]bool)
	}
	w.skipped[node] = true
	switch node.Kind {
	case ast.KindParenthesizedExpression, ast.KindSatisfiesExpression, ast.KindNonNullExpression:
		w.skip(node.Expression())
	}
}

func (w *conversionWalker) typeOf(node *ast.Node) *Type {
	return w.env.fill(w.c, w.c.getRegularTypeOfObjectLiteral(w.c.getTypeOfExpression(node)))
}

// convert records the conversion of an expression's value to the expected type.
func (w *conversionWalker) convert(node *ast.Node, target *Type) {
	if target == nil || w.converted[node] {
		return
	}
	if w.converted == nil {
		w.converted = make(map[*ast.Node]bool)
	}
	w.converted[node] = true
	source, open := w.getSource(node)
	w.convertFrom(node, source, target, w.getLabelUnion(node), open)
	w.skip(node)
}

// convertFrom is convert for a value of a given type, whose functions have the labels of a given union.
func (w *conversionWalker) convertFrom(node *ast.Node, source *Type, target *Type, union *Type, open bool) {
	c := w.c
	if t := w.getTypeOfValueUse(node, source, target); t != nil {
		source, union = t, t
	}
	if c.isErrorType(source) || c.isErrorType(target) || !c.isTypeAssignableTo(source, target) {
		// The checker has reported this.
		return
	}
	plan := (&conversionPlanner{c: c}).getPlan(source, target, union, open)
	if plan != nil && !open && plan.onlyConvertsNumbers() {
		w.convertNumbers(node, plan, source, target)
		return
	}
	conversion, failed := (*printer.Conversion)(nil), (*conversionPlan)(nil)
	if plan != nil {
		conversion, failed = (&conversionPlanner{c: c}).tryConversion(plan)
	}
	types := []*Type{source, target, union}
	if failed == nil && w.dependsOnLabels(types...) || failed != nil && isOpenProblem(failed.problem) && (open || w.dependsOnVersion(types...)) {
		step := w.addConversionStep(node, types, func(env *versionEnv) versionResult {
			if open {
				return c.convertActual(env, node, target)
			}
			return c.convertInVersion(env, source, target, union)
		})
		if open {
			step.types = append(step.types, w.getParametersInScope()...)
		}
		step.hasDefault, step.fallback = failed == nil, conversion
		w.conversions[node] = append(w.conversions[node], step.placeholder)
		return
	}
	if conversion := w.getConversion(node, plan, source, target); conversion != nil {
		w.conversions[node] = append(w.conversions[node], conversion)
	}
}

// getParametersInScope returns the type parameters of all functions around the current expression.
func (w *conversionWalker) getParametersInScope() []*Type {
	var types []*Type
	for function := w.function; function != nil; function = function.outer {
		types = append(types, function.parameters...)
	}
	return types
}

// convertNumbers carries out a plan that only turns literals into `double` or `decimal`. It does so at the literals where they
// are written, so that `{ x: 3 }` is emitted unchanged instead of being copied.
func (w *conversionWalker) convertNumbers(node *ast.Node, plan *conversionPlan, source *Type, target *Type) {
	c := w.c
	plan = skipChoices(plan)
	if plan == nil {
		return
	}
	// A read with a key that isn't known can also find a known key, whose type can be a literal.
	valueType, _ := w.getSource(node)
	t := c.getRegularTypeOfLiteralType(valueType)
	becomesDecimal := plan.some(make(map[*conversionPlan]bool), func(plan *conversionPlan) bool { return plan.kind == conversionPlanKindDecimal })
	converted := TypeFlagsBigIntLike | core.IfElse(becomesDecimal, TypeFlagsNumberLike, 0)
	if everyType(t, func(t *Type) bool { return isPrimitiveConversionType(t) && t.flags&converted == 0 }) {
		return
	}
	if plan.kind == conversionPlanKindUnion {
		if index := slices.IndexFunc(plan.members, func(member *Type) bool { return c.isTypeIdenticalTo(c.getRegularTypeOfLiteralType(member), t) }); index >= 0 {
			w.convertNumbers(node, plan.elements[index], source, target)
			return
		}
	}
	switch node.Kind {
	case ast.KindParenthesizedExpression, ast.KindSatisfiesExpression:
		w.convertNumbers(node.Expression(), plan, source, target)
		return
	case ast.KindConditionalExpression:
		w.convertNumbers(node.AsConditionalExpression().WhenTrue, plan, source, target)
		w.convertNumbers(node.AsConditionalExpression().WhenFalse, plan, source, target)
		return
	case ast.KindBinaryExpression:
		binary := node.AsBinaryExpression()
		if binary.OperatorToken.Kind == ast.KindQuestionQuestionToken {
			if left, _ := w.getSource(binary.Left); !c.maybeTypeOfKind(left, converted|TypeFlagsObject) {
				w.convertNumbers(binary.Right, plan, source, target)
				return
			}
		}
	case ast.KindObjectLiteralExpression:
		if (plan.kind == conversionPlanKindRecord || plan.kind == conversionPlanKindDictionary) && core.Every(node.Properties(), func(property *ast.Node) bool {
			return (ast.IsPropertyAssignment(property) || ast.IsMethodDeclaration(property)) && !ast.IsComputedPropertyName(property.Name())
		}) {
			for _, property := range node.Properties() {
				name := ast.GetPropertyNameForPropertyNameNode(property.Name())
				if index := slices.IndexFunc(plan.properties, func(p conversionPlanProperty) bool { return p.name == name }); index >= 0 && ast.IsPropertyAssignment(property) {
					w.convertNumbers(property.Initializer(), plan.properties[index].plan, source, target)
				}
			}
			return
		}
	case ast.KindArrayLiteralExpression:
		if plan.kind == conversionPlanKindArray && !core.Some(node.Elements(), func(element *ast.Node) bool { return ast.IsSpreadElement(element) }) {
			for i, element := range node.Elements() {
				if ast.IsOmittedExpression(element) {
					continue
				}
				elementPlan := plan.rest
				if i < len(plan.elements) {
					elementPlan = plan.elements[i]
				}
				w.convertNumbers(element, elementPlan, source, target)
			}
			return
		}
	}
	if conversion := w.getConversion(node, plan, source, target); conversion != nil {
		w.moved = append(w.moved, movedConversion{node: node, conversion: conversion})
	}
}

// getConversion returns the conversion for a plan, or nil if there is none or it was reported as impossible.
func (w *conversionWalker) getConversion(node *ast.Node, plan *conversionPlan, source *Type, target *Type) *printer.Conversion {
	if plan == nil {
		return nil
	}
	c := w.c
	// An error names the types that the program mentions, not a part of them.
	result := (&conversionPlanner{c: c}).getResult(plan, source, target)
	if result.problem != nil {
		c.error(node, result.problem.message, result.problem.args...)
		return nil
	}
	return result.conversion
}

// getSource returns the type of an expression's value, and whether it is open.
func (w *conversionWalker) getSource(node *ast.Node) (*Type, bool) {
	t := w.typeOf(node)
	inner := ast.SkipParentheses(node)
	if ast.IsElementAccessExpression(inner) {
		if actual := w.getIndexedType(inner); actual != nil {
			return w.c.getUnionType([]*Type{t, actual}), w.isOpen(inner)
		}
	}
	return t, w.isOpen(node)
}

// getIndexedType returns the types of the declared properties that an access through an index signature can
// also reach, or nil. They may have more properties than the type of the index signature.
func (w *conversionWalker) getIndexedType(node *ast.Node) *Type {
	c := w.c
	indexType := c.getTypeOfExpression(node.AsElementAccessExpression().ArgumentExpression)
	if everyType(indexType, isTypeUsableAsPropertyName) {
		return nil
	}
	objectType := c.GetNonNullableType(w.typeOf(node.Expression()))
	var types []*Type
	for _, t := range objectType.Distributed() {
		if t.flags&TypeFlagsObject == 0 || c.isArrayOrTupleType(t) || c.isGenericObjectType(t) {
			continue
		}
		info := c.getApplicableIndexInfo(t, indexType)
		if info == nil {
			continue
		}
		for _, prop := range c.getPropertiesOfType(t) {
			if c.getApplicableIndexInfoForName(t, prop.Name()) != nil {
				types = append(types, c.removeMissingType(c.getTypeOfSymbol(prop), prop.Flags()&ast.SymbolFlagsOptional != 0))
			}
		}
	}
	if len(types) == 0 {
		return nil
	}
	return c.getUnionType(types)
}

func (w *conversionWalker) isGeneric(t *Type) bool {
	return (&conversionPlanner{c: w.c}).isGeneric(t)
}

func (w *conversionWalker) isOpen(node *ast.Node) bool {
	c := w.c
	switch node.Kind {
	case ast.KindParenthesizedExpression, ast.KindSatisfiesExpression, ast.KindNonNullExpression, ast.KindAsExpression:
		return w.isOpen(node.Expression())
	case ast.KindIdentifier:
		// While narrowing, the checker can replace the declared type T by its constraint.
		symbol := c.getResolvedSymbol(node)
		return symbol != nil && symbol != c.unknownSymbol && symbol != c.undefinedSymbol &&
			(w.isGeneric(c.getTypeOfSymbol(symbol)) || w.isOpenBinding(symbol.ValueDeclaration()))
	case ast.KindPropertyAccessExpression, ast.KindElementAccessExpression:
		if w.isOpenReceiver(node.Expression()) {
			return true
		}
		symbol := c.symbolNodeLinks.Get(node).resolvedSymbol
		return symbol != nil && symbol != c.unknownSymbol && w.isGeneric(c.getTypeOfSymbol(symbol))
	case ast.KindCallExpression:
		return !ast.IsImportCall(node) && w.isOpenReceiver(node.Expression())
	}
	return false
}

// isOpenBinding reports whether a variable was destructured from a value whose type depends on a type
// parameter. Like the type of a property access, the type of the variable then comes from the constraint.
func (w *conversionWalker) isOpenBinding(declaration *ast.Node) bool {
	for declaration != nil && ast.IsBindingElement(declaration) {
		parent := declaration.Parent.Parent
		if t := w.c.getTypeForBindingElementParent(parent, CheckModeNormal); t != nil && w.isGeneric(t) {
			return true
		}
		declaration = parent
	}
	return false
}

func (w *conversionWalker) isOpenReceiver(node *ast.Node) bool {
	return w.isOpen(node) || w.isGeneric(w.c.getTypeOfExpression(node))
}

func (w *conversionWalker) visitNode(node *ast.Node) bool {
	if isStaticTypeNode(node) || ast.IsInterfaceDeclaration(node) || ast.IsTypeAliasDeclaration(node) ||
		ast.IsImportDeclaration(node) || ast.IsExportDeclaration(node) || ast.HasSyntacticModifier(node, ast.ModifierFlagsAmbient) {
		return false
	}
	if function := w.enterFunction(node); function != nil {
		outer := w.function
		w.function = function
		defer func() { w.function = outer }()
	}
	w.visitExpected(node)
	w.visitUse(node)
	if ast.IsAccessExpression(node) {
		w.visitNumbersOfAccess(node)
		w.visitMethodOfAccess(node)
		if !ast.IsAssignmentTarget(node) && !ast.IsDeleteExpression(ast.WalkUpParenthesizedExpressions(node.Parent)) {
			w.visitInheritedOfAccess(node)
		}
	}
	if ast.IsExpression(node) && !w.skipped[node] {
		w.close(node)
	}
	return node.ForEachChild(w.visit)
}

// enterFunction returns the record of a node that is a generic function, or nil.
func (w *conversionWalker) enterFunction(node *ast.Node) *genericFunction {
	if !ast.IsFunctionLike(node) || node.Body() == nil {
		return nil
	}
	function := w.c.getGenericFunction(node)
	if function != nil {
		function.outer = w.function
		w.function.inner = append(w.function.inner, function)
	}
	return function
}

// visitNumbersOfAccess converts the index and the `length` of an array or string, which are plain numbers in JavaScript.
func (w *conversionWalker) visitNumbersOfAccess(node *ast.Node) {
	c := w.c
	objectType := c.getApparentType(c.GetNonNullableType(w.typeOf(node.Expression())))
	if c.isErrorType(objectType) {
		return
	}
	isIndexable := func(t *Type) bool { return c.isIndexable(c.getApparentType(t)) }
	name, hasOtherKeys := "", false
	if ast.IsPropertyAccessExpression(node) {
		name = node.Name().Text()
	} else {
		argument := node.AsElementAccessExpression().ArgumentExpression
		indexType := c.getTypeOfExpression(argument)
		if c.maybeTypeOfKindConsideringBaseConstraint(indexType, TypeFlagsBigIntLike) {
			w.conversions[argument] = append(w.conversions[argument], &printer.Conversion{Kind: printer.ConversionKindDouble})
		}
		isLength := func(t *Type) bool { return t.flags&TypeFlagsStringLiteral != 0 && getStringLiteralValue(t) == "length" }
		if keys := c.getBaseConstraintOrType(indexType); someType(keys, isLength) {
			name = "length"
			hasOtherKeys = !everyType(keys, isLength)
		}
	}
	if name != "length" || !someType(objectType, isIndexable) {
		return
	}
	if hasOtherKeys || !everyType(objectType, isIndexable) {
		c.error(node, diagnostics.The_length_of_an_array_or_string_cannot_be_destructured_or_used_as_a_property_of_an_object_when_option_static_is_enabled_Read_it_with_length)
		return
	}
	conversion := &printer.Conversion{Kind: printer.ConversionKindBigInt}
	if ast.IsOptionalChain(node) {
		conversion = &printer.Conversion{Kind: printer.ConversionKindUnion, Cases: []printer.ConversionCase{
			{Test: &printer.ConversionTest{Kind: printer.ConversionTestKindUndefined}},
			{Conversion: conversion},
		}}
	}
	// Other conversions of the node expect a `bigint`.
	w.conversions[node] = append([]*printer.Conversion{conversion}, w.conversions[node]...)
}

// close drops the undeclared properties of an open value where no type is expected.
func (w *conversionWalker) close(node *ast.Node) {
	switch node.Kind {
	case ast.KindParenthesizedExpression, ast.KindSatisfiesExpression, ast.KindNonNullExpression:
		// Only the outermost expression is converted.
		w.skip(node)
	case ast.KindIdentifier:
		if !ast.IsShorthandPropertyAssignment(node.Parent) && !ast.IsExpressionNode(node) || ast.IsRightSideOfQualifiedNameOrPropertyAccess(node) {
			return
		}
	default:
		if !ast.IsAccessExpression(node) && !ast.IsCallExpression(node) {
			return
		}
	}
	source, open := w.getSource(node)
	target := w.typeOf(node)
	if union := w.getLabelUnion(node); open || source != target || union != target {
		w.convertFrom(node, source, target, union, open)
	}
}

// visitExpected handles the places where a value meets an expected type.
func (w *conversionWalker) visitExpected(node *ast.Node) {
	c := w.c
	switch node.Kind {
	case ast.KindVariableDeclaration:
		if initializer := node.Initializer(); initializer != nil {
			switch {
			case node.Type() != nil:
				w.convert(initializer, c.getTypeFromTypeNode(node.Type()))
			case ast.IsIdentifier(node.Name()):
				// Widening can also remove properties.
				w.convert(initializer, c.getTypeOfSymbol(c.getSymbolOfDeclaration(node)))
			}
			if ast.IsBindingPattern(node.Name()) {
				getReader := func(w *conversionWalker) *valueReader { return w.getPatternReader(node.Name()) }
				if node.Type() != nil {
					w.read(initializer, func(w *conversionWalker) (*Type, *Type, *valueReader) {
						t := w.env.fill(c, c.getTypeFromTypeNode(node.Type()))
						return t, t, getReader(w)
					})
				} else {
					w.readExpression(initializer, getReader)
				}
			}
		}
	case ast.KindParameter:
		if initializer := node.Initializer(); initializer != nil {
			if node.Type() != nil {
				w.convert(initializer, c.getTypeFromTypeNode(node.Type()))
			} else if t := c.getTypeOfSymbol(c.getSymbolOfDeclaration(node)); ast.IsIdentifier(node.Name()) {
				w.convert(initializer, t)
			}
		}
		if ast.IsBindingPattern(node.Name()) {
			if t := c.getTypeForBindingElementParent(node, CheckModeNormal); t != nil {
				w.read(node, func(w *conversionWalker) (*Type, *Type, *valueReader) {
					filled := w.env.fill(c, t)
					return filled, filled, w.getPatternReader(node.Name())
				})
			}
		}
	case ast.KindPropertyDeclaration:
		if initializer := node.Initializer(); initializer != nil {
			w.convert(initializer, c.getTypeOfSymbol(c.getSymbolOfDeclaration(node)))
		}
	case ast.KindBindingElement:
		w.checkComputedPattern(node)
		if initializer := node.Initializer(); initializer != nil {
			if ast.IsIdentifier(node.Name()) {
				w.convert(initializer, c.getTypeOfSymbol(c.getSymbolOfDeclaration(node)))
			} else {
				w.readExpression(initializer, func(w *conversionWalker) *valueReader { return w.getPatternReader(node.Name()) })
			}
		}
	case ast.KindSpreadAssignment:
		w.readExpression(node.Expression(), func(w *conversionWalker) *valueReader { return w.getSpreadReader(node) })
	case ast.KindReturnStatement:
		if node.Expression() != nil {
			w.convertResult(node.Expression(), ast.GetContainingFunction(node))
		}
	case ast.KindArrowFunction:
		if !ast.IsBlock(node.Body()) {
			w.convertResult(node.Body(), node)
		}
	case ast.KindArrayLiteralExpression:
		w.visitArrayLiteral(node)
	case ast.KindObjectLiteralExpression:
		w.visitDictionaryLiteral(node)
	case ast.KindCallExpression, ast.KindNewExpression:
		w.visitCall(node)
	case ast.KindConditionalExpression:
		conditional := node.AsConditionalExpression()
		w.skip(conditional.Condition)
		w.convert(conditional.WhenTrue, w.getOperandTarget(node, w.typeOf(conditional.WhenTrue)))
		w.convert(conditional.WhenFalse, w.getOperandTarget(node, w.typeOf(conditional.WhenFalse)))
	case ast.KindBinaryExpression:
		w.visitBinary(node)
	case ast.KindPropertyAccessExpression, ast.KindElementAccessExpression:
		w.skip(node.Expression())
		w.read(node.Expression(), func(w *conversionWalker) (*Type, *Type, *valueReader) {
			_, reader := w.getAccess(node)
			if reader == nil {
				reader = &valueReader{}
			}
			return w.typeOf(node.Expression()), w.getLabelUnion(node.Expression()), reader
		})
	case ast.KindExpressionWithTypeArguments:
		for _, signature := range c.getSignaturesOfType(w.typeOf(node), SignatureKindCall) {
			w.checkTypeArguments(node, signature)
		}
	case ast.KindExpressionStatement, ast.KindIfStatement, ast.KindTypeOfExpression:
		// These only look at the value.
		w.skip(node.Expression())
	case ast.KindPrefixUnaryExpression:
		w.skip(node.AsPrefixUnaryExpression().Operand)
	case ast.KindForOfStatement:
		expression := node.Expression()
		// The type of the elements comes from the constraint, if there is one.
		if t := w.typeOf(expression); w.isGeneric(t) {
			if constraint := c.getBaseConstraintOfType(t); constraint != nil {
				w.convertFrom(expression, constraint, constraint, constraint, true /*open*/)
				w.skip(expression)
				if getReader := w.getElementsReader(node); getReader != nil {
					w.bindMethods(expression, constraint, getReader(w))
				}
			}
		} else {
			w.readElements(node)
		}
	}
}

// checkComputedPattern reports `const { [k]: x } = d` if the value would have to be converted when `k` is a known key of the
// dictionary. An access such as `d[k]` does that, see getIndexedType.
func (w *conversionWalker) checkComputedPattern(element *ast.Node) {
	c := w.c
	name := element.PropertyName()
	if name == nil || !ast.IsComputedPropertyName(name) || everyType(c.getTypeOfExpression(name.Expression()), isTypeUsableAsPropertyName) {
		return
	}
	t := c.getTypeForBindingElementParent(element.Parent.Parent, CheckModeNormal)
	if t == nil {
		return
	}
	for _, member := range w.env.fill(c, t).Distributed() {
		if !c.isDictionary(member) {
			continue
		}
		for _, prop := range c.getPropertiesOfType(member) {
			info := c.getApplicableIndexInfoForName(member, prop.Name())
			if info != nil && c.getConversionPlan(c.getTypeOfSymbol(prop), info.valueType, false /*open*/) != nil {
				c.error(element, diagnostics.Converting_type_0_to_type_1_is_not_supported_yet, c.TypeToString(c.getTypeOfSymbol(prop)), c.TypeToString(info.valueType))
				return
			}
		}
	}
}

func (w *conversionWalker) convertResult(expression *ast.Node, function *ast.Node) {
	if function == nil || ast.GetFunctionFlags(function)&^ast.FunctionFlagsNormal != 0 {
		return
	}
	returnType := w.c.getReturnTypeOfSignature(w.c.getSignatureFromDeclaration(function))
	w.convert(expression, w.getPartTarget(w.typeOf(expression), returnType, w.getDeclaredType(expression)))
}

func (w *conversionWalker) visitArrayLiteral(node *ast.Node) {
	c := w.c
	w.visitSpreads(node)
	t := w.typeOf(node)
	if !c.isArrayType(t) {
		// Each element of a tuple keeps its own type, unless it can be at the place of another one.
		w.checkMovedElements(node, t)
		return
	}
	elementType, declared := c.getElementTypeOfArrayType(t), w.getDeclaredElementType(node)
	for _, element := range node.Elements() {
		switch {
		case ast.IsSpreadElement(element):
			if t := w.typeOf(element.Expression()); c.isArrayLikeType(t) {
				w.convert(element.Expression(), c.createArrayType(w.getPartTarget(c.getIndexTypeOfType(t, c.numberType), elementType, declared)))
			}
		case !ast.IsOmittedExpression(element):
			w.convert(element, w.getPartTarget(w.typeOf(element), elementType, declared))
		}
	}
}

// checkMovedElements reports functions that would need another label because a spread moves them to a place with other types.
func (w *conversionWalker) checkMovedElements(node *ast.Node, literalType *Type) {
	c := w.c
	p := &conversionPlanner{c: c}
	if !isTupleType(literalType) || !p.mayMentionLabels(literalType) || ast.IsAssignmentTarget(node) || !core.Some(node.Elements(), ast.IsSpreadElement) {
		return
	}
	var parts []*Type
	addTuple := func(t *Type) {
		infos := t.TargetTupleType().elementInfos
		for i, part := range c.getElementTypes(t) {
			parts = append(parts, c.removeMissingType(part, infos[i].flags&ElementFlagsOptional != 0))
		}
	}
	for _, element := range node.Elements() {
		if !ast.IsSpreadElement(element) {
			parts = append(parts, w.typeOf(element))
			continue
		}
		for _, t := range w.typeOf(element.Expression()).Distributed() {
			if isTupleType(t) {
				addTuple(t)
			} else if c.isArrayType(t) {
				parts = append(parts, c.getElementTypeOfArrayType(t))
			}
		}
	}
	infos := literalType.TargetTupleType().elementInfos
	for i, joined := range c.getElementTypes(literalType) {
		joined = c.removeMissingType(joined, infos[i].flags&ElementFlagsOptional != 0)
		if !p.mayMentionLabels(joined) || core.Some(parts, func(part *Type) bool { return part == joined || c.isTypeIdenticalTo(part, joined) }) {
			continue
		}
		if w.dependsOnLabels(joined) || core.Some(parts, func(part *Type) bool {
			return p.holdsFunction(part) && c.isTypeAssignableTo(part, joined) && !p.haveSameLabels(part, part, joined)
		}) {
			c.error(node, diagnostics.Converting_type_0_to_type_1_is_not_supported_yet, c.TypeToString(literalType), c.TypeToString(joined))
			return
		}
	}
}

// visitDictionaryLiteral gives the functions in an object literal with a computed key or the spread of a dictionary the labels of
// the union of all entries. Nothing else changes, because the type of each entry is a member of this union. Spreads are read by
// getSpreadReader, unless their labels depend on a type parameter.
func (w *conversionWalker) visitDictionaryLiteral(node *ast.Node) {
	c := w.c
	literalType := w.typeOf(node)
	if ast.IsAssignmentTarget(node) || !someType(literalType, c.isDictionary) {
		return
	}
	dependsOnLabels := w.dependsOnLabels(literalType)
	fail := func(errorNode *ast.Node, t *Type) {
		c.error(errorNode, diagnostics.Converting_type_0_to_type_1_is_not_supported_yet, c.TypeToString(t), c.TypeToString(literalType))
	}
	// Returns the type to which an entry has to be converted, which is its own if nothing changes.
	getTarget := func(property *ast.Node, t *Type) *Type {
		p := &conversionPlanner{c: c}
		if !p.holdsFunction(t) {
			return t
		}
		key := partKey{isRest: true}
		if name := c.getLiteralTypeFromPropertyName(property.Name()); isTypeUsableAsPropertyName(name) {
			key = propertyKey(getPropertyNameFromType(name))
		}
		if dependsOnLabels && c.isDictionary(literalType) {
			return p.getPart(literalType, key)
		}
		reader := w.getMovedReader(literalType, key, t)
		if reader.failed || dependsOnLabels {
			fail(property.Name(), t)
			return t
		}
		return core.OrElse(reader.union, t)
	}
	for _, property := range node.Properties() {
		switch property.Kind {
		case ast.KindPropertyAssignment, ast.KindShorthandPropertyAssignment:
			value := property.Name()
			if ast.IsPropertyAssignment(property) {
				value = property.Initializer()
			}
			t := w.typeOf(value)
			if target := getTarget(property, t); target != t {
				w.convert(value, target)
			}
		case ast.KindMethodDeclaration:
			if t := w.env.fill(c, c.getTypeOfSymbol(c.getSymbolOfDeclaration(property))); getTarget(property, t) != t {
				fail(property.Name(), t)
			}
		case ast.KindSpreadAssignment:
			if !dependsOnLabels {
				continue
			}
			t := w.typeOf(property.Expression())
			if !c.isDictionary(literalType) {
				fail(property, t)
				continue
			}
			w.convert(property.Expression(), c.mapType(t, func(t *Type) *Type {
				if isPrimitiveConversionType(t) {
					return t
				}
				// The spread doesn't have the known keys of the other parts.
				members := ast.NewSymbolTable()
				for _, prop := range c.getPropertiesOfType(literalType) {
					if own := c.getPropertyOfType(t, prop.Name()); own != nil && own.Flags()&ast.SymbolFlagsOptional == 0 && c.isTypeAssignableTo(c.getTypeOfSymbol(own), c.getTypeOfSymbol(prop)) {
						members.Set(prop.Name(), prop)
					}
				}
				return c.newAnonymousType(node.Symbol(), members, nil, nil, c.getIndexInfosOfType(literalType))
			}))
		}
	}
}

// visitSpreads finds the types that are expected of the arrays that are spread in an array literal.
func (w *conversionWalker) visitSpreads(node *ast.Node) {
	c := w.c
	elements := node.Elements()
	first := slices.IndexFunc(elements, ast.IsSpreadElement)
	if first < 0 {
		return
	}
	expected := w.getDeclaredArrayType(node)
	if expected == nil {
		return
	}
	for i, element := range elements {
		if !ast.IsSpreadElement(element) {
			continue
		}
		w.setDeclaredSpread(element, c.mapType(expected, func(t *Type) *Type {
			switch {
			case !isTupleType(t):
				return c.createArrayType(c.getIndexTypeOfType(t, c.numberType))
			case i == first && i == len(elements)-1 && i <= t.TargetTupleType().fixedLength:
				return c.sliceTupleType(t, i, 0 /*endSkipCount*/)
			}
			// It isn't known which elements of the tuple these are.
			return nil
		}))
	}
}

func (w *conversionWalker) setDeclaredSpread(spread *ast.Node, t *Type) {
	if t == nil {
		return
	}
	if w.declared.spreads == nil {
		w.declared.spreads = make(map[*ast.Node]*Type)
	}
	w.declared.spreads[spread] = t
}

// getPartTarget returns the type to which a value is converted first if it reaches its declared type only through an inferred
// one. It can be an element of an array literal, an operand such as a branch of a conditional expression, a result of a function
// or handler, or an argument of a generic function. This is the inferred type, but if that is a union of the types of several parts, its order comes from the parts. An earlier member can turn a literal into another number than the declared type
// does: `1` would become a `double` in `const xs: (bigint | double)[] = [1.0, 1]`. Then the result is the member that keeps the
// literal, or that turns it into the declared number. The declared type is nil if there is none.
func (w *conversionWalker) getPartTarget(source *Type, inferred *Type, declared *Type) *Type {
	c := w.c
	if source == nil || declared == nil || !c.isTypeAssignableTo(source, declared) || !c.isTypeAssignableTo(source, inferred) {
		return inferred
	}
	p := &conversionPlanner{c: c}
	declaredPlan := p.getPlan(source, declared, source, false /*open*/)
	becomesDeclared := func(target *Type) bool {
		return convertsSameNumbers(p.getPlan(source, target, source, false /*open*/), declaredPlan, make(map[[2]*conversionPlan]bool))
	}
	if becomesDeclared(inferred) {
		return inferred
	}
	members := inferred.Distributed()
	if everyType(source, func(t *Type) bool { return slices.Contains(members, t) }) {
		// The conversion of the whole expression does the rest.
		return p.getLabelledUnion(source, inferred)
	}
	// The union doesn't contain a literal next to a type such as `bigint`.
	for _, member := range members {
		if c.isTypeAssignableTo(source, member) && becomesDeclared(member) {
			return p.getLabelledUnion(member, inferred)
		}
	}
	// A type such as `1[]` isn't a member next to `(1.0 | 1)[]`, but its values belong to that.
	if plan := p.getPlan(source, inferred, source, false /*open*/); plan != nil && plan.onlyConvertsNumbers() && c.isTypeStrictSubtypeOf(source, inferred) {
		return source
	}
	return inferred
}

// getOperandTarget is getPartTarget for an operand whose value can become the value of the whole expression.
func (w *conversionWalker) getOperandTarget(node *ast.Node, source *Type) *Type {
	return w.getPartTarget(source, w.typeOf(node), w.getDeclaredType(node))
}

// getDeclaredType returns the type that the context of an expression expects, or nil.
func (w *conversionWalker) getDeclaredType(node *ast.Node) *Type {
	c := w.c
	parent := ast.WalkUpParenthesizedExpressions(node.Parent)
	if ast.IsBinaryExpression(parent) && parent.AsBinaryExpression().OperatorToken.Kind == ast.KindQuestionQuestionToken &&
		ast.SkipParentheses(parent.AsBinaryExpression().Right) == ast.SkipParentheses(node) {
		// The contextual type can be the type of the left side, which isn't declared for the right one.
		return w.getDeclaredType(parent)
	}
	contextualType := w.withDeclaredContext(func() *Type { return c.getContextualType(node, ContextFlagsSkipBindingPatterns) })
	if contextualType == nil || c.isPrintable(contextualType) || contextualType.flags&TypeFlagsAnyOrUnknown != 0 {
		// `console.log(b ? 1.5 : 2)` prints what a variable with this value holds.
		return nil
	}
	declared := w.env.fill(c, contextualType)
	if !c.isTypeAssignableTo(w.typeOf(node), declared) {
		// This is also the type of a left side, for a part of the right one.
		return nil
	}
	return declared
}

// withDeclaredContext finds a contextual type with the help of the declared types that the walker has found so far.
func (w *conversionWalker) withDeclaredContext(getContextualType func() *Type) *Type {
	c := w.c
	outer := c.declaredContext
	defer func() { c.declaredContext = outer }()
	c.declaredContext = &w.declared
	return getContextualType()
}

// getDeclaredSignature returns the signature that a generic call would have if the declared type of its result decided about the
// type arguments, or nil. In `const x: bigint | double = same(b ? 1.0 : 1)`, the type argument is `1.0 | 1`, but the declared
// type of the argument is `bigint | double`.
func (w *conversionWalker) getDeclaredSignature(node *ast.Node, signature *Signature) *Signature {
	c := w.c
	if signature.target == nil || signature.mapper == nil || len(signature.target.TypeParameters()) == 0 || len(node.TypeArguments()) != 0 {
		return nil
	}
	declared := w.getDeclaredType(node)
	if declared == nil {
		return nil
	}
	parameters := signature.target.TypeParameters()
	context := c.newInferenceContext(parameters, signature.target, InferenceFlagsNone, nil /*compareTypes*/)
	c.inferTypes(context.inferences, declared, c.getReturnTypeOfSignature(signature.target), InferencePriorityReturnType, false /*contravariant*/)
	changed := false
	arguments := make([]*Type, len(parameters))
	for i, parameter := range parameters {
		arguments[i] = c.instantiateType(parameter, signature.mapper)
		if !hasInferenceCandidates(context.inferences[i]) {
			continue
		}
		if t := c.getInferredType(context, i); t != arguments[i] {
			arguments[i] = t
			changed = true
		}
	}
	if !changed {
		return nil
	}
	return c.getSignatureInstantiation(signature.target, arguments, false /*isJavaScript*/, nil /*inferredTypeParameters*/)
}

// getDeclaredElementType returns the type that the context of an array literal expects of its elements, or nil.
func (w *conversionWalker) getDeclaredElementType(array *ast.Node) *Type {
	c := w.c
	declared := w.getDeclaredArrayType(array)
	if declared == nil {
		return nil
	}
	return c.mapType(declared, func(t *Type) *Type { return c.getIndexTypeOfType(t, c.numberType) })
}

// getDeclaredArrayType returns the types of arrays and tuples that the context of an array literal expects, or nil.
func (w *conversionWalker) getDeclaredArrayType(array *ast.Node) *Type {
	c := w.c
	if c.isPrintable(c.getContextualType(array, ContextFlagsNone)) {
		// `console.log([1.5, 2])` prints what a variable with this value holds.
		return nil
	}
	contextualType := w.withDeclaredContext(func() *Type { return c.getApparentTypeOfContextualType(array, ContextFlagsNone) })
	if contextualType == nil {
		return nil
	}
	return w.env.fill(c, c.mapType(contextualType, func(t *Type) *Type {
		if !c.isArrayLikeType(t) {
			return nil
		}
		return t
	}))
}

func (w *conversionWalker) visitBinary(node *ast.Node) {
	c := w.c
	binary := node.AsBinaryExpression()
	switch binary.OperatorToken.Kind {
	case ast.KindQuestionQuestionToken:
		// The left side is also inspected, so its other members have to remain.
		left := w.typeOf(binary.Left)
		others := c.filterType(left, isPrimitiveConversionType)
		// Only these values of the left side can become the result.
		kept := c.GetNonNullableType(left)
		w.convert(binary.Left, c.getUnionType([]*Type{w.getOperandTarget(node, kept), others}))
		w.convert(binary.Right, w.getOperandTarget(node, w.typeOf(binary.Right)))
	case ast.KindEqualsToken:
		if !ast.IsArrayLiteralExpression(binary.Left) && !ast.IsObjectLiteralExpression(binary.Left) {
			w.skip(binary.Left)
			w.convert(binary.Right, w.typeOf(binary.Left))
		}
	default:
		left, right := c.getTypeOfExpression(binary.Left), c.getTypeOfExpression(binary.Right)
		switch operator := binary.OperatorToken.Kind; {
		case isArithmeticOperator(operator) && c.hasDoubleOperands(operator, left, right):
			w.convert(binary.Left, c.numberType)
			w.convert(binary.Right, c.numberType)
		case operator == ast.KindEqualsEqualsEqualsToken || operator == ast.KindExclamationEqualsEqualsToken:
			if compared := c.getComparedType(left, right); compared != left {
				w.convert(binary.Left, compared)
			}
			if compared := c.getComparedType(right, left); compared != right {
				w.convert(binary.Right, compared)
			}
			for _, operand := range []*ast.Node{binary.Left, binary.Right} {
				if source, open := w.getSource(operand); !open && source != w.typeOf(operand) {
					// The comparison relies on the type of the operand, not on that of a known key which it can find.
					w.convert(operand, w.typeOf(operand))
				}
			}
			result := c.getEqualityOfNode(node)
			if result.isOpen {
				w.addEqualityStep(node)
			}
			if result.isOpen || result.output != nil {
				// The runtime compares all properties, so undeclared ones have to be dropped.
				return
			}
		}
		// Other operators only look at their operands, but a comma returns the right one.
		w.skip(binary.Left)
		if binary.OperatorToken.Kind != ast.KindCommaToken {
			w.skip(binary.Right)
		}
	}
}

func (w *conversionWalker) visitCall(node *ast.Node) {
	if ast.IsImportCall(node) {
		// `import` and `import.defer` have no type.
		return
	}
	c := w.c
	callee := node.Expression()
	w.skip(callee)
	if m := c.getMatch(node); m != nil {
		w.visitMatch(node, m)
		return
	}
	signature := c.getResolvedSignature(node, nil, CheckModeNormal)
	if signature == nil || signature == c.unknownSignature || signature == c.resolvingSignature {
		return
	}
	w.checkTypeArguments(callee, signature)
	open := w.isOpenReceiver(callee)
	if composite := signature.getComposite(); composite != nil && composite.isUnion && !open {
		w.convertCallee(callee, signature)
	}

	targets := w.getArgumentTargets(node, signature)
	var declaredTargets []*Type
	if !open {
		if declared := w.getDeclaredSignature(node, signature); declared != nil {
			if w.declared.signatures == nil {
				w.declared.signatures = make(map[*ast.Node]*Signature)
			}
			w.declared.signatures[node] = declared
			declaredTargets = w.getArgumentTargets(node, declared)
		}
	}
	for i, argument := range node.Arguments() {
		target, expected := targets[i], targets[i]
		if declaredTargets != nil {
			expected = declaredTargets[i]
		}
		index := i
		if ast.IsSpreadElement(argument) {
			w.setDeclaredSpread(argument, expected)
			argument, index = argument.Expression(), -1
		}
		if target != nil && declaredTargets != nil {
			target = w.getPartTarget(w.typeOf(argument), target, expected)
		}
		w.convertArgument(argument, target, callee, index, open)
	}
}

// getArgumentTargets returns the type that a signature expects of each argument of a call, or of the array that is spread. It is
// nil if there is none.
func (w *conversionWalker) getArgumentTargets(node *ast.Node, signature *Signature) []*Type {
	c := w.c
	// The number of arguments before the current one, or -1 after a spread of unknown length.
	position := 0
	arguments := node.Arguments()
	targets := make([]*Type, len(arguments))
	for i, argument := range arguments {
		if !ast.IsSpreadElement(argument) {
			if position >= 0 {
				targets[i] = c.tryGetTypeAtPosition(signature, position)
				position++
			} else {
				targets[i] = w.getRestElementType(signature)
			}
			continue
		}
		t := w.typeOf(argument.Expression())
		switch {
		case position >= 0 && isTupleType(t) && t.TargetTupleType().combinedFlags&ElementFlagsVariable == 0:
			length := t.TargetTupleType().fixedLength
			types := make([]*Type, 0, length)
			for j := range length {
				if elementType := c.tryGetTypeAtPosition(signature, position+j); elementType != nil {
					types = append(types, elementType)
				}
			}
			if len(types) == length {
				targets[i] = c.createTupleTypeEx(types, t.TargetTupleType().elementInfos, false)
			}
			position += length
		case position >= 0 && i == len(arguments)-1:
			targets[i] = c.getRestTypeAtPosition(signature, position, false)
			position = -1
		default:
			if elementType := w.getRestElementType(signature); elementType != nil {
				targets[i] = c.createArrayType(elementType)
			}
			position = -1
		}
	}
	return targets
}

func (w *conversionWalker) getRestElementType(signature *Signature) *Type {
	if restType := w.c.getEffectiveRestType(signature); restType != nil {
		return w.c.getIndexedAccessType(restType, w.c.numberType)
	}
	return nil
}

// convertArgument converts an argument to a parameter's type. The function that is called can accept a type
// with fewer properties if it is known only by a constraint. The argument is then converted twice, first to the type that the
// constraint mentions. The index is -1 for a spread.
func (w *conversionWalker) convertArgument(argument *ast.Node, target *Type, callee *ast.Node, index int, open bool) {
	if target == nil {
		return
	}
	c := w.c
	planner := &conversionPlanner{c: c}
	if open && planner.hasProperties(target) {
		if index >= 0 && core.Every(callee.Parent.Arguments()[:index], func(argument *ast.Node) bool { return !ast.IsSpreadElement(argument) }) {
			w.convert(argument, target)
			step := w.addConversionStep(argument, w.getParametersInScope(), func(env *versionEnv) versionResult {
				return c.convertOpenArgument(env, callee, index, target)
			})
			w.late = append(w.late, movedConversion{node: argument, conversion: step.placeholder})
			return
		}
		c.error(argument, diagnostics.A_function_that_is_known_only_by_a_constraint_may_expect_a_type_with_fewer_properties_than_0_Calling_it_with_such_an_argument_is_not_supported_yet, c.TypeToString(target))
		w.skip(argument)
		return
	}
	w.convert(argument, target)
}

// GetConversions returns the conversions that apply to the result of an expression, or to the argument for a parameter
// that is a pattern, in the order in which they are carried out.
func (r *EmitResolver) GetConversions(node *ast.Node) []*printer.Conversion {
	r.checkerMu.Lock()
	defer r.checkerMu.Unlock()
	file := ast.GetSourceFileOfNode(node)
	if !r.checker.static || file == nil || file.IsDeclarationFile {
		return nil
	}
	return r.checker.getConversionsOfFile(file)[node]
}

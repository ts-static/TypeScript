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
	return w.c.getRegularTypeOfObjectLiteral(w.c.getTypeOfExpression(node))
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
	if c.isErrorType(source) || c.isErrorType(target) || !c.isTypeAssignableTo(source, target) {
		// The checker has reported this.
		return
	}
	plan := (&conversionPlanner{c: c}).getPlan(source, target, union, open)
	if plan != nil && !open && plan.onlyConvertsNumbers() {
		w.convertNumbers(node, plan, source, target)
		return
	}
	if conversion := w.getConversion(node, plan, source, target); conversion != nil {
		w.conversions[node] = append(w.conversions[node], conversion)
	}
}

// convertNumbers carries out a plan that only turns literals into `double` or `decimal`. It does so at the literals where they
// are written, so that `{ x: 3 }` is emitted unchanged instead of being copied.
func (w *conversionWalker) convertNumbers(node *ast.Node, plan *conversionPlan, source *Type, target *Type) {
	c := w.c
	plan = skipChoices(plan)
	if plan == nil {
		return
	}
	t := c.getRegularTypeOfLiteralType(w.typeOf(node))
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
		if (binary.OperatorToken.Kind == ast.KindQuestionQuestionToken || binary.OperatorToken.Kind == ast.KindBarBarToken) &&
			!c.maybeTypeOfKind(w.typeOf(binary.Left), converted|TypeFlagsObject) {
			w.convertNumbers(binary.Right, plan, source, target)
			return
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
		if plan.kind == conversionPlanKindArray && !core.Some(node.Elements(), func(element *ast.Node) bool { return ast.IsSpreadElement(element) || ast.IsOmittedExpression(element) }) {
			for i, element := range node.Elements() {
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
	reported := false
	planner := &conversionPlanner{c: c}
	conversion := planner.getConversion(plan, make(map[*conversionPlan]bool), func(plan *conversionPlan) {
		if !reported {
			reported = true
			if plan.problem != diagnostics.Type_0_cannot_be_converted_to_type_1_because_they_are_different_kinds_of_values {
				// Name the types that the program mentions, not a part of them.
				c.error(node, plan.problem, c.TypeToString(source), c.TypeToString(target))
				return
			}
			c.error(node, plan.problem, c.TypeToString(plan.source), c.TypeToString(plan.target))
		}
	})
	if reported {
		return nil
	}
	return conversion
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
	if ast.IsTypeNode(node) || ast.IsInterfaceDeclaration(node) || ast.IsTypeAliasDeclaration(node) ||
		ast.IsImportDeclaration(node) || ast.IsExportDeclaration(node) || ast.HasSyntacticModifier(node, ast.ModifierFlagsAmbient) {
		return false
	}
	w.visitExpected(node)
	if ast.IsAccessExpression(node) {
		w.visitNumbersOfAccess(node)
	}
	if ast.IsExpression(node) && !w.skipped[node] {
		w.close(node)
	}
	return node.ForEachChild(w.visit)
}

// visitNumbersOfAccess converts the index and the `length` of an array or string, which are plain numbers in JavaScript.
func (w *conversionWalker) visitNumbersOfAccess(node *ast.Node) {
	c := w.c
	objectType := c.getApparentType(c.GetNonNullableType(w.typeOf(node.Expression())))
	if c.isErrorType(objectType) {
		return
	}
	isIndexable := func(t *Type) bool { return c.isIndexable(c.getApparentType(t)) }
	name := ""
	if ast.IsPropertyAccessExpression(node) {
		name = node.Name().Text()
	} else {
		argument := node.AsElementAccessExpression().ArgumentExpression
		indexType := c.getTypeOfExpression(argument)
		if c.maybeTypeOfKindConsideringBaseConstraint(indexType, TypeFlagsBigIntLike) {
			w.conversions[argument] = append(w.conversions[argument], &printer.Conversion{Kind: printer.ConversionKindDouble})
		}
		if indexType.flags&TypeFlagsStringLiteral != 0 {
			name = getStringLiteralValue(indexType)
		}
	}
	if name != "length" || !someType(objectType, isIndexable) {
		return
	}
	if !everyType(objectType, isIndexable) {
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
				reader := w.getPatternReader(node.Name())
				if node.Type() != nil {
					t := c.getTypeFromTypeNode(node.Type())
					w.read(initializer, t, t, reader)
				} else {
					w.readExpression(initializer, reader)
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
				w.read(node, t, t, w.getPatternReader(node.Name()))
			}
		}
	case ast.KindBindingElement:
		if initializer := node.Initializer(); initializer != nil {
			if ast.IsIdentifier(node.Name()) {
				w.convert(initializer, c.getTypeOfSymbol(c.getSymbolOfDeclaration(node)))
			} else {
				w.readExpression(initializer, w.getPatternReader(node.Name()))
			}
		}
	case ast.KindSpreadAssignment:
		w.readExpression(node.Expression(), w.getSpreadReader(node))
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
	case ast.KindCallExpression, ast.KindNewExpression:
		w.visitCall(node)
	case ast.KindConditionalExpression:
		conditional := node.AsConditionalExpression()
		w.skip(conditional.Condition)
		t := w.typeOf(node)
		w.convert(conditional.WhenTrue, t)
		w.convert(conditional.WhenFalse, t)
	case ast.KindBinaryExpression:
		w.visitBinary(node)
	case ast.KindPropertyAccessExpression, ast.KindElementAccessExpression:
		w.skip(node.Expression())
		if _, reader := w.getAccess(node); reader != nil {
			w.read(node.Expression(), w.typeOf(node.Expression()), w.getLabelUnion(node.Expression()), reader)
		}
	case ast.KindExpressionWithTypeArguments:
		w.checkTypeArguments(node, c.getSignaturesOfType(w.typeOf(node), SignatureKindCall))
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
			}
		} else {
			w.readElements(node)
		}
	}
}

func (w *conversionWalker) convertResult(expression *ast.Node, function *ast.Node) {
	if function == nil || ast.GetFunctionFlags(function)&^ast.FunctionFlagsNormal != 0 {
		return
	}
	w.convert(expression, w.c.getReturnTypeOfSignature(w.c.getSignatureFromDeclaration(function)))
}

func (w *conversionWalker) visitArrayLiteral(node *ast.Node) {
	c := w.c
	t := w.typeOf(node)
	if !c.isArrayType(t) {
		// Each element of a tuple keeps its own type.
		return
	}
	elementType := c.getElementTypeOfArrayType(t)
	for _, element := range node.Elements() {
		switch {
		case ast.IsSpreadElement(element):
			if c.isArrayLikeType(w.typeOf(element.Expression())) {
				w.convert(element.Expression(), c.createArrayType(elementType))
			}
		case !ast.IsOmittedExpression(element):
			w.convert(element, elementType)
		}
	}
}

func (w *conversionWalker) visitBinary(node *ast.Node) {
	c := w.c
	binary := node.AsBinaryExpression()
	switch binary.OperatorToken.Kind {
	case ast.KindQuestionQuestionToken, ast.KindBarBarToken:
		// The left side is also inspected, so its other members have to remain.
		t := w.typeOf(node)
		left := w.typeOf(binary.Left)
		others := c.filterType(left, isPrimitiveConversionType)
		w.convert(binary.Left, c.getUnionType([]*Type{t, others}))
		w.convert(binary.Right, t)
	case ast.KindAmpersandAmpersandToken:
		w.convert(binary.Right, w.typeOf(node))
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
	w.checkTypeArguments(callee, []*Signature{signature})
	open := w.isOpenReceiver(callee)
	if composite := signature.getComposite(); composite != nil && composite.isUnion && !open {
		w.convertCallee(callee, signature)
	}

	// The number of arguments before the current one, or -1 after a spread of unknown length.
	position := 0
	arguments := node.Arguments()
	for i, argument := range arguments {
		if !ast.IsSpreadElement(argument) {
			var target *Type
			if position >= 0 {
				target = c.tryGetTypeAtPosition(signature, position)
				position++
			} else {
				target = w.getRestElementType(signature)
			}
			w.convertArgument(argument, target, open)
			continue
		}
		expression := argument.Expression()
		t := w.typeOf(expression)
		var target *Type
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
				target = c.createTupleTypeEx(types, t.TargetTupleType().elementInfos, false)
			}
			position += length
		case position >= 0 && i == len(arguments)-1:
			target = c.getRestTypeAtPosition(signature, position, false)
			position = -1
		default:
			if elementType := w.getRestElementType(signature); elementType != nil {
				target = c.createArrayType(elementType)
			}
			position = -1
		}
		w.convertArgument(expression, target, open)
	}
}

func (w *conversionWalker) getRestElementType(signature *Signature) *Type {
	if restType := w.c.getEffectiveRestType(signature); restType != nil {
		return w.c.getIndexedAccessType(restType, w.c.numberType)
	}
	return nil
}

// convertArgument converts an argument to a parameter's type. The function that is called can accept a type
// with fewer properties if it is known only by a constraint.
func (w *conversionWalker) convertArgument(argument *ast.Node, target *Type, open bool) {
	if target == nil {
		return
	}
	c := w.c
	planner := &conversionPlanner{c: c}
	if open && planner.hasProperties(target) {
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

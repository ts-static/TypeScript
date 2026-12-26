package checker

import (
	"strings"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
	"github.com/microsoft/TypeScript/tsc/internal/diagnostics"
	"github.com/microsoft/TypeScript/tsc/internal/scanner"
)

// A staticRules walker reports the features of TypeScript that ts-static doesn't have. The library is exempt.
//
// Some rules are elsewhere: `this` and `arguments` are reported where the checker resolves them, comments such
// as `@ts-ignore` in compiler/program.go, and values that can't be used as `{}` in conversions.go.
type staticRules struct {
	c    *Checker
	file *ast.SourceFile
	// The types that containsAny has already looked at.
	searchedTypes map[*Type]bool
	// The number of times that `any` or `unknown` was reported, or left to another file.
	explained int
}

// checkStaticRules runs after everything else in the file was checked, because some rules only apply where
// there is no other error.
func (c *Checker) checkStaticRules(file *ast.SourceFile) {
	r := &staticRules{c: c, file: file, searchedTypes: make(map[*Type]bool)}
	file.AsNode().ForEachChild(r.checkNode)
	if !r.hasErrorIn(file.AsNode()) {
		// An error can cause further expressions to have type `any`, so this only looks for an `any` or
		// `unknown` that nothing else has explained.
		file.AsNode().ForEachChild(r.checkForAny)
	}
}

func (r *staticRules) reportToken(pos int, message *diagnostics.Message, args ...any) {
	r.c.addDiagnostic(ast.NewDiagnostic(r.file, scanner.GetRangeOfTokenAtPosition(r.file, pos), message, args...))
}

// removed reports a feature at the first token of a node.
func (r *staticRules) removed(node *ast.Node, name string) {
	r.reportToken(node.Pos(), diagnostics.X_0_cannot_be_used_when_option_static_is_enabled, name)
}

// replaced reports a feature at the first token of a node, and suggests another one.
func (r *staticRules) replaced(node *ast.Node, name string, replacement string) {
	r.reportToken(node.Pos(), diagnostics.X_0_cannot_be_used_when_option_static_is_enabled_Use_1_instead, name, replacement)
}

func (r *staticRules) hasErrorIn(node *ast.Node) bool {
	return core.Some(r.c.diagnostics.GetDiagnosticsForFile(r.file), func(d *ast.Diagnostic) bool {
		return d.Category() == diagnostics.CategoryError && d.Pos() >= node.Pos() && d.Pos() < max(node.End(), node.Pos()+1)
	})
}

// checkNode reports removed features in a node and its children.
func (r *staticRules) checkNode(node *ast.Node) bool {
	c := r.c
	if modifiers := node.Modifiers(); modifiers != nil {
		for _, modifier := range modifiers.Nodes {
			switch modifier.Kind {
			case ast.KindDeclareKeyword:
				r.removed(modifier, "declare")
				return false
			case ast.KindAsyncKeyword:
				r.removed(modifier, "async")
			case ast.KindAbstractKeyword:
				r.removed(modifier, "abstract")
			case ast.KindProtectedKeyword:
				r.replaced(modifier, "protected", "private")
			case ast.KindOverrideKeyword:
				r.removed(modifier, "override")
			case ast.KindAccessorKeyword:
				r.removed(modifier, "accessor")
			case ast.KindDecorator:
				r.removed(modifier, "@")
			}
		}
	}
	if data := node.BodyData(); data != nil && data.AsteriskToken != nil {
		c.error(data.AsteriskToken, diagnostics.Generators_cannot_be_used_when_option_static_is_enabled)
	}

	switch node.Kind {
	case ast.KindClassDeclaration, ast.KindClassExpression:
		if !r.checkClass(node) {
			return false
		}
	// One error is enough for these, whatever they contain.
	case ast.KindEnumDeclaration:
		r.reportKeyword(node, "enum")
		return false
	case ast.KindModuleDeclaration:
		r.reportKeyword(node, "namespace")
		return false

	case ast.KindGetAccessor:
		r.reportKeyword(node, "get")
	case ast.KindSetAccessor:
		r.reportKeyword(node, "set")
	case ast.KindFunctionDeclaration, ast.KindMethodSignature, ast.KindCallSignature:
		r.checkOverloads(node)
	case ast.KindInterfaceDeclaration:
		// What it contains is still checked, because it stays the same in a `type`.
		r.replaceKeyword(node, "interface", "type")

	case ast.KindVariableDeclarationList:
		if flags := node.Flags & ast.NodeFlagsBlockScoped; flags != ast.NodeFlagsConst {
			name := "using"
			switch flags {
			case ast.NodeFlagsLet:
				name = "let"
			case ast.NodeFlagsNone:
				name = "var"
			}
			r.replaced(node, name, "const")
		}
	case ast.KindWhileStatement:
		r.removed(node, "while")
	case ast.KindDoStatement:
		r.removed(node, "do")
	case ast.KindForStatement:
		r.replaced(node, "for (;;)", "for...of")
	case ast.KindForInStatement:
		r.replaced(node, "for...in", "for...of")
	case ast.KindForOfStatement:
		if modifier := node.AsForInOrOfStatement().AwaitModifier; modifier != nil {
			r.removed(modifier, "await")
		}
		if initializer := node.Initializer(); !ast.IsVariableDeclarationList(initializer) {
			r.checkAssignment(initializer, initializer)
		}
	case ast.KindSwitchStatement:
		r.removed(node, "switch")
	case ast.KindReturnStatement:
		if node.Expression() != nil && ast.IsConstructorDeclaration(ast.GetContainingFunction(node)) {
			c.error(node, diagnostics.A_constructor_cannot_return_a_value_when_option_static_is_enabled)
		}
	case ast.KindTryStatement:
		r.removed(node, "try")

	case ast.KindIfStatement:
		r.checkCondition(node.Expression())
	case ast.KindConditionalExpression:
		r.checkCondition(node.AsConditionalExpression().Condition)
	case ast.KindBinaryExpression:
		r.checkOperator(node)
	case ast.KindPrefixUnaryExpression:
		switch expression := node.AsPrefixUnaryExpression(); expression.Operator {
		case ast.KindPlusPlusToken, ast.KindMinusMinusToken:
			r.checkAssignment(expression.Operand, node)
		case ast.KindExclamationToken:
			r.checkCondition(expression.Operand)
		}
	case ast.KindPostfixUnaryExpression:
		r.checkAssignment(node.AsPostfixUnaryExpression().Operand, node)
	case ast.KindDeleteExpression:
		r.removed(node, "delete")
	case ast.KindTypeOfExpression:
		r.replaced(node, "typeof", "match")
	case ast.KindAsExpression:
		if !ast.IsConstAssertion(node) {
			r.checkAssertion(node)
		}
	case ast.KindTypeAssertionExpression, ast.KindNonNullExpression:
		r.checkAssertion(node)
	case ast.KindAwaitExpression:
		r.removed(node, "await")
	case ast.KindMetaProperty:
		if node.AsMetaProperty().KeywordToken == ast.KindNewKeyword {
			// It has the type of the function, but is undefined in a call.
			r.removed(node, "new.target")
		} else if node.Name().Text() == "meta" {
			r.removed(node, "import.meta")
		}
	case ast.KindRegularExpressionLiteral:
		c.error(node, diagnostics.Regular_expressions_cannot_be_used_when_option_static_is_enabled)
	case ast.KindTaggedTemplateExpression:
		c.error(node, diagnostics.Tagged_templates_cannot_be_used_when_option_static_is_enabled)
	case ast.KindCallExpression, ast.KindNewExpression, ast.KindJsxOpeningElement, ast.KindJsxSelfClosingElement:
		if !ast.IsCallExpression(node) || c.isMatchCall(node) || !c.isLibraryMatch(node.Expression()) {
			r.checkCall(node)
		}
		r.checkMatch(node)
	case ast.KindIdentifier:
		r.checkMatch(node)
		// It leads to the iterators of JavaScript, which change with every call of `next`.
		if c.isUseOfLibraryValue(node, "Symbol") {
			r.replaced(node, "Symbol", "for...of")
		}

	case ast.KindAnyKeyword:
		r.removed(node, "any")
	case ast.KindUnknownKeyword:
		r.removed(node, "unknown")
	case ast.KindNumberKeyword:
		r.replaced(node, "number", "double")
	case ast.KindObjectKeyword:
		r.removed(node, "object")
	case ast.KindThisType:
		if class := ast.GetContainingClass(node); class != nil && class.Name() != nil && !r.hasErrorIn(node) {
			r.replaced(node, "this", class.Name().Text())
		}
	case ast.KindTypePredicate:
		c.error(node, diagnostics.Type_predicates_cannot_be_used_when_option_static_is_enabled_because_they_are_not_proven)
	case ast.KindTypeReference, ast.KindExpressionWithTypeArguments, ast.KindIntersectionType:
		if ast.IsTypeReferenceNode(node) {
			r.checkDataReference(node)
		}
		if isStaticTypeNode(node) {
			r.checkTypeNode(node)
		}
	case ast.KindTypeLiteral, ast.KindMappedType:
		r.checkKnownKeys(node)
	case ast.KindUnionType:
		r.checkUnion(node)

	case ast.KindNumericLiteral, ast.KindBigIntLiteral:
		if parent := node.Parent; ast.IsBindingElement(parent) && parent.PropertyName() == node || !ast.IsBindingElement(parent) && parent.Name() == node {
			r.checkNumericName(node, node.Text())
		}
	case ast.KindComputedPropertyName:
		if t := c.getTypeOfExpression(node.Expression()); t.flags&(TypeFlagsNumberLiteral|TypeFlagsBigIntLiteral) != 0 {
			r.checkNumericName(node, getPropertyNameFromType(t))
		}
	case ast.KindObjectBindingPattern:
		r.checkObjectPattern(node)
	case ast.KindSpreadAssignment:
		r.checkObjectSpread(node)
	}
	return node.ForEachChild(r.checkNode)
}

func (r *staticRules) checkNumericName(node *ast.Node, name string) {
	r.c.error(node, diagnostics.The_name_of_a_property_is_a_string_Write_0_instead_of_0, strings.TrimSuffix(name, "n"))
}

// checkObjectPattern reports the `length` of an array or string, which has to be converted when it is read.
func (r *staticRules) checkObjectPattern(node *ast.Node) {
	c := r.c
	t := c.getTypeForBindingElementParent(node.Parent, CheckModeNormal)
	if t != nil {
		for _, element := range node.Elements() {
			if hasDotDotDotToken(element) {
				r.checkKeysNextToRest(node, element, t)
				r.checkCopiedProperties(element, t)
				if !everyType(t, func(t *Type) bool { return !c.isGenericObjectType(t) || c.isAlwaysRecord(t) }) {
					r.reportNoRecord(element, t)
				}
			}
		}
	}
	if t == nil || !someType(c.getApparentType(t), func(t *Type) bool { return c.isIndexable(c.getApparentType(t)) }) {
		return
	}
	for _, element := range node.Elements() {
		if hasDotDotDotToken(element) || ast.IsPropertyName(element.PropertyNameOrName()) && ast.GetPropertyNameForPropertyNameNode(element.PropertyNameOrName()) == "length" {
			c.error(element, diagnostics.The_length_of_an_array_or_string_cannot_be_destructured_or_used_as_a_property_of_an_object_when_option_static_is_enabled_Read_it_with_length)
		}
	}
}

// checkKeysNextToRest reports a rest element next to a computed key that can have several names, unless the value is a dictionary,
// see staticrestkeys.go. Its type would leave out the properties with all of these names, but the value lacks only one of them.
func (r *staticRules) checkKeysNextToRest(pattern *ast.Node, rest *ast.Node, t *Type) {
	c := r.c
	if keys := c.getOpenKeys(getNamesOfPattern(pattern)); len(keys) != 0 && !everyType(c.GetNonNullableType(t), c.isDictionary) {
		c.error(rest, diagnostics.A_rest_element_cannot_be_used_next_to_a_computed_key_when_option_static_is_enabled_unless_the_type_of_the_key_is_a_single_literal_or_the_value_is_a_dictionary_whose_type_is_known_The_type_0_does_not_say_which_property_is_left_out, c.TypeToString(keys[0]))
	}
}

// checkObjectSpread reports an array that is spread into an object. The type of the object would have the `length` of
// the array, but JavaScript doesn't copy it.
func (r *staticRules) checkObjectSpread(node *ast.Node) {
	if ast.IsAssignmentTarget(node.Parent) {
		// `({ ...rest } = o)` is an assignment, which is an error of its own.
		return
	}
	t := r.c.getTypeOfExpression(node.Expression())
	r.checkCopiedProperties(node, t)
	if r.c.containsArray(t) {
		r.c.error(node, diagnostics.An_array_cannot_be_spread_into_an_object_when_option_static_is_enabled_because_only_its_elements_would_be_copied_not_its_length)
		return
	}
	r.checkGenericSpread(node, t)
}

// checkCopiedProperties reports a nominal value whose properties are copied into an object. JavaScript would also copy those
// that the type doesn't mention.
func (r *staticRules) checkCopiedProperties(node *ast.Node, t *Type) {
	for _, member := range r.c.getBaseConstraintOrType(t).Distributed() {
		if r.c.isNominalType(member) {
			r.c.error(node, diagnostics.A_value_of_type_0_cannot_be_copied_into_an_object_when_option_static_is_enabled_Read_the_properties_that_are_needed_one_by_one, r.c.TypeToString(member))
		}
	}
}

// containsArray returns whether a type is an array, a tuple or an interface that extends one, or a union or
// intersection with such a member. It doesn't look at the constraints of type parameters.
func (c *Checker) containsArray(t *Type) bool {
	if t.flags&TypeFlagsUnionOrIntersection != 0 {
		return core.Some(t.Types(), c.containsArray)
	}
	return c.hasBaseType(t, c.globalArrayType) || c.hasBaseType(t, c.globalReadonlyArrayType)
}

// reportKeyword reports a declaration at its keyword.
func (r *staticRules) reportKeyword(node *ast.Node, name string) {
	r.reportToken(keywordPos(node), diagnostics.X_0_cannot_be_used_when_option_static_is_enabled, name)
}

// replaceKeyword reports a declaration at its keyword, and suggests another one.
func (r *staticRules) replaceKeyword(node *ast.Node, name string, replacement string) {
	r.reportToken(keywordPos(node), diagnostics.X_0_cannot_be_used_when_option_static_is_enabled_Use_1_instead, name, replacement)
}

// keywordPos returns the position of the keyword of a declaration, which follows the modifiers.
func keywordPos(node *ast.Node) int {
	if modifiers := node.Modifiers(); modifiers != nil {
		return modifiers.End()
	}
	return node.Pos()
}

func (r *staticRules) checkOperator(node *ast.Node) {
	binary := node.AsBinaryExpression()
	operator := binary.OperatorToken
	switch operator.Kind {
	case ast.KindEqualsEqualsToken:
		r.replaced(operator, "==", "===")
	case ast.KindExclamationEqualsToken:
		r.replaced(operator, "!=", "!==")
	case ast.KindInKeyword:
		r.removed(operator, "in")
	case ast.KindInstanceOfKeyword:
		r.replaced(operator, "instanceof", "match")
	case ast.KindAmpersandAmpersandToken, ast.KindBarBarToken:
		r.checkCondition(binary.Left)
		if t := r.getTypeOfInvalidCondition(binary.Right); t != nil {
			r.c.error(binary.Right, diagnostics.The_right_operand_of_0_must_be_a_boolean_when_option_static_is_enabled_but_this_has_type_1_Use_v_w_for_a_default_value_or_c_v_Colon_w_to_choose_between_two_values, scanner.TokenToString(operator.Kind), r.c.TypeToString(t))
		}
	default:
		// A default value in `({ x = 1 } = o)` is part of the outer assignment.
		if ast.IsAssignmentOperator(operator.Kind) && !(operator.Kind == ast.KindEqualsToken && ast.IsAssignmentTarget(node)) {
			r.checkAssignment(binary.Left, operator)
		}
	}
}

// checkCondition reports a condition, or an operand of `!`, `&&` or `||`, that isn't a `boolean`. JavaScript would treat values such
// as `0n`, `""` and `NaN` as false.
func (r *staticRules) checkCondition(node *ast.Node) {
	if t := r.getTypeOfInvalidCondition(node); t != nil {
		r.c.error(node, diagnostics.A_condition_must_be_a_boolean_when_option_static_is_enabled_but_this_has_type_0_Compare_the_value_as_in_v_undefined, r.c.TypeToString(t))
	}
}

// getTypeOfInvalidCondition returns the type of an expression that isn't a `boolean`, or nil if there is nothing to report.
func (r *staticRules) getTypeOfInvalidCondition(node *ast.Node) *Type {
	inner := ast.SkipParentheses(node)
	if ast.IsBinaryExpression(inner) && ast.IsLogicalBinaryOperator(inner.AsBinaryExpression().OperatorToken.Kind) {
		// Its operands are checked instead. If they are booleans, it is one too.
		return nil
	}
	// A function that isn't called has an error already, which suggests to call it.
	if t := r.c.getTypeOfExpression(node); !r.c.isTypeAssignableTo(t, r.c.booleanType) && !r.hasErrorIn(node) {
		return t
	}
	return nil
}

// checkAssignment reports an assignment, unless the checker has already rejected its target. Its messages for
// constants and properties are more specific.
func (r *staticRules) checkAssignment(target *ast.Node, errorNode *ast.Node) {
	if isAccessOfThis(target) && isInConstructor(target) {
		// The assignments that are allowed are checked with the constructor.
		if getAssignedField(target.Parent.Parent) != target && !r.hasErrorIn(target) {
			r.c.error(target, diagnostics.A_field_can_only_be_assigned_by_a_statement_of_the_constructor_such_as_this_0_value_when_option_static_is_enabled, target.Name().Text())
		}
		return
	}
	if !r.hasErrorIn(target) {
		r.c.error(errorNode, diagnostics.Assignments_cannot_be_used_when_option_static_is_enabled_Variables_and_values_never_change)
	}
}

func (r *staticRules) checkAssertion(node *ast.Node) {
	r.c.error(node, diagnostics.Type_assertions_cannot_be_used_when_option_static_is_enabled_because_they_are_not_proven_Test_the_value_or_use_satisfies)
}

// checkOverloads reports every signature of a function or type except the first one.
func (r *staticRules) checkOverloads(node *ast.Node) {
	symbol := r.c.getSymbolOfDeclaration(node)
	if symbol == nil {
		return
	}
	hasOverloads := ast.IsMethodSignatureDeclaration(node) || ast.IsCallSignatureDeclaration(node)
	var first *ast.Node
	for _, declaration := range symbol.Declarations() {
		if declaration.Kind == node.Kind {
			if first == nil {
				first = declaration
			}
			hasOverloads = hasOverloads || declaration.Body() == nil
		}
	}
	// Several functions that all have a body are duplicates, which the checker reports.
	if hasOverloads && first != node {
		r.c.error(node, diagnostics.Overloads_are_not_supported_yet_when_option_static_is_enabled)
	}
}

func (c *Checker) isDeclaredInLibrary(symbol *ast.Symbol) bool {
	return core.Some(symbol.Declarations(), func(declaration *ast.Node) bool {
		file := ast.GetSourceFileOfNode(declaration)
		return file != nil && c.program.IsSourceFileDefaultLibrary(file.PathKey())
	})
}

// isLibraryValue reports whether an identifier in an expression refers to the value of the library with this name.
func (c *Checker) isLibraryValue(node *ast.Node, name string) bool {
	if !c.static || !ast.IsIdentifier(node) || node.Text() != name {
		return false
	}
	return c.isLibrarySymbol(c.getResolvedSymbol(node), name)
}

// isUseOfLibraryValue is like isLibraryValue, but accepts any identifier, also in `{ name }`.
func (c *Checker) isUseOfLibraryValue(node *ast.Node, name string) bool {
	if parent := node.Parent; ast.IsShorthandPropertyAssignment(parent) && parent.Name() == node {
		return c.static && node.Text() == name && c.isLibrarySymbol(c.GetShorthandAssignmentValueSymbol(parent), name)
	}
	return ast.IsExpressionNode(node) && !ast.IsRightSideOfQualifiedNameOrPropertyAccess(node) && c.isLibraryValue(node, name)
}

func (c *Checker) isLibrarySymbol(symbol *ast.Symbol, name string) bool {
	return symbol != nil && symbol == c.globals.Get(name) && c.isDeclaredInLibrary(symbol)
}

func (r *staticRules) isOverloaded(t *Type) bool {
	return len(r.c.getSignaturesOfType(t, SignatureKindCall)) > 1
}

// checkLibraryName reports the name of a type that the library declares only because the compiler looks it up, and returns
// whether it did. A program can declare types with these names.
func (r *staticRules) checkLibraryName(node *ast.Node) bool {
	c := r.c
	if !ast.IsTypeReferenceNode(node) && !ast.IsExpressionWithTypeArguments(node) {
		return false
	}
	symbol := c.resolveTypeReferenceName(node, ast.SymbolFlagsType, true /*ignoreErrors*/)
	name := symbol.Name()
	if !c.isLibrarySymbol(symbol, name) {
		return false
	}
	switch name {
	case "Object":
		r.replaced(node, name, "{}")
	case "String", "Boolean", "BigInt":
		r.replaced(node, name, strings.ToLower(name))
	case "Number":
		r.reportToken(node.Pos(), diagnostics.X_0_cannot_be_used_when_option_static_is_enabled_Use_1_or_2_instead, name, "double", "bigint")
	case "Symbol", "RegExp", "IArguments":
		r.removed(node, name)
	default:
		return false
	}
	return true
}

func (r *staticRules) checkTypeNode(node *ast.Node) {
	c := r.c
	if r.checkLibraryName(node) {
		return
	}
	t := c.getTypeFromTypeNode(node)
	if t == c.globalFunctionType || t == c.globalCallableFunctionType || t == c.globalNewableFunctionType {
		r.removed(node, "Function")
		return
	}
	if ast.IsIntersectionTypeNode(node) && r.checkKnownKeys(node) || r.checkKnownKeysOfReference(node, t) {
		return
	}
	for _, member := range t.Distributed() {
		if r.checkIntersection(node, member) {
			return
		}
		if member.flags&TypeFlagsIntersection != 0 && r.isOverloaded(member) {
			c.error(node, diagnostics.Overloads_are_not_supported_yet_when_option_static_is_enabled)
			return
		}
	}
}

// checkUnion reports the parts of a written union that convert to an earlier part, because the earlier one would take values
// that the later one keeps better, and its handlers would never be reached. It compares the written parts instead of the members of the type, which the checker sorts. Members
// that come from the same part, such as a type alias, are reported where that part is written.
func (r *staticRules) checkUnion(node *ast.Node) {
	c := r.c
	if isInReturnType(node) {
		// It must be possible to write down what is inferred for a function that joins values.
		return
	}
	var earlier []*Type
	for _, part := range node.AsUnionTypeNode().Types.Nodes {
		members := c.getTypeFromTypeNode(part).Distributed()
		r.checkUnionPart(part, members, earlier)
		earlier = append(earlier, members...)
	}
}

// isInReturnType reports whether a type is a part of what a function returns, also if the function type is a part of another type.
func isInReturnType(node *ast.Node) bool {
	for ; node.Parent != nil && !ast.IsStatement(node); node = node.Parent {
		if ast.IsParameterDeclaration(node) || ast.IsTypeParameterDeclaration(node) {
			return false
		}
		if ast.IsFunctionLike(node.Parent) {
			return node.Parent.Type() == node
		}
	}
	return false
}

func (r *staticRules) checkUnionPart(part *ast.Node, members []*Type, earlier []*Type) {
	c := r.c
	p := &conversionPlanner{c: c}
	for _, member := range members {
		isPrimitive := isPrimitiveConversionType(p.constraintOf(member))
		if isPrimitive && member.flags&(TypeFlagsBigIntLiteral|TypeFlagsNumberLiteral) == 0 || core.Some(earlier, func(t *Type) bool { return c.isTypeIdenticalTo(member, t) }) {
			continue
		}
		for _, other := range earlier {
			if !isPrimitive && p.mayFit(member, other, false /*open*/, 0) && c.isEndlessComparison(member, other) {
				c.error(part, diagnostics.Checking_whether_type_0_converts_to_the_earlier_member_1_of_this_union_needs_ever_larger_types, c.TypeToString(member), c.TypeToString(other))
				return
			}
			if !p.convertsTo(member, other) || isPrimitive && c.getConvertedNumber(member, other) == nil {
				continue
			}
			message := diagnostics.Every_value_of_type_0_would_become_the_earlier_member_1_of_this_union_Write_0_before_1
			if p.convertsTo(other, member) {
				message = diagnostics.Types_0_and_1_convert_to_each_other_so_they_cannot_be_members_of_the_same_union_Write_them_as_one_type_or_add_a_property_that_tells_them_apart
			}
			c.error(part, message, c.TypeToString(member), c.TypeToString(other))
			return
		}
	}
}

// checkIntersection reports an intersection of a primitive and an object, and returns whether it did. Such an
// intersection with a type parameter depends on the type argument, so it is reported where that is known.
func (r *staticRules) checkIntersection(node *ast.Node, t *Type) bool {
	if t.flags&TypeFlagsIntersection == 0 {
		return false
	}
	var flags TypeFlags
	for _, member := range t.Types() {
		flags |= member.flags
	}
	if core.Some(t.Types(), r.c.isNominalType) && flags&TypeFlagsInstantiable == 0 {
		r.c.error(node, diagnostics.Type_0_cannot_be_used_when_option_static_is_enabled_No_value_belongs_to_all_of_its_parts, r.c.TypeToString(t))
		return true
	}
	if flags&TypeFlagsPrimitive == 0 || flags&(TypeFlagsObject|TypeFlagsNonPrimitive) == 0 || flags&TypeFlagsInstantiable != 0 {
		return false
	}
	r.c.error(node, diagnostics.Type_0_cannot_be_used_when_option_static_is_enabled_No_value_is_both_a_primitive_and_an_object, r.c.TypeToString(t))
	return true
}

// checkCall reports type parameters that can't be inferred, which the checker replaces by `unknown`. Their
// constraint or default is used if they have one.
func (r *staticRules) checkCall(node *ast.Node) {
	c := r.c
	if ast.IsImportCall(node) {
		return
	}
	signature := c.getResolvedSignature(node, nil, CheckModeNormal)
	if signature == nil {
		return
	}
	hasError := core.Some(signature.parameters, func(parameter *ast.Symbol) bool { return c.isErrorType(c.getTypeOfSymbol(parameter)) }) ||
		(ast.IsCallExpression(node) || ast.IsNewExpression(node)) && core.Some(node.Arguments(), func(argument *ast.Node) bool { return c.isErrorType(c.getTypeOfExpression(argument)) })
	if signature.target != nil && signature.mapper != nil && len(node.TypeArguments()) == 0 && !hasError {
		for _, parameter := range signature.target.TypeParameters() {
			argument := c.instantiateType(parameter, signature.mapper)
			if argument == c.unknownType || c.withoutData(argument) != argument && !r.hasErrorIn(node) {
				c.error(ast.GetInvokedExpression(node), diagnostics.Type_parameter_0_cannot_be_inferred_Write_its_type_argument_explicitly, c.TypeToString(parameter))
			}
		}
	}
	if r.checkKnownKeysOfCall(node, signature) {
		return
	}
	for _, member := range c.getReturnTypeOfSignature(signature).Distributed() {
		if r.checkIntersection(node, member) {
			return
		}
	}
}

// checkForAny reports the innermost expressions whose type is `any` or `unknown`, or contains `any`, although
// nobody wrote it.
func (r *staticRules) checkForAny(node *ast.Node) bool {
	c := r.c
	explained := r.explained
	node.ForEachChild(r.checkForAny)
	if r.explained != explained {
		// The type follows from a part of the node.
		return false
	}
	var t *Type
	switch {
	case ast.IsTemplateLiteralTypeSpan(node):
		return false
	case isStaticTypeNode(node):
		t = c.getTypeFromTypeNode(node)
		if t.flags&TypeFlagsAnyOrUnknown == 0 || t == c.dataType {
			return false
		}
	case ast.IsFunctionDeclaration(node):
		t = c.getTypeOfSymbol(c.getSymbolOfDeclaration(node))
	case ast.IsExpressionNode(node) && !ast.IsRightSideOfQualifiedNameOrPropertyAccess(node):
		t = c.getTypeOfExpression(node)
	default:
		return false
	}
	// Only an expression that is itself `unknown` matters. One that contains it has been explained elsewhere.
	if t.flags&TypeFlagsUnknown == 0 && !r.containsAny(t, 0) {
		return false
	}
	r.explained++
	if t.flags&TypeFlagsUnknown != 0 || !r.isFromOtherFile(node) {
		c.error(node, diagnostics.This_expression_has_type_0_which_cannot_be_used_when_option_static_is_enabled, c.TypeToString(t))
	}
	return false
}

// isFromOtherFile returns whether the type of an expression was declared in another file. If it contains `any`,
// that file has an error, or is a library that ts-static doesn't allow.
func (r *staticRules) isFromOtherFile(node *ast.Node) bool {
	c := r.c
	var declaration *ast.Node
	switch {
	case ast.IsIdentifier(node):
		if symbol := c.getResolvedSymbol(node); symbol != nil {
			if symbol.Flags()&ast.SymbolFlagsAlias != 0 {
				symbol = c.resolveAlias(symbol)
			}
			declaration = symbol.ValueDeclaration()
		}
	case ast.IsAccessExpression(node):
		if symbol := c.symbolNodeLinks.Get(node).resolvedSymbol; symbol != nil {
			declaration = symbol.ValueDeclaration()
		}
	case ast.IsCallExpression(node):
		if signature := c.getResolvedSignature(node, nil, CheckModeNormal); signature != nil {
			declaration = signature.declaration
		}
	}
	return declaration != nil && ast.GetSourceFileOfNode(declaration) != r.file
}

// The parts of a type that containsAny looks at. Some types have no end, because their properties have ever
// larger types.
const maxAnySearchDepth = 5

// containsAny returns whether a type is `any` or has a part that is. It returns true only once for each type,
// because one error is enough.
//
// It isn't searchParts, because an `any` counts wherever it is: in the fields and methods of a class, the methods of the library,
// the properties of a function, and next to a type parameter. someDataPart leaves these out, because their values are never
// converted. A search that stops early can only miss an error, so the declarations of types without an end aren't needed.
func (r *staticRules) containsAny(t *Type, depth int) bool {
	c := r.c
	if t.flags&TypeFlagsAny != 0 {
		return true
	}
	if depth == maxAnySearchDepth || r.searchedTypes[t] {
		return false
	}
	r.searchedTypes[t] = true
	contains := func(t *Type) bool { return t != nil && r.containsAny(t, depth+1) }
	switch {
	case t.flags&TypeFlagsUnionOrIntersection != 0:
		return core.Some(t.Types(), contains)
	case t.flags&TypeFlagsObject == 0:
		return false
	case c.isArrayOrTupleType(t):
		return core.Some(c.getTypeArguments(t), contains)
	}
	p := &conversionPlanner{c: c}
	return core.Some(c.getSignaturesOfType(t, SignatureKindCall), func(signature *Signature) bool { return p.someSignaturePart(signature, contains) }) ||
		core.Some(c.getIndexInfosOfType(t), func(info *IndexInfo) bool { return contains(info.valueType) }) ||
		core.Some(c.getPropertiesOfType(t), func(property *ast.Symbol) bool { return contains(c.getTypeOfSymbol(property)) })
}

// isStaticTypeNode reports whether a node is a type, and not an expression such as `f<string>`.
func isStaticTypeNode(node *ast.Node) bool {
	return ast.IsTypeNode(node) && (!ast.IsExpressionWithTypeArguments(node) || ast.IsHeritageClause(node.Parent))
}

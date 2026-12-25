package checker

import (
	"maps"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/diagnostics"
	"github.com/microsoft/TypeScript/tsc/internal/printer"
)

// The rules for the classes of a ts-static program (ADR 0008): which features they have, where `this` can be used, and how the
// constructor assigns the fields. TypeScript itself reports a field that is read before it has a value, or never gets one, as
// long as `this` is only used as `this.field`.

// getThisTypeOfClass returns the type of `this` in the members of a class.
func (c *Checker) getThisTypeOfClass(symbol *ast.Symbol) *Type {
	t := c.getDeclaredTypeOfSymbol(symbol)
	if thisType := t.AsInterfaceType().thisType; thisType != nil {
		return thisType
	}
	return t
}

// checkStaticThis reports a `this` that doesn't refer to a value of a class, or refers to one that isn't complete yet.
func (c *Checker) checkStaticThis(node *ast.Node) {
	container := ast.GetThisContainer(node, true /*includeArrowFunctions*/, true /*includeClassComputedPropertyName*/)
	isInFunction := false
	for ast.IsArrowFunction(container) {
		isInFunction = true
		container = ast.GetThisContainer(container, true /*includeArrowFunctions*/, true /*includeClassComputedPropertyName*/)
	}
	if class := container.Parent; class != nil && ast.IsClassLike(class) && !ast.IsStatic(container) {
		switch container.Kind {
		case ast.KindMethodDeclaration:
			if ast.GetThisParameter(container) == nil {
				return
			}
		case ast.KindConstructor, ast.KindPropertyDeclaration:
			if isInFunction || !c.isFieldOfThis(node.Parent) || isInParameter(node, container) {
				c.error(node, diagnostics.While_a_value_is_being_created_this_can_only_be_used_in_this_field_and_not_in_a_function_when_option_static_is_enabled_Not_every_field_may_have_a_value_yet)
			}
			return
		case ast.KindGetAccessor, ast.KindSetAccessor:
			// They are an error themselves.
			return
		}
	}
	// The object that a method is called on may have lost properties since the method was created.
	c.error(node, diagnostics.X_this_cannot_be_used_when_option_static_is_enabled_Use_the_name_of_the_object_instead)
}

// isFieldOfThis reports whether a node is `this.field`, and not a method.
func (c *Checker) isFieldOfThis(node *ast.Node) bool {
	if !ast.IsPropertyAccessExpression(node) || node.Expression().Kind != ast.KindThisKeyword {
		return false
	}
	class := ast.GetContainingClass(node)
	if class == nil {
		return false
	}
	prop := c.getPropertyOfType(c.getThisTypeOfClass(c.getSymbolOfDeclaration(class)), node.Name().Text())
	// If there is no such property, the access is an error of its own.
	return prop == nil || prop.Flags()&ast.SymbolFlagsMethod == 0
}

func isInParameter(node *ast.Node, function *ast.Node) bool {
	for ; node != function; node = node.Parent {
		if ast.IsParameterDeclaration(node) {
			return true
		}
	}
	return false
}

// checkClass reports the features of a class that ts-static doesn't have. It returns false if the class isn't allowed at all.
func (r *staticRules) checkClass(node *ast.Node) bool {
	c := r.c
	if !ast.IsClassDeclaration(node) || !ast.IsSourceFile(node.Parent) || node.Name() == nil {
		r.reportToken(keywordPos(node), diagnostics.A_class_can_only_be_declared_at_the_top_level_of_a_file_and_it_needs_a_name_when_option_static_is_enabled)
		return false
	}
	if clauses := node.ClassLikeData().HeritageClauses; clauses != nil {
		for _, clause := range clauses.Nodes {
			name := "extends"
			if clause.AsHeritageClause().Token == ast.KindImplementsKeyword {
				name = "implements"
			}
			r.removed(clause, name)
		}
	}
	if parameters := node.TypeParameters(); len(parameters) != 0 {
		c.error(parameters[0], diagnostics.Generic_classes_are_not_supported_yet_when_option_static_is_enabled)
	}
	for _, member := range node.Members() {
		r.checkClassMember(member)
	}
	return true
}

func (r *staticRules) checkClassMember(node *ast.Node) {
	c := r.c
	switch node.Kind {
	case ast.KindIndexSignature:
		r.removed(node, "index signature")
		return
	case ast.KindClassStaticBlockDeclaration:
		c.error(node, diagnostics.Only_functions_can_be_static_when_option_static_is_enabled_Declare_a_constant_outside_of_the_class_instead)
		return
	case ast.KindConstructor:
		r.checkOverloads(node)
		r.checkFieldAssignments(node)
		for _, parameter := range node.Parameters() {
			if ast.IsParameterPropertyDeclaration(parameter, node) && ast.IsIdentifier(parameter.Name()) {
				r.checkFieldName(parameter.Name())
			}
		}
		return
	case ast.KindGetAccessor, ast.KindSetAccessor, ast.KindSemicolonClassElement:
		// Getters and setters are reported everywhere.
		return
	}

	name := node.Name()
	switch {
	case ast.IsPrivateIdentifier(name):
		r.replaced(name, name.Text(), "private")
		return
	case ast.IsComputedPropertyName(name):
		c.error(name, diagnostics.The_name_of_a_member_of_a_class_cannot_be_computed_when_option_static_is_enabled)
		return
	}
	if ast.IsMethodDeclaration(node) {
		r.checkOverloads(node)
		if postfix := node.PostfixToken(); postfix != nil {
			r.removed(postfix, "?")
		}
		if name.Text() == "__proto__" {
			c.error(name, diagnostics.A_0_cannot_be_called_1_when_option_static_is_enabled_because_every_JavaScript_object_inherits_a_property_with_this_name, "method", name.Text())
		}
		return
	}
	if ast.IsStatic(node) {
		c.error(name, diagnostics.Only_functions_can_be_static_when_option_static_is_enabled_Declare_a_constant_outside_of_the_class_instead)
		return
	}
	r.checkFieldName(name)
	if postfix := node.PostfixToken(); postfix != nil && postfix.Kind == ast.KindExclamationToken {
		r.checkAssertion(postfix)
	}
	if node.Type() == nil && node.Initializer() == nil {
		c.error(name, diagnostics.The_type_of_field_0_has_to_be_written_when_option_static_is_enabled_because_it_has_no_initial_value, name.Text())
	}
}

// checkFieldName reports a field that would seem to have a value if it has none.
func (r *staticRules) checkFieldName(name *ast.Node) {
	if printer.IsInheritedProperty(name.Text()) {
		r.c.error(name, diagnostics.A_0_cannot_be_called_1_when_option_static_is_enabled_because_every_JavaScript_object_inherits_a_property_with_this_name, "field", name.Text())
	}
}

// getAssignedField returns the target of a statement such as `this.field = value`, or nil for any other node.
func getAssignedField(node *ast.Node) *ast.Node {
	if !ast.IsExpressionStatement(node) || !ast.IsBinaryExpression(node.Expression()) {
		return nil
	}
	binary := node.Expression().AsBinaryExpression()
	if binary.OperatorToken.Kind != ast.KindEqualsToken || !isAccessOfThis(binary.Left) {
		return nil
	}
	return binary.Left
}

func isAccessOfThis(node *ast.Node) bool {
	return ast.IsPropertyAccessExpression(node) && node.Expression().Kind == ast.KindThisKeyword
}

// isInConstructor reports whether `this` refers to the value that a constructor creates.
func isInConstructor(node *ast.Node) bool {
	return ast.IsConstructorDeclaration(ast.GetThisContainer(node, false /*includeArrowFunctions*/, false /*includeClassComputedPropertyName*/))
}

// checkFieldAssignments reports an assignment in a constructor to a field that may already have a value.
func (r *staticRules) checkFieldAssignments(constructor *ast.Node) {
	if constructor.Body() == nil {
		return
	}
	assigned := make(map[string]bool)
	for _, member := range constructor.Parent.Members() {
		if ast.IsPropertyDeclaration(member) && member.Initializer() != nil && !ast.IsStatic(member) && ast.IsPropertyName(member.Name()) {
			assigned[ast.GetPropertyNameForPropertyNameNode(member.Name())] = true
		}
	}
	for _, parameter := range constructor.Parameters() {
		if ast.IsParameterPropertyDeclaration(parameter, constructor) && ast.IsIdentifier(parameter.Name()) {
			assigned[parameter.Name().Text()] = true
		}
	}
	r.visitFieldAssignments(constructor.Body(), assigned, false /*isInLoop*/)
}

// visitFieldAssignments adds the fields that a statement may assign to the given ones, and reports whether the constructor never
// continues after it. A `break` is taken to continue, because it can leave a block with a label.
func (r *staticRules) visitFieldAssignments(node *ast.Node, assigned map[string]bool, isInLoop bool) bool {
	if field := getAssignedField(node); field != nil {
		name := field.Name().Text()
		if (assigned[name] || isInLoop) && !r.hasErrorIn(field) {
			r.c.error(field, diagnostics.Field_0_may_already_have_a_value_here_When_option_static_is_enabled_the_constructor_can_assign_a_field_only_once, name)
		}
		assigned[name] = true
		return false
	}
	switch node.Kind {
	case ast.KindReturnStatement, ast.KindThrowStatement:
		return true
	case ast.KindIfStatement:
		statement := node.AsIfStatement()
		whenTrue, whenFalse := maps.Clone(assigned), maps.Clone(assigned)
		trueEnds := r.visitFieldAssignments(statement.ThenStatement, whenTrue, isInLoop)
		falseEnds := statement.ElseStatement != nil && r.visitFieldAssignments(statement.ElseStatement, whenFalse, isInLoop)
		if !trueEnds {
			maps.Copy(assigned, whenTrue)
		}
		if !falseEnds {
			maps.Copy(assigned, whenFalse)
		}
		return trueEnds && falseEnds
	case ast.KindBlock:
		ends := false
		for _, statement := range node.Statements() {
			ends = r.visitFieldAssignments(statement, assigned, isInLoop) || ends
		}
		return ends
	case ast.KindLabeledStatement:
		return r.visitFieldAssignments(node.AsLabeledStatement().Statement, assigned, isInLoop) && false
	}
	if !ast.IsStatement(node) && !ast.IsCaseBlock(node) && node.Kind != ast.KindCaseClause && node.Kind != ast.KindDefaultClause && !ast.IsCatchClause(node) {
		return false
	}
	// The other loops and statements are errors themselves.
	isInLoop = isInLoop || ast.IsIterationStatement(node, false /*lookInLabeledStatements*/)
	node.ForEachChild(func(child *ast.Node) bool {
		if !ast.IsFunctionLike(child) && !ast.IsClassLike(child) {
			r.visitFieldAssignments(child, assigned, isInLoop)
		}
		return false
	})
	return false
}

package checker

import (
	"slices"
	"strings"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
)

// The classes of the library. Each one is a kind of its own, and an instance of the class with the same name in the runtime
// (compiler/staticruntime.mjs).
var nominalKinds = []string{"Error", "decimal"}

// The functions and objects of the library that are in the runtime too.
var runtimeValues = []string{"JSON", "commandLineArguments", "console", "readTextFile", "toBigint", "toDouble"}

// isNominalType reports whether a type is an object that is told apart by its declaration instead of its members, which is an
// instance of a class. Programs can't declare classes yet.
func (c *Checker) isNominalType(t *Type) bool {
	return c.static && t.objectFlags&ObjectFlagsClass != 0 && c.isDeclaredInLibrary(t.symbol)
}

// isDecimal reports whether a type is the `decimal` of the library.
func (c *Checker) isDecimal(t *Type) bool {
	return c.isNominalType(t) && t.symbol.Name() == "decimal"
}

// maybeDecimal reports whether a value can be a `decimal`. JavaScript would turn it into a rounded number or compare its text.
func (c *Checker) maybeDecimal(t *Type) bool {
	return c.static && someType(c.getBaseConstraintOrType(t), c.isDecimal)
}

// isPrintable reports whether a type is the `Printable` of the library.
func (c *Checker) isPrintable(t *Type) bool {
	return t != nil && t.alias != nil && t.alias.symbol.Name() == "Printable" && c.isDeclaredInLibrary(t.alias.symbol)
}

// isCallWithoutFormat reports whether `console` is only used to print values that JavaScript prints as they are. If there are
// several and the first one is a text, JavaScript takes it as a format, in which `%` has a meaning.
func (c *Checker) isCallWithoutFormat(console *ast.Node) bool {
	access := console.Parent
	if !ast.IsPropertyAccessExpression(access) || access.Expression() != console || !ast.IsCallExpression(access.Parent) || access.Parent.Expression() != access {
		return false
	}
	arguments := access.Parent.Arguments()
	if core.Some(arguments, ast.IsSpreadElement) {
		return false
	}
	return len(arguments) < 2 || everyType(c.getBaseConstraintOrType(c.getTypeOfExpression(arguments[0])), func(t *Type) bool {
		switch {
		case t.flags&TypeFlagsStringLiteral != 0:
			return !strings.Contains(getStringLiteralValue(t), "%")
		case t.flags&TypeFlagsTemplateLiteral != 0:
			template := t.AsTemplateLiteralType()
			return !core.Some(template.texts, func(text string) bool { return strings.Contains(text, "%") }) &&
				core.Every(template.types, func(t *Type) bool { pattern, ok := c.getPlaceholderPattern(t); return ok && pattern != "" })
		}
		return t.flags&(TypeFlagsStringLike|TypeFlagsInstantiable|TypeFlagsAnyOrUnknown) == 0
	})
}

// GetRuntimeName returns the name in the runtime of the library's class, function or object that an identifier refers to, or an empty
// string.
func (r *EmitResolver) GetRuntimeName(node *ast.Node) string {
	if !r.checker.static || !ast.IsParseTreeNode(node) {
		return ""
	}
	r.checkerMu.Lock()
	defer r.checkerMu.Unlock()
	c := r.checker
	var symbol *ast.Symbol
	switch parent := node.Parent; {
	case ast.IsShorthandPropertyAssignment(parent) && parent.Name() == node:
		symbol = c.GetShorthandAssignmentValueSymbol(parent)
	case ast.IsExpressionNode(node) && !ast.IsRightSideOfQualifiedNameOrPropertyAccess(node):
		symbol = c.getResolvedSymbol(node)
	}
	if symbol == nil || symbol.Flags()&ast.SymbolFlagsClass == 0 && !slices.Contains(runtimeValues, symbol.Name()) || !c.isDeclaredInLibrary(symbol) {
		return ""
	}
	if symbol.Name() == "console" && c.isCallWithoutFormat(node) {
		return ""
	}
	return symbol.Name()
}

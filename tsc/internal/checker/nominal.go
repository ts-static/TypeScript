package checker

import (
	"slices"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
)

// The classes of the library. Each one is a kind of its own, and an instance of the class with the same name in the runtime
// (compiler/staticruntime.mjs).
var nominalKinds = []string{"Error", "decimal"}

// The functions and objects of the library that are in the runtime too.
var runtimeValues = []string{"JSON", "commandLineArguments", "readTextFile", "toBigint", "toDouble"}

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
	return symbol.Name()
}

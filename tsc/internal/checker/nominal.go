package checker

import "github.com/microsoft/TypeScript/tsc/internal/ast"

// The classes of the library. Each one is a kind of its own, and an instance of the class with the same name in the runtime
// (compiler/staticruntime.mjs).
var nominalKinds = []string{"Error"}

// isNominalType reports whether a type is an object that is told apart by its declaration instead of its members, which is an
// instance of a class. Programs can't declare classes yet.
func (c *Checker) isNominalType(t *Type) bool {
	return c.static && t.objectFlags&ObjectFlagsClass != 0 && c.isDeclaredInLibrary(t.symbol)
}

// GetRuntimeName returns the name in the runtime of the library's class that an identifier refers to, or an empty string.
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
	if symbol == nil || symbol.Flags()&ast.SymbolFlagsClass == 0 || !c.isDeclaredInLibrary(symbol) {
		return ""
	}
	return symbol.Name()
}

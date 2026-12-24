package checker

import (
	"fmt"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
)

// A file that uses a function of another file can need its own copy of it, see versions.go. The copy imports everything from the
// other file that the function refers to, such as constants and other functions. If the other file doesn't export it, it does so
// under a name that starts with `__`. Which names these are depends only on the file itself and on what it imports.

// canBeCopied reports whether a function may need a version that isn't the function itself.
func (f *versionFinder) canBeCopied(function *genericFunction) bool {
	c := f.c
	if !f.isLocal(function) && !f.isForeign(function) {
		// It is a part of the function around it.
		return true
	}
	if result, ok := f.copied[function]; ok {
		return result
	}
	// One version is enough for a function that is settled, unless type arguments change the labels in its signature.
	p := &conversionPlanner{c: c}
	result := !f.isSettled(function, (&versionEnv{}).extend(c, function.parameters, function.parameters), function.parameters) ||
		p.someSignaturePart(c.getSignatureOfGenericFunction(function.node), p.mayMentionLabels)
	f.copied[function] = result
	return result
}

// getExportsForCopies returns a reference to everything that the copies in other files need and the file doesn't export.
func (f *versionFinder) getExportsForCopies() []*ast.IdentifierNode {
	c := f.c
	symbol := f.file.node.Symbol()
	if symbol == nil {
		return nil
	}
	var result []*ast.IdentifierNode
	names := make(map[string]bool)
	seen := make(map[*genericFunction]bool)
	var visitFunction func(function *genericFunction)
	visitFunction = func(function *genericFunction) {
		if seen[function] || !f.isLocal(function) || !ast.IsSourceFile(function.outer.node) || !f.canBeCopied(function) {
			return
		}
		seen[function] = true
		// References to functions that are always copied as well
		copied := make(map[*ast.Node]bool)
		var visitUses func(function *genericFunction)
		visitUses = func(function *genericFunction) {
			for _, use := range function.uses {
				visitFunction(use.target)
				if target := use.target; f.isLocal(target) && ast.IsSourceFile(target.outer.node) && !f.isSettled(target, (&versionEnv{}).extend(c, target.parameters, target.parameters), target.parameters) {
					copied[use.node] = true
				}
			}
			for _, inner := range function.inner {
				visitUses(inner)
			}
		}
		visitUses(function)
		var visit ast.Visitor
		visit = func(node *ast.Node) bool {
			if isStaticTypeNode(node) || copied[node] {
				return false
			}
			if ast.IsIdentifier(node) {
				if name, isExported := c.getExportForCopies(node); name != "" && !isExported && !names[name] {
					names[name] = true
					result = append(result, node)
				}
			}
			return node.ForEachChild(visit)
		}
		visit(function.node)
	}
	for _, exported := range c.getExportsOfModule(c.getMergedSymbol(symbol)).All() {
		if function := c.getFunctionOfSymbol(exported); function != nil {
			visitFunction(function)
		}
	}
	return result
}

// getModuleLevelSymbol returns the symbol that an identifier refers to if it is declared or imported at the top of its file.
func (c *Checker) getModuleLevelSymbol(node *ast.IdentifierNode) *ast.Symbol {
	var symbol *ast.Symbol
	if ast.IsShorthandPropertyAssignment(node.Parent) && node.Parent.Name() == node {
		// This symbol is not the one that an import stands for.
		symbol = c.resolveName(node, node.Text(), ast.SymbolFlagsValue|ast.SymbolFlagsAlias|ast.SymbolFlagsExportValue, nil, false, true /*excludeGlobals*/)
	} else if ast.IsExpressionNode(node) && !ast.IsRightSideOfQualifiedNameOrPropertyAccess(node) {
		symbol = c.getResolvedSymbol(node)
	}
	file := ast.GetSourceFileOfNode(node)
	if symbol == nil || file.Locals == nil {
		return nil
	}
	local, ok := file.Locals.Lookup(node.Text())
	if !ok || c.getExportSymbolOfValueSymbolIfExported(local) != c.getExportSymbolOfValueSymbolIfExported(symbol) {
		return nil
	}
	return c.getMergedSymbol(local)
}

func (c *Checker) getExportForCopies(node *ast.IdentifierNode) (name string, isExported bool) {
	local := c.getModuleLevelSymbol(node)
	if local == nil {
		return "", false
	}
	file := ast.GetSourceFileOfNode(node)
	exports := c.getExportsOfModule(c.getMergedSymbol(file.Symbol))
	text := node.Text()
	if exported, ok := exports.Lookup(text); ok && c.skipAlias(exported) == c.skipAlias(local) {
		return text, true
	}
	// If the program already exports `__name`, this is `__1_name`. No other identifier leads to the same name, because none
	// starts with a digit.
	name = "__" + text
	for count := 1; ; count++ {
		if _, ok := exports.Lookup(name); !ok {
			return name, false
		}
		name = fmt.Sprintf("__%d_%s", count, text)
	}
}

func (r *EmitResolver) GetExportForCopies(node *ast.IdentifierNode) (name string, isExported bool) {
	r.checkerMu.Lock()
	defer r.checkerMu.Unlock()
	return r.checker.getExportForCopies(node)
}

func (r *EmitResolver) IsLibraryReference(node *ast.IdentifierNode) bool {
	r.checkerMu.Lock()
	defer r.checkerMu.Unlock()
	c := r.checker
	if !ast.IsExpressionNode(node) || ast.IsRightSideOfQualifiedNameOrPropertyAccess(node) {
		return false
	}
	symbol := c.getResolvedSymbol(node)
	return symbol != nil && c.isDeclaredInLibrary(symbol)
}

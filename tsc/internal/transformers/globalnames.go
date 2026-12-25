package transformers

import (
	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/collections"
	"github.com/microsoft/TypeScript/tsc/internal/printer"
)

// GlobalNames finds out how the emitted code of a ts-static program refers to a global such as `BigInt`, because the program can use
// the same name for its own variables.
type GlobalNames struct {
	declared map[*ast.SourceFile]*collections.Set[string]
}

// NewReference returns an expression for a global, for code that is emitted for the given files. It is `BigInt`, or
// `globalThis.BigInt` if one of the files declares a value with this name anywhere. If they also declare `globalThis`, it is the
// constructor of a literal, as in `(0n).constructor`.
func (g *GlobalNames) NewReference(f *printer.NodeFactory, name string, files ...*ast.SourceFile) *ast.Expression {
	isDeclared := func(name string) bool {
		for _, file := range files {
			if g.declares(file, name) {
				return true
			}
		}
		return false
	}
	if !isDeclared(name) {
		return f.NewIdentifier(name)
	}
	value, property := f.NewIdentifier("globalThis"), name
	if isDeclared("globalThis") {
		value, property = f.NewParenthesizedExpression(newLiteralOfGlobal(f, name)), "constructor"
	}
	return f.NewPropertyAccessExpression(value, nil, f.NewIdentifier(property), ast.NodeFlagsNone)
}

func newLiteralOfGlobal(f *printer.NodeFactory, name string) *ast.Expression {
	switch name {
	case "Array":
		return f.NewArrayLiteralExpression(f.NewNodeList(nil), false /*multiLine*/)
	case "BigInt":
		return f.NewBigIntLiteral("0n", ast.TokenFlagsNone)
	case "Number":
		return f.NewNumericLiteral("0", ast.TokenFlagsNone)
	case "Object":
		return f.NewObjectLiteralExpression(f.NewNodeList(nil), false /*multiLine*/)
	}
	panic("Unhandled global name: " + name)
}

// declares reports whether a file declares a value with the given name in any scope.
func (g *GlobalNames) declares(file *ast.SourceFile, name string) bool {
	names := g.declared[file]
	if names == nil {
		names = &collections.Set[string]{}
		var visit func(node *ast.Node) bool
		visit = func(node *ast.Node) bool {
			switch node.Kind {
			case ast.KindVariableDeclaration, ast.KindParameter, ast.KindBindingElement, ast.KindFunctionDeclaration, ast.KindFunctionExpression,
				ast.KindClassDeclaration, ast.KindClassExpression, ast.KindImportClause, ast.KindImportSpecifier, ast.KindNamespaceImport:
				if name := node.Name(); name != nil && ast.IsIdentifier(name) {
					names.Add(name.Text())
				}
			}
			return node.ForEachChild(visit)
		}
		file.AsNode().ForEachChild(visit)
		if g.declared == nil {
			g.declared = make(map[*ast.SourceFile]*collections.Set[string])
		}
		g.declared[file] = names
	}
	return names.Has(name)
}

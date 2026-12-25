package checker

import (
	"fmt"
	"slices"
	"strings"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
	"github.com/microsoft/TypeScript/tsc/internal/printer"
)

// Each class is a kind of its own. The runtime (compiler/staticruntime.mjs) has the classes of the library, under the same names.
// All classes, also those of a program, extend a hidden class of the runtime, so that one test tells records apart from them.

// The names of the kinds of nominal types start with this, see typeofKind.
const nominalKindPrefix = "class "

func isNominalKind(kind string) bool {
	return strings.HasPrefix(kind, nominalKindPrefix)
}

// nominalKindOf names the kind of a nominal type. Several files can declare classes with the same name, so the declaration
// decides.
func (c *Checker) nominalKindOf(t *Type) string {
	kind := fmt.Sprintf("%s%s %d", nominalKindPrefix, t.symbol.Name(), ast.GetSymbolId(t.symbol))
	if c.nominalTypes == nil {
		c.nominalTypes = make(map[string]*Type)
	}
	c.nominalTypes[kind] = t
	return kind
}

// newInstanceTest returns a test for the values of a nominal kind.
func (c *Checker) newInstanceTest(kind string) *printer.ConversionTest {
	symbol := c.nominalTypes[kind].symbol
	test := &printer.ConversionTest{Kind: printer.ConversionTestKindInstance, Text: symbol.Name()}
	if !c.isDeclaredInLibrary(symbol) {
		test.Class = symbol.ValueDeclaration()
	}
	return test
}

// notNominalTest returns a test that is false for the values of all classes.
func notNominalTest() *printer.ConversionTest {
	return &printer.ConversionTest{Kind: printer.ConversionTestKindNotNominal}
}

// The functions and objects of the library that are in the runtime too.
var runtimeValues = []string{"JSON", "commandLineArguments", "console", "readTextFile", "toBigint", "toDouble"}

// isNominalType reports whether a type is an object that is told apart by its declaration instead of its members, which is an
// instance of a class.
func (c *Checker) isNominalType(t *Type) bool {
	if c.static && t.objectFlags&ObjectFlagsReference != 0 {
		// The type of a generic class, which is an error
		t = t.Target()
	}
	return c.static && t.objectFlags&ObjectFlagsClass != 0
}

// isDecimal reports whether a type is the `decimal` of the library.
func (c *Checker) isDecimal(t *Type) bool {
	return c.isNominalType(t) && t.symbol.Name() == "decimal" && c.isDeclaredInLibrary(t.symbol)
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

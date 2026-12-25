package tstransforms

import (
	"fmt"
	"maps"
	"math"
	"slices"
	"strconv"
	"strings"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
	"github.com/microsoft/TypeScript/tsc/internal/jsnum"
	"github.com/microsoft/TypeScript/tsc/internal/printer"
	"github.com/microsoft/TypeScript/tsc/internal/scanner"
	"github.com/microsoft/TypeScript/tsc/internal/transformers"
)

// ConversionTransformer emits the conversions of ts-static, and its calls of `match`. The checker decides
// which expressions need a conversion. Each conversion becomes a function at the end of the file, where it is hoisted, so it can be used before
// the file has run and can call itself for a recursive type.
type ConversionTransformer struct {
	transformers.Transformer
	resolver  printer.EmitResolver
	baseName  string
	names     map[*printer.Conversion]*ast.IdentifierNode
	testNames map[*printer.ConversionTest]*ast.IdentifierNode
	functions []*ast.Statement
	labelName *ast.IdentifierNode // The function that gives a function a label, if it is used
	bindName  *ast.IdentifierNode // The function that reads a method, if it is used
	getName   *ast.IdentifierNode // The function that reads a property which can be missing, if it is used
	// Returns the module specifier of the runtime, which is then written.
	useRuntime     func() string
	runtimeImports map[string]*ast.Node // The import specifiers of the file by the name in the runtime
	// The name of the innermost declaration that is being visited. A number in its place is an error, but stays as it is.
	declarationName *ast.Node
	// The version of the innermost generic function or the file that is being emitted.
	version      *printer.FunctionVersion
	versionNames map[*printer.FunctionVersion]*ast.IdentifierNode
	file         *ast.SourceFile
	// The function of another file that is being copied, or nil
	copied *ast.Node
	// What the copies import from other files
	copyImports []*fileImport
	// Returns the module specifier of another file.
	getModuleSpecifier func(file *ast.SourceFile) string
	// The hidden base classes that this file extends or tests for
	classImports []*fileImport
	// Returns the module specifier of the file with the hidden base classes of another file, or of this one.
	getClassesSpecifier func(file *ast.SourceFile) string
	globals             transformers.GlobalNames
}

type fileImport struct {
	file       *ast.SourceFile
	names      map[string]*ast.IdentifierNode // By the name that the other file exports
	specifiers []*ast.Node
}

func NewConversionTransformer(opt *transformers.TransformOptions, useRuntime func() string, getModuleSpecifier func(file *ast.SourceFile) string, getClassesSpecifier func(file *ast.SourceFile) string) *transformers.Transformer {
	tx := &ConversionTransformer{resolver: opt.EmitResolver, useRuntime: useRuntime, getModuleSpecifier: getModuleSpecifier, getClassesSpecifier: getClassesSpecifier}
	return tx.NewTransformer(tx.visit, opt.Context)
}

func (tx *ConversionTransformer) visit(node *ast.Node) *ast.Node {
	if ast.IsDeclaration(node) {
		outer := tx.declarationName
		tx.declarationName = node.Name()
		if ast.IsBindingElement(node) && node.PropertyName() != nil {
			tx.declarationName = node.PropertyName()
		}
		defer func() { tx.declarationName = outer }()
	}
	switch node.Kind {
	case ast.KindSourceFile:
		return tx.visitSourceFile(node.AsSourceFile())
	case ast.KindNumericLiteral:
		if node != tx.declarationName && scanner.IsWholeNumberLiteral(node) {
			return tx.convertAll(tx.getConversions(node), node, tx.bigInt(node))
		}
	case ast.KindIdentifier:
		if name := tx.resolver.GetRuntimeName(node); name != "" {
			return tx.convertAll(tx.getConversions(node), node, tx.importFromRuntime(name))
		}
		if name := tx.getVersionName(node); name != nil {
			return tx.convertAll(tx.getConversions(node), node, name)
		}
		if name := tx.getNameInCopy(node); name != nil {
			return tx.convertAll(tx.getConversions(node), node, name)
		}
	case ast.KindPropertyAccessExpression:
		if name := tx.getVersionName(node); name != nil {
			return tx.convertAll(tx.getConversions(node), node, name)
		}
	case ast.KindShorthandPropertyAssignment:
		conversions, runtimeName := tx.getConversions(node.Name()), tx.resolver.GetRuntimeName(node.Name())
		var replacement *ast.Expression
		if name := tx.getVersionName(node.Name()); name != nil {
			replacement = name
		} else if runtimeName == "" {
			replacement = tx.getNameInCopy(node.Name())
		}
		if len(conversions) != 0 || runtimeName != "" || replacement != nil {
			f := tx.Factory()
			var value *ast.Expression
			if runtimeName != "" {
				value = tx.importFromRuntime(runtimeName)
			} else if replacement != nil {
				value = replacement
			} else {
				value = f.NewIdentifier(node.Name().Text())
				tx.EmitContext().SetOriginal(value, node.Name())
			}
			return f.NewPropertyAssignment(nil, tx.ownPropertyName(node.Name()), nil, nil, tx.convertAll(conversions, node.Name(), value))
		}
		return tx.Visitor().VisitEachChild(node)
	case ast.KindPropertyAssignment:
		visited := tx.Visitor().VisitEachChild(node)
		if name := tx.ownPropertyName(node.Name()); name != node.Name() {
			return tx.Factory().UpdatePropertyAssignment(visited.AsPropertyAssignment(), nil, name, nil, nil, visited.Initializer())
		}
		return visited
	case ast.KindFunctionDeclaration:
		return tx.visitFunctionDeclaration(node)
	case ast.KindClassDeclaration:
		return tx.visitClass(node)
	case ast.KindVariableStatement:
		return tx.visitVariableStatement(node)
	case ast.KindBinaryExpression:
		if comparison := tx.getComparison(node); comparison != nil {
			return tx.emitComparison(node.AsBinaryExpression(), comparison)
		}
		if tx.resolver.ComparesDecimals(node) {
			return tx.emitDecimalOrder(node.AsBinaryExpression())
		}
	case ast.KindCallExpression:
		if match := tx.getMatch(node); match != nil {
			return tx.convertAll(tx.getConversions(node), node, tx.emitMatch(match, node.Arguments()[0]))
		}
	}
	if ast.IsTypeNode(node) && !ast.IsExpressionWithTypeArguments(node) {
		return node
	}
	if ast.IsFunctionLike(node) && node.Body() != nil {
		return tx.visitFunction(node)
	}
	visited := tx.Visitor().VisitEachChild(node)
	if ast.IsArrayLiteralExpression(node) && !ast.IsAssignmentTarget(node) {
		visited = tx.fillHoles(visited)
	}
	if ast.IsOptionalChain(node) && !ast.IsOptionalChainRoot(node) && len(tx.getConversions(node.Expression())) != 0 {
		visited = tx.restartChain(visited)
	}
	if !ast.IsExpression(node) {
		return visited
	}
	return tx.convertAll(tx.getConversions(node), node, visited)
}

// fillHoles emits `[1, void 0, 2]` for `[1, , 2]`. JavaScript's `map` and similar functions would skip a hole, although its type
// says that it is `undefined`.
func (tx *ConversionTransformer) fillHoles(literal *ast.Node) *ast.Node {
	if !core.Some(literal.Elements(), ast.IsOmittedExpression) {
		return literal
	}
	f := tx.Factory()
	elements := core.Map(literal.Elements(), func(element *ast.Node) *ast.Node {
		if ast.IsOmittedExpression(element) {
			return f.NewVoidZeroExpression()
		}
		return element
	})
	list := f.NewNodeList(elements)
	list.Loc = literal.ElementList().Loc
	return f.UpdateArrayLiteralExpression(literal.AsArrayLiteralExpression(), list, literal.AsArrayLiteralExpression().MultiLine)
}

// convertAll applies the conversions of a node to its value.
func (tx *ConversionTransformer) convertAll(conversions []*printer.Conversion, node *ast.Node, value *ast.Expression) *ast.Expression {
	isKind := func(kind printer.ConversionKind) func(conversion *printer.Conversion) bool {
		return func(conversion *printer.Conversion) bool { return conversion.Kind == kind }
	}
	if index := slices.IndexFunc(conversions, isKind(printer.ConversionKindDecimal)); index >= 0 {
		// A literal can be converted by an array literal and again by the array's own conversion. One is enough, and the
		// `decimal` comes from the literal itself, because JavaScript doesn't print every digit of a large `double`.
		rest := core.Filter(conversions, func(conversion *printer.Conversion) bool {
			return conversion.Kind != printer.ConversionKindDecimal && conversion.Kind != printer.ConversionKindDouble
		})
		conversions = append(rest, conversions[index])
	}
	isNumber := false
	if index := slices.IndexFunc(conversions, func(conversion *printer.Conversion) bool { return conversion.Kind == printer.ConversionKindDouble }); index >= 0 &&
		core.Every(conversions[:index], func(conversion *printer.Conversion) bool { return conversion.Kind == printer.ConversionKindBigInt }) {
		if number := tx.asNumber(node); number != nil {
			value, isNumber = number, true
			conversions = conversions[index+1:]
		}
	}
	for _, conversion := range conversions {
		if conversion.Kind == printer.ConversionKindDouble {
			if isNumber {
				continue
			}
			isNumber = true
		}
		value = tx.convert(conversion, value)
	}
	return value
}

// restartChain emits `convert(a?.b)?.c` for `a?.b.c`, because the conversion ends the optional chain. The converted value
// is undefined only if the chain has ended before.
func (tx *ConversionTransformer) restartChain(node *ast.Node) *ast.Node {
	f := tx.Factory()
	token := f.NewToken(ast.KindQuestionDotToken)
	switch node.Kind {
	case ast.KindPropertyAccessExpression:
		return f.UpdatePropertyAccessExpression(node.AsPropertyAccessExpression(), node.Expression(), token, node.Name(), node.Flags)
	case ast.KindElementAccessExpression:
		return f.UpdateElementAccessExpression(node.AsElementAccessExpression(), node.Expression(), token, node.AsElementAccessExpression().ArgumentExpression, node.Flags)
	case ast.KindCallExpression:
		call := node.AsCallExpression()
		return f.UpdateCallExpression(call, call.Expression, token, call.TypeArguments, call.Arguments, node.Flags)
	}
	return node
}

// emitMatch emits `typeof v === "string" ? (s => s.length)(v) : (rest => 0)(v)`. A value that isn't a variable is evaluated
// once, as the argument of a function: `(v => …)(read())`.
func (tx *ConversionTransformer) emitMatch(match *printer.Match, argument *ast.Expression) *ast.Expression {
	f := tx.Factory()
	value := tx.Visitor().VisitNode(argument)
	inner := ast.SkipParentheses(argument)
	isVariable := ast.IsIdentifier(inner) && value == argument
	var name *ast.IdentifierNode
	if isVariable {
		name = f.NewIdentifier(inner.Text())
		tx.EmitContext().SetOriginal(name, inner)
	} else {
		name = f.NewUniqueName("v")
	}
	calls := core.Map(match.Handlers, func(handler printer.MatchHandler) *ast.Expression {
		return tx.convert(handler.Result, tx.call(tx.Visitor().VisitNode(handler.Function), tx.convert(handler.Argument, name)))
	})
	var result *ast.Expression
	for i, call := range slices.Backward(calls) {
		if test := match.Handlers[i].Test; test == nil {
			result = call
		} else {
			result = tx.conditional(tx.test(test, name, false /*nested*/), call, result)
		}
	}
	if isVariable {
		return result
	}
	parameter := f.NewParameterDeclaration(nil, nil, name, nil, nil, nil)
	return tx.call(tx.arrow([]*ast.Node{parameter}, result), value)
}

// emitComparison emits `===` and `!==`.
func (tx *ConversionTransformer) emitComparison(node *ast.BinaryExpression, comparison *printer.Comparison) *ast.Expression {
	f := tx.Factory()
	left, right := tx.Visitor().VisitNode(node.Left), tx.Visitor().VisitNode(node.Right)
	isNegated := node.OperatorToken.Kind == ast.KindExclamationEqualsEqualsToken
	if comparison.IsLoose {
		return f.UpdateBinaryExpression(node, nil, left, nil, f.NewToken(core.IfElse(isNegated, ast.KindExclamationEqualsToken, ast.KindEqualsEqualsToken)), right)
	}
	if len(comparison.Literals) == 1 && !comparison.Literals[0].HasDecimal {
		value, visited, literal, bigInt := node.Left, left, node.Right, right
		if comparison.Literals[0].IsLeft {
			value, visited, literal, bigInt = literal, bigInt, value, visited
		}
		if number := tx.asNumber(ast.SkipParentheses(literal)); number != nil && isNumericLiteral(literal) {
			return tx.emitLiteralComparison(value, visited, bigInt, number, isNegated)
		}
	}
	var result *ast.Expression
	if e := (&comparisonEmitter{tx: tx, names: make(map[*printer.Comparison]*ast.IdentifierNode)}); e.countCalls(comparison) == 1 && !e.containsItself(comparison) {
		result = e.compare(comparison, left, right)
	} else {
		result = tx.call(f.NewParenthesizedExpression(e.compareFunction(comparison)), left, right)
	}
	if isNegated {
		return f.NewPrefixUnaryExpression(ast.KindExclamationToken, result)
	}
	return result
}

// emitDecimalOrder emits `compare(a, b) < 0` for `a < b`.
func (tx *ConversionTransformer) emitDecimalOrder(node *ast.BinaryExpression) *ast.Expression {
	f := tx.Factory()
	order := tx.call(tx.importFromRuntime("compare"), tx.Visitor().VisitNode(node.Left), tx.Visitor().VisitNode(node.Right))
	return f.UpdateBinaryExpression(node, nil, order, nil, node.OperatorToken, f.NewNumericLiteral("0", ast.TokenFlagsNone))
}

// emitLiteralComparison emits `v === 3n || v === 3`. A value that isn't a variable is evaluated once, as in emitMatch.
func (tx *ConversionTransformer) emitLiteralComparison(value *ast.Expression, visited *ast.Expression, bigInt *ast.Expression, number *ast.Expression, isNegated bool) *ast.Expression {
	f := tx.Factory()
	isVariable := ast.IsIdentifier(ast.SkipParentheses(value)) && visited == value
	name := visited
	if !isVariable {
		name = f.NewUniqueName("v")
	}
	operator := core.IfElse(isNegated, ast.KindExclamationEqualsEqualsToken, ast.KindEqualsEqualsEqualsToken)
	result := f.NewBinaryExpression(nil, f.NewBinaryExpression(nil, name, nil, f.NewToken(operator), bigInt), nil,
		f.NewToken(core.IfElse(isNegated, ast.KindAmpersandAmpersandToken, ast.KindBarBarToken)),
		f.NewBinaryExpression(nil, name, nil, f.NewToken(operator), number))
	if isVariable {
		return f.NewParenthesizedExpression(result)
	}
	return tx.call(tx.arrow([]*ast.Node{f.NewParameterDeclaration(nil, nil, name, nil, nil, nil)}, result), visited)
}

type comparisonEmitter struct {
	tx *ConversionTransformer
	// The functions around the current comparison that can be called for a recursive type
	names map[*printer.Comparison]*ast.IdentifierNode
}

// countCalls returns how often compare uses its operands.
func (e *comparisonEmitter) countCalls(comparison *printer.Comparison) int {
	if comparison.IsLoose {
		return 1
	}
	count := len(comparison.Literals) + len(comparison.Others)
	if count == 0 || len(comparison.Parts) != 0 || comparison.Rest != nil || len(comparison.Others) != 0 {
		count++
	}
	return count
}

func (e *comparisonEmitter) containsItself(comparison *printer.Comparison) bool {
	seen := make(map[*printer.Comparison]bool)
	var visit func(other *printer.Comparison) bool
	visit = func(other *printer.Comparison) bool {
		if other == nil {
			return false
		}
		if other == comparison && len(seen) != 0 {
			return true
		}
		if seen[other] {
			return false
		}
		seen[other] = true
		return visit(other.Rest) || core.Some(other.Others, visit) || core.Some(other.Parts, func(part printer.ComparisonPart) bool { return visit(part.Comparison) })
	}
	return visit(comparison)
}

// compare emits the comparison of two values. If countCalls is more than one, they have to be variables.
func (e *comparisonEmitter) compare(comparison *printer.Comparison, left *ast.Expression, right *ast.Expression) *ast.Expression {
	tx := e.tx
	f := tx.Factory()
	if comparison.IsLoose {
		return f.NewBinaryExpression(nil, left, nil, f.NewToken(ast.KindEqualsEqualsToken), right)
	}
	if len(comparison.Values) != 0 {
		// `(a === "x" || a === "y") && a === b`
		tests := core.Map(comparison.Values, func(value any) *ast.Expression {
			if text, ok := value.(string); ok {
				return f.NewStrictEqualityExpression(left, f.NewStringLiteral(text, ast.TokenFlagsNone))
			}
			return f.NewStrictEqualityExpression(left, core.IfElse(value == true, f.NewTrueExpression(), f.NewFalseExpression()))
		})
		return f.NewLogicalANDExpression(e.anyOf(tests), f.NewStrictEqualityExpression(left, right))
	}
	var results []*ast.Expression
	if e.countCalls(comparison) > len(comparison.Literals)+len(comparison.Others) {
		arguments := []*ast.Node{left, right}
		if len(comparison.Parts) != 0 || comparison.Rest != nil {
			properties := core.Map(comparison.Parts, func(part printer.ComparisonPart) *ast.Node {
				return f.NewPropertyAssignment(nil, tx.propertyName(part.Name), nil, nil, e.compareFunction(part.Comparison))
			})
			arguments = append(arguments, f.NewObjectLiteralExpression(f.NewNodeList(properties), false /*multiLine*/))
		}
		if comparison.Rest != nil {
			arguments = append(arguments, e.compareFunction(comparison.Rest))
		}
		results = append(results, tx.call(tx.importFromRuntime("equal"), arguments...))
	}
	for _, literal := range comparison.Literals {
		arguments := []*ast.Node{right, left}
		if !literal.IsLeft {
			arguments = []*ast.Node{left, right}
		}
		if literal.ExactNumber != "" {
			arguments = append(arguments, tx.call(tx.importFromRuntime("toDecimal"), f.NewStringLiteral(literal.ExactNumber, ast.TokenFlagsNone)))
		} else if literal.OnlyType != "" {
			arguments = append(arguments, f.NewVoidZeroExpression())
		}
		if literal.OnlyType != "" {
			arguments = append(arguments, f.NewStringLiteral(literal.OnlyType, ast.TokenFlagsNone))
		}
		results = append(results, tx.call(tx.importFromRuntime("equalLiteral"), arguments...))
	}
	for _, other := range comparison.Others {
		results = append(results, e.compare(other, left, right))
	}
	return e.anyOf(results)
}

func (e *comparisonEmitter) anyOf(expressions []*ast.Expression) *ast.Expression {
	f := e.tx.Factory()
	result := expressions[0]
	for _, expression := range expressions[1:] {
		result = f.NewLogicalORExpression(result, expression)
	}
	if len(expressions) > 1 {
		return f.NewParenthesizedExpression(result)
	}
	return result
}

// compareFunction emits `(a, b) => a == b`, or `function same(a, b) { … }` if the comparison contains itself.
func (e *comparisonEmitter) compareFunction(comparison *printer.Comparison) *ast.Expression {
	tx := e.tx
	f := tx.Factory()
	if name := e.names[comparison]; name != nil {
		return name
	}
	parameters := tx.parameters("a", "b")
	if !e.containsItself(comparison) {
		return tx.arrow(parameters.Nodes, e.compare(comparison, f.NewIdentifier("a"), f.NewIdentifier("b")))
	}
	name := f.NewUniqueName("same")
	e.names[comparison] = name
	defer delete(e.names, comparison)
	body := f.NewBlock(f.NewNodeList([]*ast.Node{f.NewReturnStatement(e.compare(comparison, f.NewIdentifier("a"), f.NewIdentifier("b")))}), false /*multiLine*/)
	return f.NewFunctionExpression(nil, nil, name, nil, parameters, nil, nil, body)
}

// visitFunction emits `(p) => { const { a } = convert(p); … }` for a parameter that is a pattern and has to be converted.
// The later parameters can depend on its variables, so their patterns and default values move with it.
func (tx *ConversionTransformer) visitFunction(node *ast.Node) *ast.Node {
	var visited *ast.Node
	if versions, isGeneric := tx.version.Versions[node]; !isGeneric {
		visited = tx.emitFunction(node)
	} else if len(versions) != 0 {
		visited = tx.emitVersion(node, versions[0])
	} else {
		// No version is used, and none is right for every type argument.
		visited = tx.updateFunction(node, tx.Factory().NewNodeList(nil), tx.Factory().NewBlock(tx.Factory().NewNodeList(nil), false /*multiLine*/))
	}
	if !ast.IsExpression(node) {
		return visited
	}
	return tx.convertAll(tx.getConversions(node), node, visited)
}

func (tx *ConversionTransformer) emitVersion(node *ast.Node, version *printer.FunctionVersion) *ast.Node {
	outer := tx.version
	tx.version = version
	defer func() { tx.version = outer }()
	return tx.emitFunction(node)
}

// emitFunction emits a function without the conversions of the function itself.
func (tx *ConversionTransformer) emitFunction(node *ast.Node) *ast.Node {
	first := slices.IndexFunc(node.Parameters(), func(parameter *ast.Node) bool { return len(tx.getConversions(parameter)) != 0 })
	visited := tx.Visitor().VisitEachChild(node)
	if first >= 0 {
		f := tx.Factory()
		var parameters []*ast.Node
		var statements []*ast.Statement
		for i, parameter := range visited.Parameters() {
			if i < first || ast.IsIdentifier(parameter.Name()) && parameter.Initializer() == nil {
				parameters = append(parameters, parameter)
				continue
			}
			name := f.NewUniqueName("p")
			declaration := parameter.AsParameterDeclaration()
			parameters = append(parameters, f.NewParameterDeclaration(nil, declaration.DotDotDotToken, name, nil, nil, nil))
			var value *ast.Expression = name
			if initializer := parameter.Initializer(); initializer != nil {
				value = tx.conditional(f.NewStrictEqualityExpression(name, f.NewVoidZeroExpression()), initializer, name)
			}
			value = tx.convertAll(tx.getConversions(node.Parameters()[i]), node.Parameters()[i], value)
			variable := f.NewVariableDeclaration(parameter.Name(), nil, nil, value)
			list := f.NewVariableDeclarationList(f.NewNodeList([]*ast.Node{variable}), ast.NodeFlagsConst)
			statements = append(statements, f.NewVariableStatement(nil, list))
		}
		visited = tx.updateFunction(visited, f.NewNodeList(parameters), tx.addStatements(visited.Body(), statements))
	}
	return visited
}

// visitFunctionDeclaration emits a function once for each of its versions. The first one keeps the name.
func (tx *ConversionTransformer) visitFunctionDeclaration(node *ast.Node) *ast.Node {
	if node.Body() == nil {
		return tx.Visitor().VisitEachChild(node)
	}
	nodes := []*ast.Node{tx.visitFunction(node)}
	if versions := tx.version.Versions[node]; len(versions) > 1 {
		for _, version := range versions[1:] {
			visited := tx.emitVersion(node, version).AsFunctionDeclaration()
			nodes = append(nodes, tx.Factory().NewFunctionDeclaration(nil, visited.AsteriskToken, tx.newVersionName(node.Name(), version), nil, visited.Parameters, nil, nil, visited.Body))
		}
	}
	if len(nodes) == 1 {
		return nodes[0]
	}
	return tx.Factory().NewSyntaxList(nodes)
}

// visitVariableStatement emits `const f = …; const f_1 = …;` for a function `f` with two versions.
func (tx *ConversionTransformer) visitVariableStatement(node *ast.Node) *ast.Node {
	f := tx.Factory()
	visited := tx.Visitor().VisitEachChild(node)
	declarations := node.AsVariableStatement().DeclarationList.AsVariableDeclarationList().Declarations.Nodes
	var nodes []*ast.Node
	for _, declaration := range declarations {
		if declaration.Initializer() == nil {
			continue
		}
		function := ast.SkipParentheses(declaration.Initializer())
		versions := tx.version.Versions[function]
		if len(versions) < 2 {
			continue
		}
		for _, version := range versions[1:] {
			variable := f.NewVariableDeclaration(tx.newVersionName(declaration.Name(), version), nil, nil, tx.emitVersion(function, version))
			nodes = append(nodes, f.NewVariableStatement(nil, f.NewVariableDeclarationList(f.NewNodeList([]*ast.Node{variable}), ast.NodeFlagsConst)))
		}
	}
	if len(nodes) == 0 {
		return visited
	}
	if len(declarations) > 1 {
		// The later declarations can already use them.
		return f.NewSyntaxList(append(nodes, visited))
	}
	return f.NewSyntaxList(slices.Insert(nodes, 0, visited))
}

// visitClass emits `class Email extends __Email`, whose constructor starts with `super();`.
func (tx *ConversionTransformer) visitClass(node *ast.Node) *ast.Node {
	f := tx.Factory()
	visited := tx.Visitor().VisitEachChild(node)
	class := visited.AsClassDeclaration()
	if !HasHiddenBase(node) {
		// This is an error.
		return visited
	}
	extends := f.NewHeritageClause(ast.KindExtendsKeyword, f.NewNodeList([]*ast.Node{f.NewExpressionWithTypeArguments(tx.getHiddenBase(node), nil)}))
	members := core.Map(class.Members.Nodes, func(member *ast.Node) *ast.Node {
		if !ast.IsConstructorDeclaration(member) || member.Body() == nil {
			return member
		}
		super := f.NewExpressionStatement(tx.call(f.NewKeywordExpression(ast.KindSuperKeyword)))
		return tx.updateFunction(member, member.ParameterList(), tx.addStatements(member.Body(), []*ast.Statement{super}))
	})
	list := f.NewNodeList(members)
	list.Loc = class.Members.Loc
	return f.UpdateClassDeclaration(class, class.Modifiers(), class.Name(), class.TypeParameters, f.NewNodeList([]*ast.Node{extends}), list)
}

// HasHiddenBase reports whether a class extends a hidden class. The other classes are errors.
func HasHiddenBase(class *ast.Node) bool {
	return ast.IsClassDeclaration(class) && class.Name() != nil && class.ClassLikeData().HeritageClauses == nil && !ast.HasSyntacticModifier(class, ast.ModifierFlagsAmbient)
}

// getHiddenBase returns the name under which this file imports the class that a class of the program extends. It is in a file of
// its own, see compiler/staticclasses.go.
func (tx *ConversionTransformer) getHiddenBase(class *ast.Node) *ast.IdentifierNode {
	name := class.Name().Text()
	return tx.importFromFile(&tx.classImports, ast.GetSourceFileOfNode(class), name, "__"+name)
}

// newVersionName returns the name of a version that isn't the first one.
func (tx *ConversionTransformer) newVersionName(name *ast.Node, version *printer.FunctionVersion) *ast.IdentifierNode {
	if tx.versionNames[version] == nil {
		tx.versionNames[version] = tx.Factory().NewUniqueName(name.Text())
	}
	return tx.versionNames[version]
}

// getVersionName returns the name of the version that a reference to a generic function stands for, or nil if it is the first
// one or the node is something else.
func (tx *ConversionTransformer) getVersionName(node *ast.Node) *ast.IdentifierNode {
	version := tx.version.Uses[node]
	if version == nil || version.Index == 0 && !version.IsCopy {
		return nil
	}
	if ast.IsPropertyAccessExpression(node) {
		node = node.Name()
	}
	return tx.newVersionName(node, version)
}

// getNameInCopy returns what an identifier in the copy of a function from another file becomes, or nil if it stays as it is.
func (tx *ConversionTransformer) getNameInCopy(node *ast.IdentifierNode) *ast.Expression {
	if tx.copied == nil {
		return nil
	}
	f := tx.Factory()
	if name, _ := tx.resolver.GetExportForCopies(node); name != "" {
		return tx.importForCopy(ast.GetSourceFileOfNode(node), name)
	}
	if ast.IsFunctionExpression(tx.copied) && tx.copied.Name() != nil && tx.copied.Name().Text() == node.Text() && tx.resolver.GetReferencedValueDeclaration(node) == tx.copied {
		// The copy of a function expression with a name has another name.
		return tx.versionNames[tx.version]
	}
	if _, ok := tx.file.Locals.Lookup(node.Text()); ok && tx.resolver.IsLibraryReference(node) {
		// This file has a variable with the name of something global.
		return f.NewPropertyAccessExpression(f.NewIdentifier("globalThis"), nil, f.NewIdentifier(node.Text()), ast.NodeFlagsNone)
	}
	return nil
}

// importForCopy returns the name under which this file imports something from another file.
func (tx *ConversionTransformer) importForCopy(file *ast.SourceFile, name string) *ast.IdentifierNode {
	return tx.importFromFile(&tx.copyImports, file, name, name)
}

func (tx *ConversionTransformer) importFromFile(imports *[]*fileImport, file *ast.SourceFile, name string, localName string) *ast.IdentifierNode {
	index := slices.IndexFunc(*imports, func(fileImport *fileImport) bool { return fileImport.file == file })
	if index < 0 {
		index = len(*imports)
		*imports = append(*imports, &fileImport{file: file, names: make(map[string]*ast.IdentifierNode)})
	}
	fileImport := (*imports)[index]
	if fileImport.names[name] == nil {
		specifier := tx.newImportSpecifier(name, localName)
		fileImport.names[name] = specifier.Name()
		fileImport.specifiers = append(fileImport.specifiers, specifier)
	}
	return fileImport.names[name]
}

// emitCopy emits a version of a function from another file as a function declaration, which is hoisted.
func (tx *ConversionTransformer) emitCopy(functionCopy printer.FunctionCopy) *ast.Node {
	f := tx.Factory()
	tx.copied = functionCopy.Function
	defer func() { tx.copied = nil }()
	visited := tx.emitVersion(functionCopy.Function, functionCopy.Version)
	body := visited.Body()
	if !ast.IsBlock(body) {
		body = f.NewBlock(f.NewNodeList([]*ast.Node{f.NewReturnStatement(body)}), false /*multiLine*/)
	}
	var asterisk *ast.TokenNode
	if data := visited.BodyData(); data != nil {
		asterisk = data.AsteriskToken
	}
	// The positions belong to the other file.
	return f.DeepCloneNode(f.NewFunctionDeclaration(nil, asterisk, tx.versionNames[functionCopy.Version], nil, visited.ParameterList(), nil, nil, body))
}

// newCopyExports emits `export { prefix as __prefix }` for what the copies in other files need.
func (tx *ConversionTransformer) newCopyExports(references []*ast.IdentifierNode) *ast.Node {
	f := tx.Factory()
	specifiers := core.Map(references, func(reference *ast.IdentifierNode) *ast.Node {
		name, _ := tx.resolver.GetExportForCopies(reference)
		local := f.NewIdentifier(reference.Text())
		tx.EmitContext().SetOriginal(local, reference)
		return f.NewExportSpecifier(false /*isTypeOnly*/, local, f.NewIdentifier(name))
	})
	return f.NewExportDeclaration(nil, false /*isTypeOnly*/, f.NewNamedExports(f.NewNodeList(specifiers)), nil, nil)
}

// getConversions returns the conversions of a node in the current version.
func (tx *ConversionTransformer) getConversions(node *ast.Node) []*printer.Conversion {
	conversions := tx.resolver.GetConversions(node)
	if !core.Some(conversions, func(conversion *printer.Conversion) bool { return conversion.Kind == printer.ConversionKindVersion }) {
		return conversions
	}
	var result []*printer.Conversion
	for _, conversion := range conversions {
		if conversion.Kind == printer.ConversionKindVersion {
			conversion = tx.version.Conversions[conversion]
		}
		if conversion != nil {
			result = append(result, conversion)
		}
	}
	return result
}

func (tx *ConversionTransformer) getComparison(node *ast.Node) *printer.Comparison {
	if comparison, ok := tx.version.Comparisons[node]; ok {
		return comparison
	}
	return tx.resolver.GetComparison(node)
}

func (tx *ConversionTransformer) getMatch(node *ast.Node) *printer.Match {
	if match := tx.version.Matches[node]; match != nil {
		return match
	}
	return tx.resolver.GetMatch(node)
}

// bigInt emits `3` as `3n`.
func (tx *ConversionTransformer) bigInt(node *ast.Node) *ast.Expression {
	literal := tx.Factory().NewBigIntLiteral(strings.ReplaceAll(scanner.GetTextOfNode(node), "_", "")+"n", ast.TokenFlagsNone)
	tx.EmitContext().SetOriginal(literal, node)
	literal.Loc = node.Loc
	return literal
}

// asNumber returns an expression that computes a `bigint` as a plain number, such as `3` or `xs.length - 1`, or nil if there
// is no simple one.
func (tx *ConversionTransformer) asNumber(node *ast.Node) *ast.Expression {
	f := tx.Factory()
	switch node.Kind {
	case ast.KindParenthesizedExpression:
		if number := tx.asNumber(node.Expression()); number != nil {
			return f.UpdateParenthesizedExpression(node.AsParenthesizedExpression(), number)
		}
	case ast.KindNumericLiteral:
		if scanner.IsWholeNumberLiteral(node) {
			return node
		}
	case ast.KindPrefixUnaryExpression:
		// There is no negative zero.
		if prefix := node.AsPrefixUnaryExpression(); prefix.Operator == ast.KindMinusToken && scanner.IsWholeNumberLiteral(prefix.Operand) {
			return core.IfElse(prefix.Operand.Text() == "0", prefix.Operand, node)
		}
	case ast.KindPropertyAccessExpression:
		if conversions := tx.getConversions(node); len(conversions) != 0 && conversions[0].Kind == printer.ConversionKindBigInt {
			return tx.Visitor().VisitEachChild(node)
		}
	case ast.KindBinaryExpression:
		binary := node.AsBinaryExpression()
		operator := binary.OperatorToken.Kind
		if operator != ast.KindPlusToken && operator != ast.KindMinusToken || !isSmallNumber(binary.Left) || !isSmallNumber(binary.Right) {
			return nil
		}
		left, right := tx.asNumber(binary.Left), tx.asNumber(binary.Right)
		if left != nil && right != nil {
			return f.UpdateBinaryExpression(binary, nil, left, nil, binary.OperatorToken, right)
		}
	}
	return nil
}

// isSmallNumber reports whether an operand is not a large literal, for which plain numbers could be rounded.
func isSmallNumber(node *ast.Node) bool {
	node = ast.SkipParentheses(node)
	if ast.IsPrefixUnaryExpression(node) {
		node = node.AsPrefixUnaryExpression().Operand
	}
	return !ast.IsNumericLiteral(node) || jsnum.FromString(node.Text()) <= math.MaxUint32
}

// addStatements adds statements to the start of the body of a function.
func (tx *ConversionTransformer) addStatements(body *ast.Node, statements []*ast.Statement) *ast.Node {
	f := tx.Factory()
	if ast.IsBlock(body) {
		list := f.NewNodeList(append(statements, body.Statements()...))
		list.Loc = body.AsBlock().Statements.Loc
		return f.UpdateBlock(body.AsBlock(), list, body.AsBlock().MultiLine)
	}
	return f.NewBlock(f.NewNodeList(append(statements, f.NewReturnStatement(body))), true /*multiLine*/)
}

// updateFunction replaces the parameters and the body of a function.
func (tx *ConversionTransformer) updateFunction(node *ast.Node, parameters *ast.NodeList, body *ast.Node) *ast.Node {
	f := tx.Factory()
	switch node.Kind {
	case ast.KindArrowFunction:
		function := node.AsArrowFunction()
		return f.UpdateArrowFunction(function, function.Modifiers(), nil, parameters, nil, nil, function.EqualsGreaterThanToken, body)
	case ast.KindFunctionExpression:
		function := node.AsFunctionExpression()
		return f.UpdateFunctionExpression(function, function.Modifiers(), nil, function.Name(), nil, parameters, nil, nil, body)
	case ast.KindFunctionDeclaration:
		function := node.AsFunctionDeclaration()
		return f.UpdateFunctionDeclaration(function, function.Modifiers(), nil, function.Name(), nil, parameters, nil, nil, body)
	case ast.KindConstructor:
		constructor := node.AsConstructorDeclaration()
		return f.UpdateConstructorDeclaration(constructor, constructor.Modifiers(), nil, parameters, nil, nil, body)
	case ast.KindMethodDeclaration:
		method := node.AsMethodDeclaration()
		return f.UpdateMethodDeclaration(method, method.Modifiers(), nil, method.Name(), nil, nil, parameters, nil, nil, body)
	}
	// Other functions are not allowed.
	return node
}

func (tx *ConversionTransformer) visitSourceFile(file *ast.SourceFile) *ast.Node {
	if file.IsDeclarationFile {
		return file.AsNode()
	}
	tx.baseName = "__convert"
	tx.names = make(map[*printer.Conversion]*ast.IdentifierNode)
	tx.testNames = make(map[*printer.ConversionTest]*ast.IdentifierNode)
	tx.functions = nil
	tx.labelName = nil
	tx.bindName = nil
	tx.getName = nil
	tx.runtimeImports = make(map[string]*ast.Node)
	tx.versionNames = make(map[*printer.FunctionVersion]*ast.IdentifierNode)
	tx.file = file
	tx.copyImports = nil
	tx.classImports = nil
	if tx.version = tx.resolver.GetVersions(file); tx.version == nil {
		tx.version = &printer.FunctionVersion{}
	}

	for _, functionCopy := range tx.version.Copies {
		tx.EmitContext().AddCopiedFile(ast.GetSourceFileOfNode(functionCopy.Function))
		tx.newVersionName(functionCopy.Name, functionCopy.Version)
	}

	node := tx.Visitor().VisitEachChild(file.AsNode())
	copies := core.Map(tx.version.Copies, tx.emitCopy)
	if len(tx.functions) == 0 && len(tx.runtimeImports) == 0 && len(tx.classImports) == 0 && len(copies) == 0 && len(tx.version.Exports) == 0 {
		return node
	}
	updated := node.AsSourceFile()
	nodes := slices.Concat(updated.Statements.Nodes, copies, tx.functions)
	if len(tx.version.Exports) != 0 {
		nodes = append(nodes, tx.newCopyExports(tx.version.Exports))
	}
	if len(tx.copyImports) != 0 {
		// The program's own imports come first, because their order decides which file runs first.
		index := len(updated.Statements.Nodes)
		for index > 0 && !ast.IsImportDeclaration(nodes[index-1]) {
			index--
		}
		nodes = slices.Insert(nodes, index, core.Map(tx.copyImports, func(copyImport *fileImport) *ast.Node {
			return tx.newImport(copyImport.specifiers, tx.getModuleSpecifier(copyImport.file))
		})...)
	}
	// These files run no code of the program, so they can come first.
	nodes = slices.Insert(nodes, 0, core.Map(tx.classImports, func(classImport *fileImport) *ast.Node {
		return tx.newImport(classImport.specifiers, tx.getClassesSpecifier(classImport.file))
	})...)
	if len(tx.runtimeImports) != 0 {
		nodes = slices.Insert(nodes, 0, tx.newRuntimeImport())
	}
	statements := tx.Factory().NewNodeList(nodes)
	statements.Loc = updated.Statements.Loc
	return tx.Factory().UpdateSourceFile(updated, statements, updated.EndOfFileToken)
}

// importFromRuntime returns the name under which the file imports a class, function or object of the runtime.
func (tx *ConversionTransformer) importFromRuntime(name string) *ast.IdentifierNode {
	specifier := tx.runtimeImports[name]
	if specifier == nil {
		specifier = tx.newImportSpecifier(name, "__"+name)
		tx.runtimeImports[name] = specifier
	}
	return specifier.Name()
}

// newImportSpecifier returns `name as localName`, where the local name is changed if the file already uses it.
func (tx *ConversionTransformer) newImportSpecifier(name string, localName string) *ast.Node {
	f := tx.Factory()
	local := f.NewUniqueNameEx(localName, printer.AutoGenerateOptions{
		Flags: printer.GeneratedIdentifierFlagsOptimistic | printer.GeneratedIdentifierFlagsAllowNameSubstitution,
	})
	specifier := f.NewImportSpecifier(false /*isTypeOnly*/, f.NewIdentifier(name), local)
	tx.resolver.SetReferencedImportDeclaration(local, specifier)
	return specifier
}

// newRuntimeImport emits `import { Error as __Error } from "./ts-static-runtime.mjs"`.
func (tx *ConversionTransformer) newRuntimeImport() *ast.Node {
	var specifiers []*ast.Node
	for _, name := range slices.Sorted(maps.Keys(tx.runtimeImports)) {
		specifiers = append(specifiers, tx.runtimeImports[name])
	}
	return tx.newImport(specifiers, tx.useRuntime())
}

func (tx *ConversionTransformer) newImport(specifiers []*ast.Node, moduleSpecifier string) *ast.Node {
	f := tx.Factory()
	clause := f.NewImportClause(ast.KindUnknown, nil, f.NewNamedImports(f.NewNodeList(specifiers)))
	declaration := f.NewImportDeclaration(nil, clause, f.NewStringLiteral(moduleSpecifier, ast.TokenFlagsNone), nil)
	ast.SetParentInChildren(declaration)
	return declaration
}

// convert applies a conversion to a value. The value may be evaluated only once.
func (tx *ConversionTransformer) convert(conversion *printer.Conversion, value *ast.Expression) *ast.Expression {
	if conversion == nil {
		return value
	}
	if conversion.Kind == printer.ConversionKindLabel {
		return tx.call(tx.getLabelFunction(), value, tx.number(conversion.Label))
	}
	if conversion.Kind == printer.ConversionKindBind {
		return tx.bind(conversion, value)
	}
	if conversion.Kind == printer.ConversionKindGet {
		return tx.callWithAccess(tx.getGetFunction(), value)
	}
	if conversion.Kind == printer.ConversionKindBigInt {
		return tx.call(tx.global("BigInt"), value)
	}
	if conversion.ExactNumber != "" && isNumericLiteral(value) {
		return tx.exactDecimal(conversion)
	}
	return tx.call(tx.getFunction(conversion), value)
}

func isNumericLiteral(node *ast.Node) bool {
	node = ast.SkipParentheses(node)
	return ast.IsNumericLiteral(node) || ast.IsPrefixUnaryExpression(node) && ast.IsNumericLiteral(node.AsPrefixUnaryExpression().Operand)
}

// exactDecimal emits `__toDecimal("0.10000000000000000001")` for a literal whose value is rounded.
func (tx *ConversionTransformer) exactDecimal(conversion *printer.Conversion) *ast.Expression {
	return tx.call(tx.importFromRuntime("toDecimal"), tx.Factory().NewStringLiteral(conversion.ExactNumber, ast.TokenFlagsNone))
}

// getLabelFunction returns the name of a function that gives a function a label. The new function keeps the original one,
// so that another label doesn't add another layer.
//
//	function __label(f, label) {
//	    const original = f.original ?? f;
//	    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
//	}
func (tx *ConversionTransformer) getLabelFunction() *ast.IdentifierNode {
	if tx.labelName != nil {
		return tx.labelName
	}
	f := tx.Factory()
	tx.labelName = f.NewUniqueName(strings.Replace(tx.baseName, "convert", "label", 1))
	function, label, original, arguments := f.NewIdentifier("f"), f.NewIdentifier("label"), f.NewIdentifier("original"), f.NewIdentifier("a")
	value := f.NewBinaryExpression(nil, tx.access(function, "original"), nil, f.NewToken(ast.KindQuestionQuestionToken), function)
	variable := f.NewVariableDeclaration(original, nil, nil, value)
	rest := f.NewParameterDeclaration(nil, f.NewToken(ast.KindDotDotDotToken), arguments, nil, nil, nil)
	wrapper := tx.arrow([]*ast.Node{rest}, tx.call(original, f.NewSpreadElement(arguments)))
	descriptors := tx.object("label", tx.object("value", label), "original", tx.object("value", original))
	body := f.NewBlock(f.NewNodeList([]*ast.Node{
		f.NewVariableStatement(nil, f.NewVariableDeclarationList(f.NewNodeList([]*ast.Node{variable}), ast.NodeFlagsConst)),
		f.NewReturnStatement(tx.callGlobal("Object", "defineProperties", []*ast.Node{wrapper, descriptors})),
	}), true /*multiLine*/)
	tx.functions = append(tx.functions, f.NewFunctionDeclaration(nil, nil, tx.labelName, nil, tx.parameters("f", "label"), nil, nil, body))
	return tx.labelName
}

// bind emits `__bind(v, "a")` for `v.a`, and gives the function a label if it needs one.
func (tx *ConversionTransformer) bind(conversion *printer.Conversion, access *ast.Expression) *ast.Expression {
	result := tx.callWithAccess(tx.getBindFunction(), access)
	if conversion.HasLabel {
		result = tx.call(tx.getLabelFunction(), result, tx.number(conversion.Label))
	}
	return result
}

// callWithAccess emits `f(v, "a")` for `v.a`. In an optional chain, a key that isn't a variable or literal is evaluated only
// if the value isn't null or undefined.
func (tx *ConversionTransformer) callWithAccess(function *ast.IdentifierNode, access *ast.Expression) *ast.Expression {
	f := tx.Factory()
	if ast.IsPropertyAccessExpression(access) {
		return tx.call(function, access.Expression(), f.NewStringLiteral(access.Name().Text(), ast.TokenFlagsNone))
	}
	key := access.AsElementAccessExpression().ArgumentExpression
	if !ast.IsOptionalChain(access) || ast.IsIdentifier(key) || ast.IsLiteralExpression(key) {
		return tx.call(function, access.Expression(), key)
	}
	value := f.NewUniqueName("v")
	isMissing := f.NewBinaryExpression(nil, value, nil, f.NewToken(ast.KindEqualsEqualsToken), f.NewKeywordExpression(ast.KindNullKeyword))
	parameter := f.NewParameterDeclaration(nil, nil, value, nil, nil, nil)
	return tx.call(tx.arrow([]*ast.Node{parameter}, tx.conditional(isMissing, f.NewVoidZeroExpression(), tx.call(function, value, key))), access.Expression())
}

// getProperty emits `__get(v, "constructor")` for a property that is only inherited if it is missing.
func (tx *ConversionTransformer) getProperty(value *ast.Expression, name string) *ast.Expression {
	return tx.call(tx.getGetFunction(), value, tx.Factory().NewStringLiteral(name, ast.TokenFlagsNone))
}

// getGetFunction returns the name of a function that reads a property which can be missing. The value can also be undefined at
// the end of an optional chain. Values that aren't records inherit only what their types mention.
//
//	function __get(v, name) {
//	    const p = v?.[name];
//	    return p === undefined || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : undefined;
//	}
func (tx *ConversionTransformer) getGetFunction() *ast.IdentifierNode {
	if tx.getName != nil {
		return tx.getName
	}
	f := tx.Factory()
	tx.getName = f.NewUniqueName(strings.Replace(tx.baseName, "convert", "get", 1))
	value, name, property := f.NewIdentifier("v"), f.NewIdentifier("name"), f.NewIdentifier("p")
	access := f.NewElementAccessExpression(value, f.NewToken(ast.KindQuestionDotToken), name, ast.NodeFlagsOptionalChain)
	variable := f.NewVariableDeclaration(property, nil, nil, access)
	isRight := f.NewLogicalORExpression(
		f.NewLogicalORExpression(
			f.NewStrictEqualityExpression(property, f.NewVoidZeroExpression()),
			tx.callGlobal("Object", "hasOwn", []*ast.Node{value, name})),
		f.NewStrictInequalityExpression(
			tx.callGlobal("Object", "getPrototypeOf", []*ast.Node{value}),
			tx.access(tx.global("Object"), "prototype")))
	body := f.NewBlock(f.NewNodeList([]*ast.Node{
		f.NewVariableStatement(nil, f.NewVariableDeclarationList(f.NewNodeList([]*ast.Node{variable}), ast.NodeFlagsConst)),
		f.NewReturnStatement(tx.conditional(isRight, property, f.NewVoidZeroExpression())),
	}), true /*multiLine*/)
	tx.functions = append(tx.functions, f.NewFunctionDeclaration(nil, nil, tx.getName, nil, tx.parameters("v", "name"), nil, nil, body))
	return tx.getName
}

// getBindFunction returns the name of a function that reads a method without calling it. The value can also be undefined at
// the end of an optional chain, or a record. The functions in a record are its own properties, and stay as they are.
//
//	function __bind(v, name) {
//	    const f = v?.[name];
//	    return f === undefined || Object.hasOwn(v, name) ? f : f.bind(v);
//	}
func (tx *ConversionTransformer) getBindFunction() *ast.IdentifierNode {
	if tx.bindName != nil {
		return tx.bindName
	}
	f := tx.Factory()
	tx.bindName = f.NewUniqueName(strings.Replace(tx.baseName, "convert", "bind", 1))
	value, name, function := f.NewIdentifier("v"), f.NewIdentifier("name"), f.NewIdentifier("f")
	access := f.NewElementAccessExpression(value, f.NewToken(ast.KindQuestionDotToken), name, ast.NodeFlagsOptionalChain)
	variable := f.NewVariableDeclaration(function, nil, nil, access)
	isBound := f.NewLogicalORExpression(
		f.NewStrictEqualityExpression(function, f.NewVoidZeroExpression()),
		tx.callGlobal("Object", "hasOwn", []*ast.Node{value, name}))
	bound := f.NewMethodCall(function, f.NewIdentifier("bind"), []*ast.Node{value})
	body := f.NewBlock(f.NewNodeList([]*ast.Node{
		f.NewVariableStatement(nil, f.NewVariableDeclarationList(f.NewNodeList([]*ast.Node{variable}), ast.NodeFlagsConst)),
		f.NewReturnStatement(tx.conditional(isBound, function, bound)),
	}), true /*multiLine*/)
	tx.functions = append(tx.functions, f.NewFunctionDeclaration(nil, nil, tx.bindName, nil, tx.parameters("v", "name"), nil, nil, body))
	return tx.bindName
}

// object emits an object literal with the given names and values.
func (tx *ConversionTransformer) object(name string, value *ast.Expression, others ...any) *ast.Expression {
	f := tx.Factory()
	properties := []*ast.Node{f.NewPropertyAssignment(nil, tx.propertyName(name), nil, nil, value)}
	for i := 0; i < len(others); i += 2 {
		properties = append(properties, f.NewPropertyAssignment(nil, tx.propertyName(others[i].(string)), nil, nil, others[i+1].(*ast.Node)))
	}
	return f.NewObjectLiteralExpression(f.NewNodeList(properties), false)
}

// getFunction returns the function that carries out a conversion.
func (tx *ConversionTransformer) getFunction(conversion *printer.Conversion) *ast.Expression {
	for conversion.Kind == printer.ConversionKindUnion && len(conversion.Cases) == 1 {
		conversion = conversion.Cases[0].Conversion
	}
	if conversion.Kind == printer.ConversionKindDouble {
		return tx.global("Number")
	}
	if conversion.Kind == printer.ConversionKindDecimal && conversion.ExactNumber == "" {
		return tx.importFromRuntime("toDecimal")
	}
	if name := tx.names[conversion]; name != nil {
		return name
	}
	f := tx.Factory()
	name := f.NewUniqueName(tx.baseName)
	tx.names[conversion] = name

	// Reserve the position, so that the functions are in the order of their names.
	index := len(tx.functions)
	tx.functions = append(tx.functions, nil)
	parameter := "v"
	if conversion.Kind == printer.ConversionKindFunction || conversion.Kind == printer.ConversionKindLabel {
		parameter = "f"
	}
	body := f.NewBlock(f.NewNodeList(tx.getBody(conversion, f.NewIdentifier(parameter))), true /*multiLine*/)
	tx.functions[index] = f.NewFunctionDeclaration(nil, nil, name, nil, tx.parameters(parameter), nil, nil, body)
	return name
}

func (tx *ConversionTransformer) getBody(conversion *printer.Conversion, value *ast.Expression) []*ast.Statement {
	f := tx.Factory()
	var result *ast.Expression
	switch conversion.Kind {
	case printer.ConversionKindRecord:
		result = tx.convertRecord(conversion, value)
	case printer.ConversionKindDictionary:
		result = tx.convertDictionary(conversion, value)
	case printer.ConversionKindArray:
		result = tx.convertArray(conversion, value)
	case printer.ConversionKindParts:
		result = tx.splitText(conversion, value)
	case printer.ConversionKindFunction:
		result = tx.convertFunction(conversion, value)
		if conversion.HasLabel {
			label := tx.object("value", tx.number(conversion.Label))
			result = tx.callGlobal("Object", "defineProperty", []*ast.Node{result, f.NewStringLiteral("label", ast.TokenFlagsNone), label})
		}
	case printer.ConversionKindLabel:
		// This function is only used as a callback.
		result = tx.convert(conversion, value)
	case printer.ConversionKindUnion:
		for _, unionCase := range slices.Backward(conversion.Cases) {
			converted := tx.convert(unionCase.Conversion, value)
			if unionCase.Test == nil {
				result = converted
			} else {
				result = tx.conditional(tx.test(unionCase.Test, value, false /*nested*/), converted, result)
			}
		}
	case printer.ConversionKindDecimal:
		result = tx.exactDecimal(conversion)
	case printer.ConversionKindVoid:
		// The value has been evaluated, and its result is dropped.
		return nil
	default:
		panic("Unhandled conversion")
	}
	return []*ast.Statement{f.NewReturnStatement(result)}
}

// splitText emits `__splitText(v, /^([+-]?\d+)(px|%)$/, 2, [[0, BigInt], [1]])`. Each group of the regular expression has the
// index of its part, and a function that makes the part from its text, if it isn't the text itself.
func (tx *ConversionTransformer) splitText(conversion *printer.Conversion, value *ast.Expression) *ast.Expression {
	f := tx.Factory()
	arrow := func(body func(text *ast.Expression) *ast.Expression) *ast.Expression {
		name := f.NewIdentifier("t")
		return tx.arrow([]*ast.Node{f.NewParameterDeclaration(nil, nil, name, nil, nil, nil)}, body(name))
	}
	slots := core.Map(conversion.Slots, func(slot printer.TextSlot) *ast.Node {
		elements := []*ast.Node{tx.number(slot.Index)}
		var read *ast.Expression
		switch slot.Kind {
		case printer.TextSlotKindDouble:
			read = tx.global("Number")
		case printer.TextSlotKindBigInt:
			read = tx.global("BigInt")
		case printer.TextSlotKindDecimal:
			read = tx.importFromRuntime("toDecimal")
		case printer.TextSlotKindBoolean:
			read = arrow(func(text *ast.Expression) *ast.Expression {
				return f.NewStrictEqualityExpression(text, f.NewStringLiteral("true", ast.TokenFlagsNone))
			})
		case printer.TextSlotKindUndefined:
			read = arrow(func(*ast.Expression) *ast.Expression { return f.NewVoidZeroExpression() })
		case printer.TextSlotKindNull:
			read = arrow(func(*ast.Expression) *ast.Expression { return f.NewKeywordExpression(ast.KindNullKeyword) })
		}
		if converted := conversion.Elements[slot.Index]; converted != nil {
			if read == nil && converted.Kind != printer.ConversionKindLabel && converted.Kind != printer.ConversionKindBind {
				read = tx.getFunction(converted)
			} else {
				inner := read
				read = arrow(func(text *ast.Expression) *ast.Expression {
					if inner != nil {
						text = tx.call(inner, text)
					}
					return tx.convert(converted, text)
				})
			}
		}
		if read != nil {
			elements = append(elements, read)
		}
		return f.NewArrayLiteralExpression(f.NewNodeList(elements), false /*multiLine*/)
	})
	pattern := f.NewRegularExpressionLiteral("/"+conversion.Pattern+"/", ast.TokenFlagsNone)
	result := tx.call(tx.importFromRuntime("splitText"), value, pattern, tx.number(len(conversion.Elements)), f.NewArrayLiteralExpression(f.NewNodeList(slots), false /*multiLine*/))
	if conversion.KeepsRest {
		isString := f.NewStrictEqualityExpression(f.NewTypeOfExpression(value), f.NewStringLiteral("string", ast.TokenFlagsNone))
		return tx.conditional(isString, result, value)
	}
	return result
}

// convertRecord emits `{ a: v.a, ...(Object.hasOwn(v, "b") && { b: v.b }) }`. A result without a prototype starts with
// `__proto__: null`.
func (tx *ConversionTransformer) convertRecord(conversion *printer.Conversion, value *ast.Expression) *ast.Expression {
	f := tx.Factory()
	var properties []*ast.Node
	if conversion.NoPrototype {
		properties = append(properties, tx.noPrototype())
	}
	if conversion.KeepsOthers {
		properties = append(properties, f.NewSpreadAssignment(value))
	}
	for _, property := range conversion.Properties {
		access := tx.access(value, property.Name)
		if !property.Optional && printer.IsInheritedProperty(property.Name) {
			// It can still be missing if the result has it with the value undefined.
			access = tx.getProperty(value, property.Name)
		}
		assignment := f.NewPropertyAssignment(nil, tx.propertyName(property.Name), nil, nil, tx.convert(property.Conversion, access))
		if !property.Optional && !property.OmitsUndefined {
			properties = append(properties, assignment)
			continue
		}
		var isPresent *ast.Expression
		if property.Optional {
			isPresent = tx.hasOwn(value, property.Name)
		}
		if property.OmitsUndefined {
			isDefined := f.NewStrictInequalityExpression(access, f.NewVoidZeroExpression())
			if isPresent == nil {
				isPresent = isDefined
			} else {
				isPresent = f.NewLogicalANDExpression(isPresent, isDefined)
			}
		}
		object := f.NewObjectLiteralExpression(f.NewNodeList([]*ast.Node{assignment}), false)
		properties = append(properties, f.NewSpreadAssignment(f.NewParenthesizedExpression(f.NewLogicalANDExpression(isPresent, object))))
	}
	return f.NewObjectLiteralExpression(f.NewNodeList(properties), false)
}

// noPrototype emits `__proto__: null`, which makes an object literal inherit nothing.
func (tx *ConversionTransformer) noPrototype() *ast.Node {
	f := tx.Factory()
	return f.NewPropertyAssignment(nil, f.NewIdentifier("__proto__"), nil, nil, f.NewKeywordExpression(ast.KindNullKeyword))
}

func (tx *ConversionTransformer) hasOwn(value *ast.Expression, name string) *ast.Expression {
	f := tx.Factory()
	return tx.callGlobal("Object", "hasOwn", []*ast.Node{value, f.NewStringLiteral(name, ast.TokenFlagsNone)})
}

// convertDictionary emits `Object.fromEntries(Object.entries(v).map(([k, e]) => [k, convert(e)]))`. A result without a
// prototype is `{ __proto__: null, ...v }`, where v is converted only if something changes.
func (tx *ConversionTransformer) convertDictionary(conversion *printer.Conversion, value *ast.Expression) *ast.Expression {
	f := tx.Factory()
	if conversion.NoPrototype {
		if conversion.OmitsUndefined || conversion.Rest != nil || core.Some(conversion.Properties, func(property printer.ConversionProperty) bool { return property.Conversion != nil }) {
			inner := *conversion
			inner.NoPrototype = false
			value = tx.convertDictionary(&inner, value)
		}
		return f.NewObjectLiteralExpression(f.NewNodeList([]*ast.Node{tx.noPrototype(), f.NewSpreadAssignment(value)}), false)
	}
	key, element := f.NewIdentifier("k"), f.NewIdentifier("e")
	result := tx.convert(conversion.Rest, element)
	for _, property := range slices.Backward(conversion.Properties) {
		if property.Conversion == conversion.Rest {
			continue
		}
		result = tx.conditional(
			f.NewStrictEqualityExpression(key, f.NewStringLiteral(property.Name, ast.TokenFlagsNone)),
			tx.convert(property.Conversion, element),
			result)
	}
	pair := f.NewArrayLiteralExpression(f.NewNodeList([]*ast.Node{key, result}), false)
	entries := tx.callGlobal("Object", "entries", []*ast.Node{value})
	if conversion.OmitsUndefined {
		isDefined := f.NewStrictInequalityExpression(element, f.NewVoidZeroExpression())
		entries = f.NewMethodCall(entries, f.NewIdentifier("filter"), []*ast.Node{tx.arrow([]*ast.Node{tx.entryParameter(key, element)}, isDefined)})
	}
	mapped := f.NewMethodCall(entries, f.NewIdentifier("map"), []*ast.Node{tx.arrow([]*ast.Node{tx.entryParameter(key, element)}, pair)})
	return tx.callGlobal("Object", "fromEntries", []*ast.Node{mapped})
}

// convertArray emits `v.map(convert)`, or `v.map((e, i) => i === 0 ? convert(e) : e)` for tuples.
func (tx *ConversionTransformer) convertArray(conversion *printer.Conversion, value *ast.Expression) *ast.Expression {
	f := tx.Factory()
	element, index := f.NewIdentifier("e"), f.NewIdentifier("i")
	result := tx.convert(conversion.Rest, element)
	isUniform := true
	for i, elementConversion := range slices.Backward(conversion.Elements) {
		if elementConversion == conversion.Rest {
			continue
		}
		isUniform = false
		result = tx.conditional(
			f.NewStrictEqualityExpression(index, tx.number(i)),
			tx.convert(elementConversion, element),
			result)
	}
	var callback *ast.Expression
	if isUniform {
		callback = tx.getFunction(conversion.Rest)
	} else {
		callback = tx.arrow(tx.parameters("e", "i").Nodes, result)
	}
	if conversion.IsString {
		value = f.NewArrayLiteralExpression(f.NewNodeList([]*ast.Node{f.NewSpreadElement(value)}), false)
	}
	return f.NewMethodCall(value, f.NewIdentifier("map"), []*ast.Node{callback})
}

// convertFunction emits `(a, b, ...r) => convert(f(convert(a), b, ...r.map(convert)))`. Only the declared
// arguments are passed on.
func (tx *ConversionTransformer) convertFunction(conversion *printer.Conversion, value *ast.Expression) *ast.Expression {
	f := tx.Factory()
	var parameters, arguments []*ast.Node
	for i, element := range conversion.Elements {
		name := fmt.Sprintf("a%d", i+1)
		parameters = append(parameters, tx.parameters(name).Nodes...)
		arguments = append(arguments, tx.convert(element, f.NewIdentifier(name)))
	}
	if conversion.HasRest {
		rest := f.NewIdentifier("r")
		parameters = append(parameters, f.NewParameterDeclaration(nil, f.NewToken(ast.KindDotDotDotToken), rest, nil, nil, nil))
		var converted *ast.Expression = rest
		if conversion.Rest != nil {
			converted = f.NewMethodCall(rest, f.NewIdentifier("map"), []*ast.Node{tx.getFunction(conversion.Rest)})
		}
		arguments = append(arguments, f.NewSpreadElement(converted))
	}
	call := tx.call(value, arguments...)
	if conversion.DropResult {
		return tx.arrow(parameters, f.NewBlock(f.NewNodeList([]*ast.Node{f.NewExpressionStatement(call)}), false))
	}
	return tx.arrow(parameters, tx.convert(conversion.Result, call))
}

// test emits a test of a value. If nested is set, the value is a part of the tested value, and is missing or of
// another kind in some members of the union. The result doesn't matter for them, but the test must not throw.
func (tx *ConversionTransformer) test(test *printer.ConversionTest, value *ast.Expression, nested bool) *ast.Expression {
	f := tx.Factory()
	isArray := func() *ast.Expression { return tx.callGlobal("Array", "isArray", []*ast.Node{value}) }
	switch test.Kind {
	case printer.ConversionTestKindAll, printer.ConversionTestKindAny:
		var result *ast.Expression
		for _, operand := range test.Operands {
			expression := tx.test(operand, value, nested)
			if len(operand.Operands) > 1 || ast.IsBinaryExpression(expression) && expression.AsBinaryExpression().OperatorToken.Kind == ast.KindBarBarToken {
				expression = f.NewParenthesizedExpression(expression)
			}
			switch {
			case result == nil:
				result = expression
			case test.Kind == printer.ConversionTestKindAll:
				result = f.NewLogicalANDExpression(result, expression)
			default:
				result = f.NewLogicalORExpression(result, expression)
			}
		}
		return result
	case printer.ConversionTestKindKnown:
		return tx.test(test.Operands[0], value, false /*nested*/)
	case printer.ConversionTestKindFunction:
		return tx.call(tx.getTestFunction(test), value)
	case printer.ConversionTestKindProperty:
		access := tx.access(value, test.Text)
		if printer.IsInheritedProperty(test.Text) {
			access = tx.getProperty(value, test.Text)
		} else if nested {
			access = tx.optionalAccess(value, test.Text)
		}
		return tx.test(test.Operands[0], access, true /*nested*/)
	case printer.ConversionTestKindEvery:
		callback := tx.arrow(tx.parameters("e").Nodes, tx.test(test.Operands[0], f.NewIdentifier("e"), true /*nested*/))
		elements := value
		if test.Length != 0 {
			elements = f.NewMethodCall(value, f.NewIdentifier("slice"), []*ast.Node{tx.number(test.Length)})
		}
		every := f.NewMethodCall(elements, f.NewIdentifier("every"), []*ast.Node{callback})
		if nested {
			return f.NewLogicalANDExpression(isArray(), every)
		}
		return every
	case printer.ConversionTestKindEveryOther:
		return tx.testOtherProperties(test, value, nested)
	case printer.ConversionTestKindLonger, printer.ConversionTestKindNotLonger:
		length := tx.access(value, "length")
		if nested {
			length = tx.optionalAccess(value, "length")
		}
		operator := core.IfElse(test.Kind == printer.ConversionTestKindLonger, ast.KindGreaterThanToken, ast.KindLessThanEqualsToken)
		return f.NewBinaryExpression(nil, length, nil, f.NewToken(operator), tx.number(test.Length))
	case printer.ConversionTestKindHas, printer.ConversionTestKindHasNot:
		if nested {
			value = tx.orEmpty(value)
		}
		has := tx.hasOwn(value, test.Text)
		if test.Kind == printer.ConversionTestKindHas {
			return has
		}
		return f.NewPrefixUnaryExpression(ast.KindExclamationToken, has)
	case printer.ConversionTestKindTypeof:
		return f.NewStrictEqualityExpression(f.NewTypeOfExpression(value), f.NewStringLiteral(test.Text, ast.TokenFlagsNone))
	case printer.ConversionTestKindEquals:
		return f.NewStrictEqualityExpression(value, tx.literal(test.Value))
	case printer.ConversionTestKindMatches:
		pattern := f.NewRegularExpressionLiteral("/"+test.Text+"/", ast.TokenFlagsNone)
		matches := f.NewMethodCall(pattern, f.NewIdentifier("test"), []*ast.Node{value})
		if nested {
			// JavaScript would turn any other value into a text.
			isString := f.NewStrictEqualityExpression(f.NewTypeOfExpression(value), f.NewStringLiteral("string", ast.TokenFlagsNone))
			return f.NewLogicalANDExpression(isString, matches)
		}
		return matches
	case printer.ConversionTestKindLabel:
		label := tx.access(value, "label")
		if nested {
			label = tx.optionalAccess(value, "label")
		}
		return f.NewStrictEqualityExpression(label, tx.number(test.Label))
	case printer.ConversionTestKindNull:
		return f.NewStrictEqualityExpression(value, f.NewKeywordExpression(ast.KindNullKeyword))
	case printer.ConversionTestKindNotNull:
		return f.NewStrictInequalityExpression(value, f.NewKeywordExpression(ast.KindNullKeyword))
	case printer.ConversionTestKindUndefined:
		return f.NewStrictEqualityExpression(value, f.NewVoidZeroExpression())
	case printer.ConversionTestKindArray:
		return isArray()
	case printer.ConversionTestKindNotArray:
		return f.NewPrefixUnaryExpression(ast.KindExclamationToken, isArray())
	case printer.ConversionTestKindInstance:
		if test.Class != nil {
			return f.NewBinaryExpression(nil, value, nil, f.NewToken(ast.KindInstanceOfKeyword), tx.getHiddenBase(test.Class))
		}
		return f.NewBinaryExpression(nil, value, nil, f.NewToken(ast.KindInstanceOfKeyword), tx.importFromRuntime(test.Text))
	case printer.ConversionTestKindNotNominal:
		isInstance := f.NewBinaryExpression(nil, value, nil, f.NewToken(ast.KindInstanceOfKeyword), tx.importFromRuntime("Class"))
		return f.NewPrefixUnaryExpression(ast.KindExclamationToken, f.NewParenthesizedExpression(isInstance))
	}
	panic("Unhandled conversion test")
}

// getTestFunction returns the name of the function that carries out a test of a recursive type.
func (tx *ConversionTransformer) getTestFunction(test *printer.ConversionTest) *ast.IdentifierNode {
	if name := tx.testNames[test]; name != nil {
		return name
	}
	f := tx.Factory()
	name := f.NewUniqueName(strings.Replace(tx.baseName, "convert", "fits", 1))
	tx.testNames[test] = name
	// Reserve the position, so that the functions are in the order of their names.
	index := len(tx.functions)
	tx.functions = append(tx.functions, nil)
	result := f.NewReturnStatement(tx.test(test.Operands[0], f.NewIdentifier("v"), false /*nested*/))
	body := f.NewBlock(f.NewNodeList([]*ast.Node{result}), true /*multiLine*/)
	tx.functions[index] = f.NewFunctionDeclaration(nil, nil, name, nil, tx.parameters("v"), nil, nil, body)
	return name
}

// testOtherProperties emits `Object.entries(v).every(([k, e]) => k === "a" || test(e))`, or
// `Object.keys(v).every(k => k === "a")` if there may be no other properties.
func (tx *ConversionTransformer) testOtherProperties(test *printer.ConversionTest, value *ast.Expression, nested bool) *ast.Expression {
	f := tx.Factory()
	if nested {
		value = tx.orEmpty(value)
	}
	key, element := f.NewIdentifier("k"), f.NewIdentifier("e")
	var condition *ast.Expression
	or := func(expression *ast.Expression) {
		if condition != nil {
			expression = f.NewLogicalORExpression(condition, expression)
		}
		condition = expression
	}
	for _, name := range test.Names {
		or(f.NewStrictEqualityExpression(key, f.NewStringLiteral(name, ast.TokenFlagsNone)))
	}
	method, parameter := "keys", tx.parameters("k").Nodes[0]
	if len(test.Operands) != 0 {
		operand := tx.test(test.Operands[0], element, true /*nested*/)
		if condition != nil && len(test.Operands[0].Operands) > 1 {
			operand = f.NewParenthesizedExpression(operand)
		}
		or(operand)
		method, parameter = "entries", tx.entryParameter(key, element)
	}
	if condition == nil {
		condition = f.NewFalseExpression()
	}
	properties := tx.callGlobal("Object", method, []*ast.Node{value})
	return f.NewMethodCall(properties, f.NewIdentifier("every"), []*ast.Node{tx.arrow([]*ast.Node{parameter}, condition)})
}

// entryParameter emits the parameter `[k, e]`.
func (tx *ConversionTransformer) entryParameter(key *ast.IdentifierNode, element *ast.IdentifierNode) *ast.Node {
	f := tx.Factory()
	pattern := f.NewBindingPattern(ast.KindArrayBindingPattern, f.NewNodeList([]*ast.Node{
		f.NewBindingElement(nil, nil, key, nil),
		f.NewBindingElement(nil, nil, element, nil),
	}))
	return f.NewParameterDeclaration(nil, nil, pattern, nil, nil, nil)
}

// orEmpty emits `v ?? {}`.
func (tx *ConversionTransformer) orEmpty(value *ast.Expression) *ast.Expression {
	f := tx.Factory()
	return f.NewBinaryExpression(nil, value, nil, f.NewToken(ast.KindQuestionQuestionToken), f.NewObjectLiteralExpression(f.NewNodeList(nil), false))
}

func (tx *ConversionTransformer) number(value int) *ast.Expression {
	return tx.Factory().NewNumericLiteral(strconv.Itoa(value), ast.TokenFlagsNone)
}

func (tx *ConversionTransformer) literal(value any) *ast.Expression {
	f := tx.Factory()
	negate := func(literal *ast.Expression, negative bool) *ast.Expression {
		if negative {
			return f.NewPrefixUnaryExpression(ast.KindMinusToken, literal)
		}
		return literal
	}
	switch value := value.(type) {
	case string:
		return f.NewStringLiteral(value, ast.TokenFlagsNone)
	case bool:
		if value {
			return f.NewTrueExpression()
		}
		return f.NewFalseExpression()
	case jsnum.Number:
		return negate(f.NewNumericLiteral(value.Abs().String(), ast.TokenFlagsNone), value < 0)
	case jsnum.PseudoBigInt:
		return f.NewBigIntLiteral(value.String()+"n", ast.TokenFlagsNone)
	}
	panic("Unhandled literal value")
}

func (tx *ConversionTransformer) access(value *ast.Expression, name string) *ast.Expression {
	return tx.accessEx(value, nil, name, ast.NodeFlagsNone)
}

func (tx *ConversionTransformer) optionalAccess(value *ast.Expression, name string) *ast.Expression {
	return tx.accessEx(value, tx.Factory().NewToken(ast.KindQuestionDotToken), name, ast.NodeFlagsOptionalChain)
}

func (tx *ConversionTransformer) accessEx(value *ast.Expression, questionDotToken *ast.Node, name string, flags ast.NodeFlags) *ast.Expression {
	f := tx.Factory()
	if scanner.IsIdentifierText(name, core.LanguageVariantStandard) {
		return f.NewPropertyAccessExpression(value, questionDotToken, f.NewIdentifier(name), flags)
	}
	return f.NewElementAccessExpression(value, questionDotToken, f.NewStringLiteral(name, ast.TokenFlagsNone), flags)
}

// ownPropertyName returns the name to use for a property of an object literal in the program, which is another one for
// `{ __proto__: … }`.
func (tx *ConversionTransformer) ownPropertyName(name *ast.Node) *ast.Node {
	if (ast.IsIdentifier(name) || ast.IsStringLiteralLike(name)) && name.Text() == "__proto__" {
		return tx.propertyName(name.Text())
	}
	return name
}

func (tx *ConversionTransformer) propertyName(name string) *ast.Node {
	f := tx.Factory()
	literal := f.NewStringLiteral(name, ast.TokenFlagsNone)
	switch {
	case name == "__proto__":
		// `{ __proto__: … }` would set the prototype.
		return f.NewComputedPropertyName(literal)
	case scanner.IsIdentifierText(name, core.LanguageVariantStandard):
		return f.NewIdentifier(name)
	}
	return literal
}

// global returns an expression for a global of JavaScript, also if the program uses its name for something else.
func (tx *ConversionTransformer) global(name string) *ast.Expression {
	files := []*ast.SourceFile{tx.file}
	if tx.copied != nil {
		files = append(files, ast.GetSourceFileOfNode(tx.copied))
	}
	return tx.globals.NewReference(tx.Factory(), name, files...)
}

func (tx *ConversionTransformer) callGlobal(name string, method string, arguments []*ast.Node) *ast.Expression {
	f := tx.Factory()
	return f.NewMethodCall(tx.global(name), f.NewIdentifier(method), arguments)
}

func (tx *ConversionTransformer) call(function *ast.Expression, arguments ...*ast.Node) *ast.Expression {
	f := tx.Factory()
	return f.NewCallExpression(function, nil, nil, f.NewNodeList(arguments), ast.NodeFlagsNone)
}

func (tx *ConversionTransformer) conditional(condition *ast.Expression, whenTrue *ast.Expression, whenFalse *ast.Expression) *ast.Expression {
	f := tx.Factory()
	return f.NewConditionalExpression(condition, f.NewToken(ast.KindQuestionToken), whenTrue, f.NewToken(ast.KindColonToken), whenFalse)
}

func (tx *ConversionTransformer) arrow(parameters []*ast.Node, body *ast.Node) *ast.Expression {
	f := tx.Factory()
	return f.NewArrowFunction(nil, nil, f.NewNodeList(parameters), nil, nil, f.NewToken(ast.KindEqualsGreaterThanToken), body)
}

func (tx *ConversionTransformer) parameters(names ...string) *ast.NodeList {
	f := tx.Factory()
	parameters := make([]*ast.Node, 0, len(names))
	for _, name := range names {
		parameters = append(parameters, f.NewParameterDeclaration(nil, nil, f.NewIdentifier(name), nil, nil, nil))
	}
	return f.NewNodeList(parameters)
}

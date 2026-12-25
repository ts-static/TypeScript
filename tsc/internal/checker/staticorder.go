package checker

import "github.com/microsoft/TypeScript/tsc/internal/ast"

// In ts-static, `<`, `>`, `<=` and `>=` compare two numbers or two texts. JavaScript would turn all other values into numbers or
// texts first, which gives an answer without a meaning, such as `[10.0] < [9.0]`.
//
// JavaScript compares a `bigint` with a `double` exactly. A `decimal` is an object, so the runtime compares it, and only with
// another one or with a literal, which converts to it.

// An order says how two values are compared with `<`.
type order int32

const (
	orderNone    order = iota // They have no order
	orderPlain                // As in JavaScript
	orderDecimal              // As two `decimal` values
)

func (c *Checker) getOrder(left *Type, right *Type) order {
	left, right = c.getOperandType(left), c.getOperandType(right)
	areBoth := func(accepts func(t *Type) bool) bool { return everyType(left, accepts) && everyType(right, accepts) }
	isDecimalOrLiteral := func(t *Type) bool { return t.flags&TypeFlagsNever != 0 || c.isDecimal(t) || c.hasDecimal(t) }
	switch {
	case IsTypeAny(left) || IsTypeAny(right):
		// There is an error already.
		return orderPlain
	case areBoth(func(t *Type) bool { return c.isTypeAssignableTo(t, c.numberOrBigIntType) }), areBoth(func(t *Type) bool { return c.isTypeAssignableTo(t, c.stringType) }):
		return orderPlain
	case areBoth(isDecimalOrLiteral):
		return orderDecimal
	}
	return orderNone
}

// checkOrder checks `<`, `>`, `<=` and `>=`.
func (c *Checker) checkOrder(node *ast.Node, operator ast.Kind, left *ast.Node, right *ast.Node, leftType *Type, rightType *Type) {
	leftType, rightType = c.checkNonNullType(leftType, left), c.checkNonNullType(rightType, right)
	if c.getOrder(leftType, rightType) == orderNone {
		c.reportOperatorError(c.getBaseTypeOfLiteralTypeForComparison(leftType), operator, c.getBaseTypeOfLiteralTypeForComparison(rightType), node, nil)
	}
}

func isOrderOperator(operator ast.Kind) bool {
	switch operator {
	case ast.KindLessThanToken, ast.KindGreaterThanToken, ast.KindLessThanEqualsToken, ast.KindGreaterThanEqualsToken:
		return true
	}
	return false
}

// getOrderedDecimal returns `decimal` if an expression compares the order of two of them, and nil otherwise.
func (c *Checker) getOrderedDecimal(node *ast.Node) *Type {
	if !ast.IsBinaryExpression(node) || !isOrderOperator(node.AsBinaryExpression().OperatorToken.Kind) {
		return nil
	}
	left, right := c.getTypeOfExpression(node.AsBinaryExpression().Left), c.getTypeOfExpression(node.AsBinaryExpression().Right)
	if c.getOrder(left, right) != orderDecimal {
		return nil
	}
	for _, t := range []*Type{left, right} {
		for _, member := range c.getOperandType(t).Distributed() {
			if c.isDecimal(member) {
				return member
			}
		}
	}
	return nil
}

// ComparesDecimals reports whether an expression compares two `decimal` values with `<`, `>`, `<=` or `>=`.
func (r *EmitResolver) ComparesDecimals(node *ast.Node) bool {
	if !r.checker.static || !ast.IsParseTreeNode(node) {
		return false
	}
	r.checkerMu.Lock()
	defer r.checkerMu.Unlock()
	return r.checker.getOrderedDecimal(node) != nil
}

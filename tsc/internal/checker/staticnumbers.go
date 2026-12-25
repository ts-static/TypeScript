package checker

import (
	"strings"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
	"github.com/microsoft/TypeScript/tsc/internal/diagnostics"
	"github.com/microsoft/TypeScript/tsc/internal/jsnum"
	"github.com/microsoft/TypeScript/tsc/internal/scanner"
)

// In ts-static, a number without a decimal point or exponent is a `bigint`. Its literal type, such as `3`, converts to
// `double` if the value can be represented exactly. JavaScript has different values for the two, so conversions.go plans a
// real conversion.
//
// Any literal converts to `decimal`, with every digit. The value of `0.10000000000000000001` is a rounded `double`, so its type
// remembers the exact number.

// isWholeNumber reports whether a numeric literal is a `bigint` in ts-static.
func (c *Checker) isWholeNumber(node *ast.Node) bool {
	return c.static && scanner.IsWholeNumberLiteral(node)
}

// getDigitsOfWholeNumber returns the exact value of a literal, whose text can be rounded.
func getDigitsOfWholeNumber(node *ast.Node) string {
	if node.AsNumericLiteral().TokenFlags&ast.TokenFlagsIsInvalid != 0 {
		// This is an error, and its text is a decimal number.
		return jsnum.ParsePseudoBigInt(node.Text())
	}
	return jsnum.ParsePseudoBigInt(strings.ReplaceAll(scanner.GetTextOfNode(node), "_", ""))
}

func (c *Checker) checkGrammarWholeNumber(node *ast.Node) {
	isType := ast.IsLiteralTypeNode(node.Parent) || ast.IsPrefixUnaryExpression(node.Parent) && ast.IsLiteralTypeNode(node.Parent.Parent)
	if !isType && node.Flags&ast.NodeFlagsAmbient == 0 && c.languageVersion < core.ScriptTargetES2020 {
		c.grammarErrorOnNode(node, diagnostics.BigInt_literals_are_not_available_when_targeting_lower_than_ES2020)
	}
}

// getDoubleOfBigInt returns the `double` literal type with the value of a `bigint` literal type, or nil if there is no such
// `double`.
func (c *Checker) getDoubleOfBigInt(t *Type) *Type {
	value := getBigIntLiteralValue(t)
	if double, ok := value.ToExactNumber(); ok {
		return c.getExactNumberLiteralType(double, value.String())
	}
	return nil
}

// getTypeOfNumericLiteral returns the type of a literal that isn't a `bigint`.
func (c *Checker) getTypeOfNumericLiteral(node *ast.Node, negative bool) *Type {
	value := jsnum.FromString(node.Text())
	if negative {
		value = -value
	}
	if !c.static || ast.NodeIsSynthesized(node) || node.AsNumericLiteral().TokenFlags&ast.TokenFlagsIsInvalid != 0 {
		return c.getNumberLiteralType(value)
	}
	text := strings.ReplaceAll(scanner.GetTextOfNode(node), "_", "")
	return c.getExactNumberLiteralType(value, core.IfElse(negative, "-"+text, text))
}

// getExactNumberLiteralType returns the literal type for a number that was written as the given text. It is another type than
// that of the rounded value only if JavaScript would print the value as another number.
func (c *Checker) getExactNumberLiteralType(value jsnum.Number, text string) *Type {
	text = jsnum.NormalizeDecimal(text)
	if text == value.String() {
		return c.getNumberLiteralType(value)
	}
	t := c.exactNumberLiteralTypes[text]
	if t == nil {
		t = c.newLiteralType(TypeFlagsNumberLiteral, value, nil)
		t.AsLiteralType().exactNumber = text
		if c.exactNumberLiteralTypes == nil {
			c.exactNumberLiteralTypes = make(map[string]*Type)
		}
		c.exactNumberLiteralTypes[text] = t
	}
	return t
}

// hasDecimal reports whether a type is a literal that converts to `decimal`.
func (c *Checker) hasDecimal(t *Type) bool {
	if !c.static || t.flags&TypeFlagsNumberLiteral == 0 {
		return c.static && t.flags&TypeFlagsBigIntLiteral != 0
	}
	value := getNumberLiteralValue(t)
	return t.AsLiteralType().exactNumber != "" || !value.IsNaN() && !value.IsInf()
}

// becomesDouble reports whether a type is a `bigint` literal that becomes a `double` when it is converted to the target,
// because the first member that takes it is one.
func (c *Checker) becomesDouble(source *Type, target *Type) bool {
	number := c.getConvertedNumber(source, target)
	return number != nil && number.flags&TypeFlagsNumberLike != 0
}

// becomesDecimal is becomesDouble for a literal that becomes a `decimal`.
func (c *Checker) becomesDecimal(source *Type, target *Type) bool {
	number := c.getConvertedNumber(source, target)
	return number != nil && c.isDecimal(number)
}

// getConvertedNumber returns the member of the target that a literal becomes, or nil if its value stays the same.
func (c *Checker) getConvertedNumber(source *Type, target *Type) *Type {
	if !c.static || source.flags&(TypeFlagsBigIntLiteral|TypeFlagsNumberLiteral) == 0 || source == target {
		return nil
	}
	first := core.Find(target.Distributed(), func(t *Type) bool {
		return (t.flags&(TypeFlagsNumberLike|TypeFlagsBigIntLike) != 0 || c.isDecimal(t)) && c.isTypeAssignableTo(source, t)
	})
	if first == nil || first.flags&core.IfElse(source.flags&TypeFlagsBigIntLiteral != 0, TypeFlagsBigIntLike, TypeFlagsNumberLike) != 0 {
		return nil
	}
	return first
}

// getOperandType returns the type that an operator sees for an operand. For a type parameter, that is its constraint, so an operator
// gives the same result and the same errors as on a value of the constraint. The type stays the same if there is no constraint, and
// isUnknownOperand rejects it.
func (c *Checker) getOperandType(t *Type) *Type {
	if !c.static {
		return t
	}
	if constraint := c.withoutData(c.getBaseConstraintOrType(t)); constraint.flags&TypeFlagsUnknown == 0 {
		return constraint
	}
	return t
}

// isUnknownOperand reports whether an operand can have any type, because it is a type parameter without a constraint. It could be a
// `decimal`, for example, which no operator accepts.
func (c *Checker) isUnknownOperand(t *Type) bool {
	isGeneric := func(t *Type) bool { return t.flags&(TypeFlagsInstantiableNonPrimitive|TypeFlagsIntersection) != 0 }
	return c.static && someType(t, isGeneric) && someType(c.withoutData(c.getBaseConstraintOrType(t)), func(t *Type) bool {
		// `T & {}` is what remains of a `T` that isn't `null` or `undefined`.
		return t.flags&(TypeFlagsUnknown|TypeFlagsInstantiableNonPrimitive) != 0 || c.IsEmptyAnonymousObjectType(t)
	})
}

// checkBitwiseOperand reports an operand of a bitwise operator that isn't a `bigint`. JavaScript would drop the fraction of a
// `double` and wrap it to 32 bits.
func (c *Checker) checkBitwiseOperand(operator ast.Kind, operand *ast.Node, t *Type) {
	if t = c.checkNonNullType(t, operand); !c.isTypeAssignableTo(t, c.bigintType) {
		c.error(operand, diagnostics.Operator_0_can_only_be_applied_to_a_bigint_when_option_static_is_enabled_but_this_has_type_1, scanner.TokenToString(operator), c.TypeToString(c.getOperandType(t)))
	}
}

// checkBitwiseExpression checks and returns the type of a bitwise operator with two operands.
func (c *Checker) checkBitwiseExpression(left *ast.Node, operatorToken *ast.Node, right *ast.Node, leftType *Type, rightType *Type) *Type {
	operator := operatorToken.Kind
	if leftType == c.silentNeverType || rightType == c.silentNeverType {
		return c.silentNeverType
	}
	if operator == ast.KindGreaterThanGreaterThanGreaterThanToken {
		c.error(operatorToken, diagnostics.X_0_cannot_be_used_when_option_static_is_enabled_Use_1_instead, ">>>", ">>")
		return c.bigintType
	}
	if suggested := c.getSuggestedBooleanOperator(operator); suggested != ast.KindUnknown && leftType.flags&TypeFlagsBooleanLike != 0 && rightType.flags&TypeFlagsBooleanLike != 0 {
		c.error(operatorToken, diagnostics.The_0_operator_is_not_allowed_for_boolean_types_Consider_using_1_instead, scanner.TokenToString(operator), scanner.TokenToString(suggested))
		return c.bigintType
	}
	c.checkBitwiseOperand(operator, left, leftType)
	c.checkBitwiseOperand(operator, right, rightType)
	return c.bigintType
}

// hasDoubleOperands reports whether an arithmetic operator works on `double`, so that `bigint` literals are converted.
// Division always does.
func (c *Checker) hasDoubleOperands(operator ast.Kind, left *Type, right *Type) bool {
	left, right = c.getOperandType(left), c.getOperandType(right)
	return c.static && (left.flags|right.flags)&(TypeFlagsAnyOrUnknown|TypeFlagsNever) == 0 &&
		(operator == ast.KindSlashToken || c.maybeTypeOfKind(left, TypeFlagsNumberLike) || c.maybeTypeOfKind(right, TypeFlagsNumberLike)) &&
		c.isTypeAssignableTo(left, c.numberType) && c.isTypeAssignableTo(right, c.numberType)
}

// isArithmeticOperator leaves out the bitwise operators, which work only on `bigint`.
func isArithmeticOperator(operator ast.Kind) bool {
	switch operator {
	case ast.KindPlusToken, ast.KindMinusToken, ast.KindAsteriskToken, ast.KindAsteriskAsteriskToken, ast.KindSlashToken, ast.KindPercentToken:
		return true
	}
	return false
}

// isBigIntOperator reports whether an operator is one of the bitwise operators, including shifts.
func isBigIntOperator(operator ast.Kind) bool {
	switch operator {
	case ast.KindLessThanLessThanToken, ast.KindGreaterThanGreaterThanToken, ast.KindGreaterThanGreaterThanGreaterThanToken,
		ast.KindBarToken, ast.KindCaretToken, ast.KindAmpersandToken:
		return true
	}
	return false
}

// isIndexable reports whether every member of a type is an array, tuple or string, whose indexes and length are `bigint` in
// ts-static, but plain numbers in JavaScript.
func (c *Checker) isIndexable(t *Type) bool {
	return t.flags&TypeFlagsNever == 0 && everyType(t, func(t *Type) bool {
		return t == c.globalStringType || t.flags&TypeFlagsStringLike != 0 || c.isArrayOrTupleType(t)
	})
}

// getIndexOfAccess returns the type with which an access in ts-static looks up a property or index signature. It reports an
// index that isn't allowed, and returns nil.
func (c *Checker) getIndexOfAccess(objectType *Type, indexType *Type, accessNode *ast.Node) *Type {
	isWritten := accessNode != nil && (ast.IsElementAccessExpression(accessNode) || ast.IsIndexedAccessTypeNode(accessNode))
	if c.isIndexable(objectType) {
		switch {
		case indexType.flags&TypeFlagsBigIntLiteral != 0:
			if double := c.getDoubleOfBigInt(indexType); double != nil {
				return double
			}
			return c.numberType
		case indexType.flags&TypeFlagsBigInt != 0:
			return c.numberType
		case isWritten && indexType.flags&TypeFlagsNumberLike != 0:
			c.error(getIndexNodeForAccessExpression(accessNode), diagnostics.The_index_of_an_array_or_string_must_be_of_type_bigint)
			return nil
		}
		return indexType
	}
	hasDoubleKeys := c.getIndexInfoOfType(objectType, c.numberType) != nil
	if indexType.flags&TypeFlagsBigIntLike == 0 && !(isWritten && indexType.flags&TypeFlagsNumberLike != 0 && !hasDoubleKeys) ||
		objectType.flags&(TypeFlagsAny|TypeFlagsNever) != 0 {
		return indexType
	}
	if indexType.flags&TypeFlagsBigIntLiteral != 0 && hasDoubleKeys {
		if double := c.getDoubleOfBigInt(indexType); double != nil {
			return double
		}
	}
	if accessNode != nil {
		c.error(getIndexNodeForAccessExpression(accessNode), diagnostics.Type_0_is_not_an_array_or_string_so_it_has_no_index_of_type_1_The_name_of_a_property_is_a_string, c.TypeToString(objectType), c.TypeToString(indexType))
	}
	return nil
}

// numberToSource returns the source of a `double` literal type, which has a decimal point or exponent in ts-static.
func (c *Checker) numberToSource(t *Type) string {
	text := t.AsLiteralType().exactNumber
	if text == "" {
		text = getNumberLiteralValue(t).String()
	}
	if c.static && !strings.ContainsAny(text, ".eIN") {
		text += ".0"
	}
	return text
}

// satisfiesWithoutConversion reports whether a type argument has the numbers that its constraint promises. Generic code
// uses the value as it is, so `3` is no type argument for `T extends double`, and an array, whose `length` is a plain number
// in JavaScript, is none for `T extends { length: bigint }`. Neither is a type with a property that can be `undefined` where the
// constraint has an optional one, which never contains `undefined`, or a record where the constraint has a dictionary.
func (c *Checker) satisfiesWithoutConversion(source *Type, constraint *Type) bool {
	constraint = c.withoutData(constraint)
	if !c.static || source == constraint || !c.isTypeAssignableTo(source, constraint) {
		return true
	}
	if c.getPropertyOfType(constraint, "length") != nil && !c.isIndexable(constraint) &&
		someType(source, func(t *Type) bool { return c.isIndexable(c.getApparentType(t)) }) {
		return false
	}
	plan := c.getConversionPlan(source, constraint, false /*open*/)
	return !plan.convertsNumbers() && !plan.omitsAnyUndefined() && !c.turnsRecordsIntoDictionaries(source, constraint)
}

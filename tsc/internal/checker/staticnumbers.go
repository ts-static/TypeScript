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
		return c.getNumberLiteralType(double)
	}
	return nil
}

// becomesDouble reports whether a type is a `bigint` literal that becomes a `double` when it is converted to the target,
// because the first member that takes it is one.
func (c *Checker) becomesDouble(source *Type, target *Type) bool {
	if !c.static || source.flags&TypeFlagsBigIntLiteral == 0 || source == target {
		return false
	}
	first := core.Find(target.Distributed(), func(t *Type) bool {
		return t.flags&(TypeFlagsNumberLike|TypeFlagsBigIntLike) != 0 && c.isTypeAssignableTo(source, t)
	})
	return first != nil && first.flags&TypeFlagsNumberLike != 0
}

// hasDoubleOperands reports whether an arithmetic operator works on `double`, so that `bigint` literals are converted.
// Division always does.
func (c *Checker) hasDoubleOperands(operator ast.Kind, left *Type, right *Type) bool {
	return c.static && (left.flags|right.flags)&(TypeFlagsAnyOrUnknown|TypeFlagsNever) == 0 &&
		(operator == ast.KindSlashToken || c.maybeTypeOfKind(left, TypeFlagsNumberLike) || c.maybeTypeOfKind(right, TypeFlagsNumberLike)) &&
		c.isTypeAssignableTo(left, c.numberType) && c.isTypeAssignableTo(right, c.numberType)
}

// getComparedType returns the type to which one operand of `===` is converted. A `bigint` literal becomes a `double` if the
// other operand can be a `double`, but not a `bigint`.
func (c *Checker) getComparedType(t *Type, other *Type) *Type {
	if !c.static || !c.maybeTypeOfKind(t, TypeFlagsBigIntLiteral) || !c.maybeTypeOfKind(other, TypeFlagsNumberLike) || c.maybeTypeOfKind(other, TypeFlagsBigIntLike) {
		return t
	}
	return c.mapType(t, func(t *Type) *Type {
		if t.flags&TypeFlagsBigIntLiteral != 0 {
			if double := c.getDoubleOfBigInt(t); double != nil {
				return double
			}
		}
		return t
	})
}

// isComparedAsOtherNumber reports whether a type has a `bigint` literal that is compared only as a `bigint`, although the
// other operand can also be the `double` with the same value. A type parameter without a constraint, here `unknown`, can be
// both.
func (c *Checker) isComparedAsOtherNumber(t *Type, other *Type) bool {
	return c.maybeTypeOfKind(other, TypeFlagsBigIntLike|TypeFlagsUnknown) && someType(t, func(t *Type) bool {
		if t.flags&TypeFlagsBigIntLiteral == 0 {
			return false
		}
		double := c.getDoubleOfBigInt(t)
		return double != nil && someType(other, func(t *Type) bool {
			return t.flags&TypeFlagsUnknown != 0 || t.flags&TypeFlagsNumberLike != 0 && c.isTypeComparableTo(double, t)
		})
	})
}

func isArithmeticOperator(operator ast.Kind) bool {
	switch operator {
	case ast.KindPlusToken, ast.KindMinusToken, ast.KindAsteriskToken, ast.KindAsteriskAsteriskToken, ast.KindSlashToken, ast.KindPercentToken,
		ast.KindLessThanLessThanToken, ast.KindGreaterThanGreaterThanToken, ast.KindGreaterThanGreaterThanGreaterThanToken,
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

// numberToSource returns the literal for a number, which has a decimal point or exponent in ts-static.
func (c *Checker) numberToSource(value jsnum.Number) string {
	text := value.String()
	if c.static && !strings.ContainsAny(text, ".eIN") {
		text += ".0"
	}
	return text
}

// satisfiesWithoutConversion reports whether a type argument has the numbers that its constraint promises. Generic code
// uses the value as it is, so `3` is no type argument for `T extends double`, and an array, whose `length` is a plain number
// in JavaScript, is none for `T extends { length: bigint }`.
func (c *Checker) satisfiesWithoutConversion(source *Type, constraint *Type) bool {
	if !c.static || source == constraint || !c.isTypeAssignableTo(source, constraint) {
		return true
	}
	if c.getPropertyOfType(constraint, "length") != nil && !c.isIndexable(constraint) &&
		someType(source, func(t *Type) bool { return c.isIndexable(c.getApparentType(t)) }) {
		return false
	}
	return !c.getConversionPlan(source, constraint, false /*open*/).convertsNumbers()
}

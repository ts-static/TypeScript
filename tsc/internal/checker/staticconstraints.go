package checker

import (
	"slices"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
	"github.com/microsoft/TypeScript/tsc/internal/diagnostics"
)

// In ts-static, a type argument satisfies a constraint only if it converts to it, and only if this conversion does nothing but
// forget properties, because generic code uses the value as it is. TypeScript asks whether it is assignable instead, so it accepts
// a text for `T extends {}`.
//
// An inferred type argument that doesn't satisfy its constraint is replaced by the constraint. The argument of the call then has to
// convert to that.

// satisfiesWithoutConversion reports whether an assignable type argument converts to its constraint without changing the values that
// the constraint promises:
//
//   - A text, a number, an array, a function and a class are no records, so they are none for `T extends {}`.
//   - `3` is no type argument for `T extends double`, and an array, whose `length` is a plain number in JavaScript, is none for
//     `T extends { length: bigint }`.
//   - Neither is a type with a property that can be `undefined` where the constraint has an optional one, which never contains
//     `undefined`, or a record where the constraint has a dictionary.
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
	return !plan.convertsNumbers() && !plan.omitsAnyUndefined() && c.findOtherKind(plan) == nil && !c.turnsRecordsIntoDictionaries(source, constraint)
}

// findOtherKind returns the part of a finished plan whose value is of another kind than its target, such as a text for a `{}`, or
// nil. A type parameter without a constraint can stand for any kind.
func (c *Checker) findOtherKind(plan *conversionPlan) *conversionPlan {
	p := &conversionPlanner{c: c}
	var other *conversionPlan
	plan.some(make(map[*conversionPlan]bool), func(plan *conversionPlan) bool {
		if plan.problem == diagnostics.Type_0_cannot_be_converted_to_type_1_because_they_are_different_kinds_of_values ||
			plan.problem != nil && p.isGeneric(plan.source) && isUnknownType(p.constraintOf(plan.source)) {
			other = plan
		}
		return other != nil
	})
	return other
}

// checkWithoutConversion is satisfiesWithoutConversion for a written type argument, which it reports if there is a node.
func (c *Checker) checkWithoutConversion(source *Type, constraint *Type, node *ast.Node) bool {
	if c.satisfiesWithoutConversion(source, constraint) {
		return true
	}
	if node == nil {
		return false
	}
	var reason *ast.Diagnostic
	if c.isEmptyConstraint(constraint) {
		reason = createDiagnosticForNode(node, diagnostics.The_constraint_accepts_only_records_and_dictionaries_Leave_it_out_as_in_T_to_accept_every_value_or_list_the_types_as_in_T_extends_string_double)
	} else if other := c.findOtherKind(c.getConversionPlan(source, c.withoutData(constraint), false /*open*/)); other != nil {
		reason = createDiagnosticForNode(node, diagnostics.Type_0_cannot_be_converted_to_type_1_because_they_are_different_kinds_of_values, c.TypeToString(other.source), c.TypeToString(other.target))
	}
	c.addDiagnostic(NewDiagnosticChainForNode(reason, node, diagnostics.Type_0_does_not_satisfy_the_constraint_1, c.TypeToString(source), c.TypeToString(constraint)))
	return false
}

// isEmptyConstraint reports whether a constraint is `{}`, also next to `Data`.
func (c *Checker) isEmptyConstraint(constraint *Type) bool {
	return c.withoutData(constraint) == c.emptyTypeLiteralType
}

// explainEmptyConstraint adds to the error for an argument that isn't a record or dictionary that the constraint `{}` of a type
// parameter rules it out.
func (c *Checker) explainEmptyConstraint(diagnostic *ast.Diagnostic, node *ast.Node, target *Type) {
	if !someType(target, c.isEmptyConstraint) {
		return
	}
	// The value can also be the result of a function that is written in the call.
	for ast.IsParenthesizedExpression(node.Parent) || ast.IsConditionalExpression(node.Parent) || ast.IsArrowFunction(node.Parent) {
		node = node.Parent
	}
	if call := node.Parent; ast.IsCallExpression(call) && core.Some(call.Arguments(), func(argument *ast.Node) bool { return argument == node }) {
		signature := c.getResolvedSignature(call, nil, CheckModeNormal)
		if signature.target == nil || signature.mapper == nil || len(call.TypeArguments()) != 0 {
			return
		}
		if core.Some(signature.target.TypeParameters(), func(t *Type) bool {
			constraint := c.getConstraintOfTypeParameter(t)
			return constraint != nil && c.isEmptyConstraint(constraint) && slices.Contains(target.Distributed(), c.instantiateType(t, signature.mapper))
		}) {
			diagnostic.AddMessageChain(createDiagnosticForNode(node, diagnostics.The_constraint_accepts_only_records_and_dictionaries_Leave_it_out_as_in_T_to_accept_every_value_or_list_the_types_as_in_T_extends_string_double))
		}
	}
}

// isAnyPresentType reports whether a type is the `{}` that a comparison such as `v !== undefined` adds to the type of `v`, or the
// constraint of `T & {}`. It is another type than a written `{}`, and stands for every value except `null` and `undefined`.
func (c *Checker) isAnyPresentType(t *Type) bool {
	return t == c.emptyObjectType || t == c.unknownEmptyObjectType
}

// keepsBesideRecord reports whether a union keeps a type such as `T & {}`, a `T` without `null` and `undefined`, next to a record.
// TypeScript takes it for a subtype of `{}` and would leave it out, but it can stand for a text.
func (c *Checker) keepsBesideRecord(t *Type, record *Type) bool {
	return c.static && record.flags&TypeFlagsObject != 0 && t.flags&TypeFlagsIntersection != 0 &&
		core.Some(t.Types(), func(t *Type) bool { return t.flags&TypeFlagsInstantiable != 0 }) &&
		core.Some(t.Types(), func(t *Type) bool { return t == c.emptyTypeLiteralType || c.isAnyPresentType(t) })
}

// getPresentConstraint returns the constraint of an intersection, given the constraints of its parts. In `T & {}`, the `{}` only says
// that the value isn't `null` or `undefined`, unless `{}` is also the constraint of `T`.
func (c *Checker) getPresentConstraint(types []*Type, constraints []*Type, constraint *Type) *Type {
	isEmpty := func(t *Type) bool { return t == c.emptyTypeLiteralType }
	if c.static && isEmpty(constraint) && core.CountWhere(constraints, isEmpty) <= core.CountWhere(types, isEmpty) {
		return c.unknownEmptyObjectType
	}
	return constraint
}

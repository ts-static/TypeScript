package checker

import (
	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
	"github.com/microsoft/TypeScript/tsc/internal/diagnostics"
	"github.com/microsoft/TypeScript/tsc/internal/printer"
)

// JavaScript objects inherit properties such as `constructor`, so reading a property that is missing doesn't always give
// `undefined`. An access that can do this is emitted as `__get(v, "constructor")`, which ignores inherited properties. A
// pattern can't do this, so the value that it destructures is replaced by a copy without a prototype.

// inheritsProperty reports whether a value of a type can lack a property with one of the given names, and inherit it instead.
// If the names aren't known, they are nil.
func (p *conversionPlanner) inheritsProperty(t *Type, names []string) bool {
	return someType(p.constraintOf(t), func(member *Type) bool {
		if member.flags&TypeFlagsUnknown != 0 || p.isGeneric(member) {
			return true
		}
		if p.kindOf(member) != valueKindRecord {
			return false
		}
		return names == nil || core.Some(names, func(name string) bool {
			if !printer.IsInheritedProperty(name) {
				return false
			}
			prop := p.c.getPropertyOfType(member, name)
			return prop == nil || prop.Flags()&ast.SymbolFlagsOptional != 0
		})
	})
}

// getNamesOfKey returns the names that a key of a type can have, or nil if they aren't known. A number is never the name of an
// inherited property.
func (c *Checker) getNamesOfKey(keyType *Type) []string {
	names := []string{}
	for _, t := range c.getBaseConstraintOrType(keyType).Distributed() {
		switch {
		case isTypeUsableAsPropertyName(t):
			names = append(names, getPropertyNameFromType(t))
		case t.flags&(TypeFlagsNumberLike|TypeFlagsBigIntLike) == 0:
			return nil
		}
	}
	return names
}

// visitInheritedOfAccess makes an access ignore inherited properties, if the property can be missing.
func (w *conversionWalker) visitInheritedOfAccess(node *ast.Node) {
	c := w.c
	objectType := c.GetNonNullableType(w.typeOf(node.Expression()))
	if c.isErrorType(objectType) {
		return
	}
	var names []string
	if ast.IsPropertyAccessExpression(node) {
		names = []string{node.Name().Text()}
	} else {
		names = c.getNamesOfKey(c.getTypeOfExpression(node.AsElementAccessExpression().ArgumentExpression))
	}
	if (&conversionPlanner{c: c}).inheritsProperty(objectType, names) {
		// Other conversions apply to the value that was read.
		w.conversions[node] = append([]*printer.Conversion{{Kind: printer.ConversionKindGet}}, w.conversions[node]...)
	}
}

// patternInherits reports whether a pattern for an object can read an inherited property from a value of a type.
func (w *conversionWalker) patternInherits(pattern *ast.Node, t *Type) bool {
	p := &conversionPlanner{c: w.c}
	return core.Some(pattern.Elements(), func(element *ast.Node) bool {
		return !hasDotDotDotToken(element) && p.inheritsProperty(t, w.c.getNamesOfKey(w.c.getLiteralTypeFromPropertyName(element.PropertyNameOrName())))
	})
}

// buildReadOfUnknown plans a read from a value of which nothing is known, not even whether it can be copied.
func (p *conversionPlanner) buildReadOfUnknown(t *Type, reader *valueReader) *conversionPlan {
	if reader.inherits == nil || !reader.inherits(t) {
		return nil
	}
	plan := &conversionPlan{label: -1, isRead: true}
	plan.source, plan.target, plan.sourceUnion, plan.targetUnion = t, t, t, t
	plan.fail(diagnostics.Destructuring_a_method_or_a_property_that_can_be_missing_from_a_value_of_type_0_is_not_supported_yet_in_this_pattern_Read_it_with_or_instead)
	p.plans = append(p.plans, plan)
	return plan
}

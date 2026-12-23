package checker

import (
	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
	"github.com/microsoft/TypeScript/tsc/internal/diagnostics"
)

// In ts-static, `{ ...v, y: 2.0 }` with `v: T` has type `Omit<T, "y"> & { y: double }`. TypeScript gives it the type
// `T & { y: double }`, so that `y` would also have the type that it has in `T`.

// getGenericSpreadType is getSpreadType for a type that depends on a type parameter, followed by one that doesn't.
func (c *Checker) getGenericSpreadType(left *Type, right *Type, symbol *ast.Symbol, objectFlags ObjectFlags, readonly bool) *Type {
	keys := core.Map(c.getPropertiesOfType(right), func(prop *ast.Symbol) *Type {
		return c.getLiteralTypeFromProperty(prop, TypeFlagsStringOrNumberLiteralOrUnique, true /*includeNonPublic*/)
	})
	if len(keys) == 0 {
		return left
	}
	var types, known []*Type
	parts := []*Type{left}
	if left.flags&TypeFlagsIntersection != 0 {
		parts = left.Types()
	}
	for _, part := range parts {
		if !c.isGenericObjectType(part) {
			known = append(known, part)
			continue
		}
		omitted := keys
		if source, earlier := c.getOmitArguments(part); source != nil {
			part = source
			omitted = append([]*Type{earlier}, keys...)
		}
		types = append(types, c.getTypeAliasInstantiation(c.getGlobalOmitSymbol(), []*Type{part, c.getUnionType(omitted)}, nil))
	}
	if len(known) != 0 {
		right = c.getSpreadType(c.getIntersectionType(known), right, symbol, objectFlags, readonly)
	}
	return c.getIntersectionType(append(types, right))
}

// getOmitArguments returns the type arguments of the library's `Omit` for a type that depends on a type parameter, or nil for
// any other type.
func (c *Checker) getOmitArguments(t *Type) (source *Type, keys *Type) {
	if !c.static || t.objectFlags&ObjectFlagsMapped == 0 || !c.isGenericMappedType(t) {
		return nil, nil
	}
	symbol := c.getGlobalOmitSymbol()
	if symbol == nil || ast.GetSourceFileOfNode(t.AsMappedType().declaration.AsNode()) != ast.GetSourceFileOfNode(symbol.Declarations()[0]) {
		return nil, nil
	}
	parameters := c.typeAliasLinks.Get(symbol).typeParameters
	return c.getModifiersTypeFromMappedType(t), c.instantiateType(parameters[1], t.AsMappedType().mapper)
}

// getConstraintOfOmit replaces the type parameters in every `Omit` by their constraints. It returns nil if there is none.
func (p *conversionPlanner) getConstraintOfOmit(t *Type) *Type {
	c := p.c
	if source, keys := c.getOmitArguments(t); source != nil {
		constraint := p.constraintOf(source)
		if isUnknownType(constraint) {
			return constraint
		}
		return c.getTypeAliasInstantiation(c.getGlobalOmitSymbol(), []*Type{constraint, keys}, nil)
	}
	if t.flags&TypeFlagsIntersection == 0 || !core.Some(t.Types(), func(t *Type) bool { source, _ := c.getOmitArguments(t); return source != nil }) {
		return nil
	}
	return c.getIntersectionType(core.Map(t.Types(), p.constraintOf))
}

// changesWithOmit reports whether filling in type arguments gives an `Omit` a type that the generic function didn't provide
// for. Without a property, the functions in a union may need labels. The other properties of a dictionary include those that
// were replaced.
func (p *conversionPlanner) changesWithOmit(t *Type, fill func(t *Type) *Type) bool {
	c := p.c
	parts := []*Type{t}
	if t.flags&TypeFlagsIntersection != 0 {
		parts = t.Types()
	}
	return core.Some(parts, func(part *Type) bool {
		source, _ := c.getOmitArguments(part)
		if source == nil {
			return false
		}
		hasGroups := func(t *Type) bool { return !p.isGeneric(t) && len(p.getUnionLabels(t).groups) != 0 }
		return hasGroups(fill(source)) || hasGroups(fill(part)) ||
			len(parts) > 1 && someType(fill(part), func(t *Type) bool { return len(c.getIndexInfosOfType(t)) != 0 })
	})
}

// isAlwaysRecord reports whether the constraint of a type proves that its values are records. A string or an array also
// satisfies a constraint such as `{}` or `{ length: bigint }`.
func (c *Checker) isAlwaysRecord(t *Type) bool {
	p := &conversionPlanner{c: c}
	if source, _ := c.getOmitArguments(t); source != nil {
		return c.isAlwaysRecord(source)
	}
	if t.flags&TypeFlagsIntersection != 0 && core.Some(t.Types(), c.isAlwaysRecord) {
		return true
	}
	return everyType(p.constraintOf(t), func(t *Type) bool {
		if t.flags&(TypeFlagsObject|TypeFlagsIntersection) == 0 || c.isGenericObjectType(t) || p.kindOf(t) != valueKindRecord || len(c.getIndexInfosOfType(t)) != 0 {
			return false
		}
		return core.Some(c.getPropertiesOfType(t), func(prop *ast.Symbol) bool {
			return !core.Some([]*Type{c.globalStringType, c.globalArrayType}, func(t *Type) bool { return c.getPropertyOfType(t, prop.Name()) != nil })
		})
	})
}

// checkGenericSpread reports the spread of a value whose type depends on a type parameter if the object would have a false
// type.
func (r *staticRules) checkGenericSpread(node *ast.Node, t *Type) {
	c := r.c
	p := &conversionPlanner{c: c}
	var generic *Type
	for _, member := range p.normalize(t).Distributed() {
		if !c.isGenericObjectType(member) {
			continue
		}
		generic = member
		if !c.isAlwaysRecord(member) {
			r.reportNoRecord(node, member)
			return
		}
	}
	if generic == nil {
		return
	}
	properties := node.Parent.Properties()
	isLater := false
	for _, property := range properties {
		if property == node {
			isLater = true
			continue
		}
		switch {
		case !isLater:
			c.error(node, diagnostics.Nothing_can_stand_before_the_spread_of_a_value_of_type_0_because_the_value_can_have_the_same_property_with_another_type_Write_the_spread_first, c.TypeToString(generic))
			return
		case !c.alwaysReplaces(property):
			c.error(property, diagnostics.After_the_spread_of_a_value_of_type_0_only_properties_with_known_names_that_are_never_missing_can_follow_because_the_value_can_have_the_same_property_with_another_type, c.TypeToString(generic))
			return
		}
	}
}

// alwaysReplaces reports whether a part of an object literal has no property that can be missing. A spread that depends on a
// type parameter has an error of its own.
func (c *Checker) alwaysReplaces(property *ast.Node) bool {
	if !ast.IsSpreadAssignment(property) {
		return !ast.IsComputedPropertyName(property.Name()) || isTypeUsableAsPropertyName(c.getTypeOfExpression(property.Name().Expression()))
	}
	return everyType(c.getTypeOfExpression(property.Expression()), func(t *Type) bool {
		return c.isGenericObjectType(t) || t.flags&TypeFlagsObject != 0 && len(c.getIndexInfosOfType(t)) == 0 &&
			core.Every(c.getPropertiesOfType(t), func(prop *ast.Symbol) bool { return prop.Flags()&ast.SymbolFlagsOptional == 0 })
	})
}

func (r *staticRules) reportNoRecord(node *ast.Node, t *Type) {
	r.c.error(node, diagnostics.A_value_of_type_0_cannot_be_copied_into_an_object_when_option_static_is_enabled_because_it_can_be_a_string_or_an_array_unless_a_constraint_such_as_x_Colon_string_rules_them_out, r.c.TypeToString((&conversionPlanner{c: r.c}).normalize(t)))
}

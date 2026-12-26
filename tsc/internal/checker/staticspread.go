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

// isAlwaysRecord reports whether the constraint of a type proves that its values are records. Only a record or a dictionary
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
		return c.isRecord(t)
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

// A joinedPart is a type that a property can have after the first parts of an object literal.
type joinedPart struct {
	t *Type // Nil if there is no such property yet
	// The value can come from the part of the literal that is asked for.
	isTraced bool
}

// joinSpreadTypes returns the type that getSpreadType gives a property which the right side may leave out.
func (c *Checker) joinSpreadTypes(left *Type, right *Type) *Type {
	right = c.removeMissingOrUndefinedType(right)
	if c.removeMissingOrUndefinedType(left) == right {
		return left
	}
	return c.getUnionTypeEx([]*Type{left, right}, UnionReductionSubtype, nil, nil)
}

// getTypesInLiteral returns the types that a property of an object literal can have if its value comes from one part of the
// literal. There are several if another part is a union, and none if a later part always replaces the value. If the part is
// a spread, only the values of the given member of its type count. The types can depend on type parameters.
func (w *conversionWalker) getTypesInLiteral(part *ast.Node, name string, member *Type) []*Type {
	c := w.c
	literal := part.Parent
	states := []joinedPart{{}}
	for _, property := range literal.Properties() {
		if !ast.IsSpreadAssignment(property) {
			if nameType := c.getLiteralTypeFromPropertyName(property.Name()); isTypeUsableAsPropertyName(nameType) && getPropertyNameFromType(nameType) == name {
				states = []joinedPart{{c.getTypeOfSymbol(c.getSymbolOfDeclaration(property)), property == part}}
			}
			continue
		}
		members := c.tryMergeUnionOfObjectTypeAndEmptyObject(c.getReducedType(c.getTypeOfExpression(property.Expression())), false /*readonly*/).Distributed()
		if property == part {
			members = w.getUnfilledMembers(members, member)
		}
		var next []joinedPart
		for _, state := range states {
			for _, t := range members {
				joined := state
				if prop := c.getPropertyOfType(t, name); prop != nil && c.isSpreadableProperty(prop) {
					own := joinedPart{c.getNonMissingTypeOfSymbol(prop), property == part}
					if state.t == nil || prop.Flags()&ast.SymbolFlagsOptional == 0 {
						joined = own
					} else {
						joined = joinedPart{c.joinSpreadTypes(state.t, own.t), state.isTraced || own.isTraced}
					}
				}
				next = core.AppendIfUnique(next, joined)
			}
		}
		states = next
	}
	var types []*Type
	for _, state := range states {
		if state.isTraced {
			types = core.AppendIfUnique(types, state.t)
		}
	}
	return types
}

// getUnfilledMembers returns the members of a type that become the given one when the type arguments are filled in, or all if
// they can't be found, because the spread of a union with `{}` has optional properties instead.
func (w *conversionWalker) getUnfilledMembers(members []*Type, filled *Type) []*Type {
	c := w.c
	p := &conversionPlanner{c: c}
	filled = c.getRegularTypeOfObjectLiteral(filled)
	found := core.Filter(members, func(t *Type) bool {
		return someType(p.normalize(w.env.fill(c, c.getRegularTypeOfObjectLiteral(t))), func(t *Type) bool { return c.getRegularTypeOfObjectLiteral(t) == filled })
	})
	if len(found) == 0 {
		return members
	}
	return found
}

// containsMembers reports whether each member of a type is also a member of another one.
func (c *Checker) containsMembers(union *Type, t *Type) bool {
	return everyType(t, func(t *Type) bool {
		return someType(union, func(other *Type) bool { return t == other || c.isTypeIdenticalTo(t, other) })
	})
}

// getJoinedTarget returns the type to which a value has to be converted when it becomes a property of an object literal, or nil if it
// stays as it is. It fails if that depends on the value of another part.
func (w *conversionWalker) getJoinedTarget(part *ast.Node, name string, source *Type, types []*Type) (target *Type, ok bool) {
	c := w.c
	for _, t := range types {
		t = w.env.fill(c, t)
		if c.containsMembers(t, source) {
			continue
		}
		if c.isTypeAssignableTo(source, t) && c.getConversionPlan(source, t, false /*open*/) == nil {
			continue
		}
		target = t
	}
	if target == nil {
		return nil, true
	}
	if len(types) > 1 {
		return target, false
	}
	if declared := w.getDeclaredType(part.Parent); declared != nil {
		p := &conversionPlanner{c: c}
		var parts []*Type
		for _, member := range declared.Distributed() {
			if !isPrimitiveConversionType(member) && !p.isGeneric(member) {
				if t := p.getPart(member, propertyKey(name)); t != nil {
					parts = append(parts, t)
				}
			}
		}
		if len(parts) != 0 {
			target = w.getPartTarget(source, target, c.getUnionType(parts))
		}
	}
	return target, true
}

// visitSpreadLiteral converts the properties that are written in an object literal, and that a later spread can replace. Those of a
// spread are converted by getSpreadReader.
func (w *conversionWalker) visitSpreadLiteral(node *ast.Node) {
	c := w.c
	properties := node.Properties()
	last := core.FindLastIndex(properties, ast.IsSpreadAssignment)
	if last < 0 || ast.IsAssignmentTarget(node) {
		return
	}
	literalType := w.typeOf(node)
	for _, property := range properties[:last] {
		if ast.IsSpreadAssignment(property) {
			w.checkSpreadParts(property)
			continue
		}
		nameType := c.getLiteralTypeFromPropertyName(property.Name())
		if !isTypeUsableAsPropertyName(nameType) {
			continue
		}
		name := getPropertyNameFromType(nameType)
		source := w.typeOfProperty(property)
		types := w.getTypesInLiteral(property, name, nil /*member*/)
		if len(types) == 0 {
			continue
		}
		target, ok := w.getJoinedTarget(property, name, source, types)
		if !ok {
			w.failJoinedPart(property.Name(), source, types)
			continue
		}
		if p := (&conversionPlanner{c: c}); p.holdsFunction(core.OrElse(target, source)) && !c.isDictionary(literalType) {
			// The union can also need labels.
			reader := w.getMovedReader(literalType, propertyKey(name), core.OrElse(target, source))
			if reader.failed {
				w.failJoinedPart(property.Name(), source, types)
				continue
			}
			if reader.union != nil && reader.union != source {
				target = reader.union
			}
		}
		if target == nil {
			continue
		}
		switch property.Kind {
		case ast.KindPropertyAssignment:
			w.convert(property.Initializer(), target)
		case ast.KindShorthandPropertyAssignment:
			w.convert(property.Name(), target)
		default:
			w.failJoinedPart(property.Name(), source, types)
		}
	}
	w.checkSpreadParts(properties[last])
}

func (w *conversionWalker) typeOfProperty(property *ast.Node) *Type {
	return w.env.fill(w.c, w.c.getRegularTypeOfObjectLiteral(w.c.getTypeOfSymbol(w.c.getSymbolOfDeclaration(property))))
}

// checkSpreadParts reports a property of a spread whose conversion depends on the value of another part.
func (w *conversionWalker) checkSpreadParts(spread *ast.Node) {
	c := w.c
	p := &conversionPlanner{c: c}
	for _, member := range p.normalize(w.typeOf(spread.Expression())).Distributed() {
		if isPrimitiveConversionType(member) || p.isGeneric(member) {
			continue
		}
		for _, prop := range c.getPropertiesOfType(member) {
			source, types := c.getNonMissingTypeOfSymbol(prop), w.getTypesInLiteral(spread, prop.Name(), member)
			if _, ok := w.getJoinedTarget(spread, prop.Name(), source, types); !ok {
				w.failJoinedPart(spread, source, types)
				return
			}
		}
	}
}

func (w *conversionWalker) failJoinedPart(node *ast.Node, source *Type, types []*Type) {
	c := w.c
	c.error(node, diagnostics.Converting_type_0_to_type_1_is_not_supported_yet, c.TypeToString(source), c.TypeToString(c.getUnionType(types)))
}

// getSpreadReader returns the reader for a value that is spread into an object literal, whose type can be a union that is
// ambiguous only without the properties that are replaced.
func (w *conversionWalker) getSpreadReader(spread *ast.Node) *valueReader {
	c := w.c
	literalType := w.typeOf(spread.Parent)
	// What follows such a value always replaces its properties, see checkGenericSpread.
	isGeneric := w.isGeneric(w.typeOf(spread.Expression()))
	return &valueReader{part: func(member *Type, key partKey, partType *Type) *valueReader {
		if isMethodKey(c, member, key) {
			// Such a spread is an error.
			return nil
		}
		if key.isRest {
			return w.getMovedReader(literalType, key, partType)
		}
		types := w.getTypesInLiteral(spread, key.name, member)
		if len(types) == 0 {
			// It is always replaced.
			return &valueReader{}
		}
		if isGeneric {
			return w.getMovedReader(literalType, key, partType)
		}
		target, ok := w.getJoinedTarget(spread, key.name, partType, types)
		if target == nil || !ok {
			// See checkSpreadParts for the second case.
			return w.getMovedReader(literalType, key, partType)
		}
		reader := w.getMovedReader(literalType, key, w.env.fill(c, types[0]))
		if reader.failed {
			return reader
		}
		return &valueReader{target: target, union: core.OrElse(reader.union, target)}
	}}
}

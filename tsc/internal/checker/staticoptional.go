package checker

import (
	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
)

// In ts-static, an optional property never contains `undefined`: `y?: T | undefined` means the same as `y?: T`. A conversion
// to a type with such a property accepts `undefined`, and leaves the property out. The entries of a dictionary work the same
// way, unless their type mentions `undefined`. A required property has to be present, also if its type is `undefined`.
//
// Only assignability accepts `undefined`, because the value has to be converted. The relations that decide whether one type
// can stand for another one don't.

// acceptsUndefined reports whether `undefined` belongs to a type.
func (c *Checker) acceptsUndefined(t *Type) bool {
	return t.flags&TypeFlagsAnyOrUnknown != 0 || someType(t, func(t *Type) bool { return t.flags&TypeFlagsVoidLike != 0 })
}

// isClassMember reports whether a property belongs to a class, whose values are never converted.
func (c *Checker) isClassMember(prop *ast.Symbol) bool {
	return prop.Parent() != nil && prop.Parent().Flags()&ast.SymbolFlagsClass != 0
}

// withoutOptionalUndefined removes `undefined` from the type of an optional property. That it can be missing stays.
func (c *Checker) withoutOptionalUndefined(prop *ast.Symbol, t *Type) *Type {
	if !c.static || prop == nil || prop.Flags()&ast.SymbolFlagsOptional == 0 || prop.Flags()&ast.SymbolFlagsProperty == 0 || c.isClassMember(prop) ||
		!someType(t, func(t *Type) bool { return t.flags&TypeFlagsUndefined != 0 && t != c.missingType }) {
		return t
	}
	return c.getOptionalType(c.withoutUndefined(t), true /*isProperty*/)
}

// withoutUndefined returns the values of a type for which the conversion to an optional property has something to convert.
func (r *Relater) withoutUndefined(t *Type) *Type {
	if !r.c.static || r.relation != r.c.assignableRelation && r.relation != r.c.comparableRelation {
		return t
	}
	return r.c.withoutUndefined(t)
}

func (c *Checker) withoutUndefined(t *Type) *Type {
	return c.filterType(t, func(t *Type) bool { return t.flags&TypeFlagsUndefined == 0 })
}

// splitUndefinedEntry does the same as splitUndefined for an entry of a dictionary. An entry whose types all belong to the target
// stays as it is: if a type argument is `undefined`, the target's entries can be `undefined` too.
func (p *conversionPlanner) splitUndefinedEntry(source *Type, target *Type) (*Type, bool) {
	if p.c.static && everyType(source, func(member *Type) bool { return someType(target, func(t *Type) bool { return t == member }) }) {
		return source, false
	}
	return p.splitUndefined(source, target)
}

// leavesOutUndefined reports whether a conversion to a type leaves out a property that is `undefined`.
func (c *Checker) leavesOutUndefined(target *Type, name *Type) bool {
	if !c.static || !isTypeUsableAsPropertyName(name) || !everyType(target, func(t *Type) bool { return t.flags&TypeFlagsObject != 0 && !c.isArrayOrTupleType(t) }) {
		return false
	}
	return everyType(target, func(t *Type) bool {
		if prop := c.getPropertyOfType(t, getPropertyNameFromType(name)); prop != nil {
			return prop.Flags()&ast.SymbolFlagsOptional != 0 && !c.isClassMember(prop)
		}
		info := c.getApplicableIndexInfo(t, name)
		return info != nil && !c.acceptsUndefined(info.valueType)
	})
}

// mayDropUndefined reports whether a type argument contains `undefined` where the other one doesn't. Two instances of a type
// can be related nevertheless, because `undefined` is accepted for an optional property.
func (r *Relater) mayDropUndefined(sources []*Type, targets []*Type) bool {
	for i, source := range sources {
		if i < len(targets) && r.withoutUndefined(source) != source && !r.c.acceptsUndefined(targets[i]) {
			return true
		}
	}
	return false
}

// omitsAnyUndefined reports whether some conversion of a plan leaves out a property that is `undefined`.
func (plan *conversionPlan) omitsAnyUndefined() bool {
	return plan.some(make(map[*conversionPlan]bool), func(plan *conversionPlan) bool {
		return plan.omitsUndefined || core.Some(plan.properties, func(property conversionPlanProperty) bool { return property.omitsUndefined })
	})
}

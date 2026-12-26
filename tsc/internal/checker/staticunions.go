package checker

import (
	"slices"
	"strings"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
	"github.com/microsoft/TypeScript/tsc/internal/debug"
)

// In ts-static, the members of a union keep the order in which they are written, because a value becomes the first member that
// it converts to, see docs/adr/0004-union-values-belong-to-one-member.md. TypeScript sorts them with CompareTypes instead, and
// some of its code relies on that. Two safeguards find such code after an update from upstream:
//
//   - assertUnionOrder checks each union that is created. It finds unions with keywords in the wrong place or with a member
//     twice, but it can't know in which order the other members were written.
//   - TestUsesOfUnionOrder lists the places that sort or search with CompareTypes, or remove subtypes.

// assertUnionOrder checks that a new union has the order of compareUnionMembers and no member twice.
func (c *Checker) assertUnionOrder(types []*Type) {
	if !c.static {
		return
	}
	debug.Assert(slices.IsSortedFunc(types, compareUnionMembers), unionOrderAdvice)
	if len(types) == 2 {
		debug.Assert(withoutParts(types[0]) != withoutParts(types[1]), unionOrderAdvice)
		return
	}
	seen := make(map[*Type]struct{}, len(types))
	for _, t := range types {
		seen[withoutParts(t)] = struct{}{}
	}
	debug.Assert(len(seen) == len(types), unionOrderAdvice)
}

const unionOrderAdvice = "a union of ts-static has its members in the wrong order, or one of them twice. The caller of " +
	"getUnionTypeFromSortedList has to keep the order of compareUnionMembers, for example by calling getUnionType instead. " +
	"Code from upstream that sorts with CompareTypes needs a branch for c.static. See staticunions.go."

// hasWrittenOrder reports whether a member keeps its written position in a union of ts-static. The others, such as
// `undefined` and `boolean`, come first and are sorted. Their position can't change the result of a conversion. That of
// `double` and `bigint` can, because `3` becomes the first of them.
func hasWrittenOrder(t *Type) bool {
	return t.flags&(TypeFlagsStringLiteral|TypeFlagsNumber|TypeFlagsNumberLiteral|TypeFlagsBigInt|TypeFlagsBigIntLiteral|TypeFlagsStructuredOrInstantiable) != 0
}

// compareUnionMembers orders the members of a union in ts-static. Members in their written order are equal.
func compareUnionMembers(t1, t2 *Type) int {
	switch o1, o2 := hasWrittenOrder(t1), hasWrittenOrder(t2); {
	case o1 && o2:
		return 0
	case o1:
		return 1
	case o2:
		return -1
	}
	return CompareTypes(t1, t2)
}

// getJoinReduction returns the reduction for the union of the values that an expression joins, such as the branches of `b ? x : y`
// or the elements of a list. In ts-static, it drops nothing, because converting a `Dog` to an `Animal` would delete its `bark`. Only
// identical types are merged.
func (c *Checker) getJoinReduction() UnionReduction {
	return core.IfElse(c.static, UnionReductionIdentical, UnionReductionSubtype)
}

// getBasesOfLiterals returns the kinds of types in a union, given those that it includes, that decide whether its literals are
// redundant. In ts-static, `1` stays next to `bigint`, because the first of `double | bigint` would take it otherwise. Only the
// type arguments that are inferred for several values are still reduced to one type.
func (c *Checker) getBasesOfLiterals(includes TypeFlags, reduction UnionReduction) TypeFlags {
	if c.static && reduction != UnionReductionSubtype {
		return includes &^ (TypeFlagsString | TypeFlagsNumber | TypeFlagsBigInt | TypeFlagsStringLiteral)
	}
	return includes
}

// removeIdenticalTypes removes the members of a union that are identical to an earlier one, such as those of the literals in
// `[{ x: 1.0 }, { x: 2.0 }]`.
func (c *Checker) removeIdenticalTypes(types []*Type) []*Type {
	// Only types with the same names are compared, because a list can have hundreds of different records.
	earlier := make(map[string][]*Type)
	return slices.DeleteFunc(types, func(t *Type) bool {
		if t.flags&(TypeFlagsObject|TypeFlagsIntersection) == 0 {
			return false
		}
		key := ""
		if !c.isGenericMappedType(t) {
			names := core.Map(c.getPropertiesOfType(t), func(prop *ast.Symbol) string { return prop.Name() })
			slices.Sort(names)
			key = strings.Join(names, "\x00")
		}
		if core.Some(earlier[key], func(other *Type) bool { return c.isSameType(t, other) }) {
			return true
		}
		earlier[key] = append(earlier[key], t)
		return false
	})
}

// findIdentical returns the member of a union that is identical to a type, or nil.
func (c *Checker) findIdentical(t *Type, members []*Type) *Type {
	if slices.Contains(members, t) {
		return t
	}
	return core.Find(members, func(member *Type) bool { return c.isSameType(t, member) })
}

// isSameType reports whether two types are identical, or two records with the same properties of which one is written as an
// intersection, as in `Animal & { breed: string }`.
func (c *Checker) isSameType(t *Type, other *Type) bool {
	if c.isTypeIdenticalTo(t, other) {
		return true
	}
	if (t.flags|other.flags)&TypeFlagsIntersection == 0 || !c.isRecord(t) || !c.isRecord(other) {
		return false
	}
	properties := c.getPropertiesOfType(t)
	return len(properties) == len(c.getPropertiesOfType(other)) && core.Every(properties, func(prop *ast.Symbol) bool {
		same := c.getPropertyOfType(other, prop.Name())
		return same != nil && (prop.Flags()^same.Flags())&ast.SymbolFlagsOptional == 0 && c.isTypeIdenticalTo(c.getTypeOfSymbol(prop), c.getTypeOfSymbol(same))
	})
}

// getOrderedOrigin creates the denormalized origin of a union in ts-static, or returns nil if the named unions
// overlap or their members aren't next to each other in the written order.
func (c *Checker) getOrderedOrigin(types []*Type, namedUnions []*Type) *Type {
	var ordered, keywords []*Type
	for _, t := range types {
		part := t
		if index := slices.IndexFunc(namedUnions, func(u *Type) bool { return slices.Contains(u.Types(), t) }); index >= 0 {
			part = namedUnions[index]
		}
		if hasWrittenOrder(part) {
			// The position of a named union is that of its first member with a written order.
			if hasWrittenOrder(t) || !core.Some(part.Types(), hasWrittenOrder) {
				ordered = core.AppendIfUnique(ordered, part)
			}
		} else {
			keywords = append(keywords, part)
		}
	}
	parts := append(keywords, ordered...)
	count := 0
	for _, t := range parts {
		count += len(t.Distributed())
	}
	if count != len(types) {
		return nil
	}
	if flattened, _ := c.addTypesToUnion(parts, nil); !slices.Equal(flattened, types) {
		return nil
	}
	return c.newUnionType(ObjectFlagsNone, parts)
}

// keepDeclaredOrder returns a narrowed union with its members in the order of the declared type. In ts-static they
// can be in another order where branches meet.
func (c *Checker) keepDeclaredOrder(t *Type, declaredType *Type) *Type {
	if !c.static || t == declaredType || t.flags&declaredType.flags&TypeFlagsUnion == 0 || !c.isTypeSubsetOf(t, declaredType) {
		return t
	}
	ordered := c.filterType(declaredType, func(member *Type) bool { return containsType(t.Types(), member) })
	if slices.Equal(ordered.Types(), t.Types()) {
		return t
	}
	return ordered
}

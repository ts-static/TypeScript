package checker

import (
	"slices"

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

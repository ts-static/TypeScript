package checker

import (
	"github.com/microsoft/TypeScript/tsc/internal/core"
)

// In ts-static, `{}` accepts only records and dictionaries, also in `T & {}`. TypeScript adds a `{}` or a `{} | null` to the type of
// a `v: T` after `v !== undefined`, and for `v ?? other` and `v?.q`. Here, the type is the one that `match` gives, such as
// `Unmatched<T, undefined>`. For a fixed type, it stays a union without some of its members.

// removeRuledOut returns the type that is left of another one after a test, given its members for which the facts can be true.
func (c *Checker) removeRuledOut(t *Type, reduced *Type, facts TypeFacts) *Type {
	var ruledOut *Type
	switch facts {
	case TypeFactsNEUndefined:
		ruledOut = c.undefinedType
	case TypeFactsNENull:
		ruledOut = c.nullType
	case TypeFactsNEUndefinedOrNull, TypeFactsTruthy:
		ruledOut = c.getUnionType([]*Type{c.undefinedType, c.nullType})
	default:
		return reduced
	}
	if t.flags&TypeFlagsUnknown != 0 {
		// As for `match`, no type says that more is known.
		return t
	}
	p := &conversionPlanner{c: c}
	return c.mapType(reduced, func(t *Type) *Type {
		if t.flags&(TypeFlagsInstantiable|TypeFlagsIntersection) == 0 || !p.isGeneric(t) || c.filterPossible(t, ruledOut).flags&TypeFlagsNever != 0 {
			return t
		}
		return core.OrElse(p.getUnmatchedType(t, ruledOut), c.neverType)
	})
}

// isNullable reports whether a type is `undefined`, `null` or `undefined | null`.
func isNullable(t *Type) bool {
	return everyType(t, func(t *Type) bool { return t.flags&TypeFlagsNullable != 0 }) && t.flags&TypeFlagsNever == 0
}

func includesNullable(t *Type, member *Type) bool {
	return someType(t, func(t *Type) bool { return t.flags == member.flags })
}

// filterPossible returns the members of `undefined | null` that a value of a type can be.
func (c *Checker) filterPossible(t *Type, nullable *Type) *Type {
	facts := c.getTypeFacts(t, TypeFactsEQUndefined|TypeFactsEQNull)
	return c.filterType(nullable, func(t *Type) bool {
		return facts&core.IfElse(t.flags&TypeFlagsNull != 0, TypeFactsEQNull, TypeFactsEQUndefined) != 0
	})
}

// joinTests returns the type arguments for `Unmatched`, so that tests for `undefined` and `null` give the same type in every order and
// together: `Unmatched<T, undefined | null>` for `Unmatched<Unmatched<T, null>, undefined>`. It leaves out what the value can't be.
func (c *Checker) joinTests(source *Type, target *Type) (*Type, *Type) {
	if !isNullable(target) {
		return source, target
	}
	target = c.filterPossible(source, target)
	if c.isUnmatchedType(source) && isNullable(source.AsConditionalType().extendsType) {
		target = c.getUnionType([]*Type{source.AsConditionalType().extendsType, target})
		source = source.AsConditionalType().checkType
	}
	// Unions keep the order in which they are created.
	return source, c.filterType(c.getUnionType([]*Type{c.undefinedType, c.nullType}), func(t *Type) bool { return includesNullable(target, t) })
}

// getFactsOfRuledOut returns the facts that can't be true for a value of a type because `Unmatched` rules them out. The constraint
// of the type doesn't show this if it says nothing about the value.
func (c *Checker) getFactsOfRuledOut(t *Type) TypeFacts {
	for t != nil && t.flags&TypeFlagsTypeParameter != 0 {
		t = c.getConstraintOfTypeParameter(t)
	}
	var facts TypeFacts
	for ; t != nil && c.isUnmatchedType(t); t = t.AsConditionalType().checkType {
		for _, member := range t.AsConditionalType().extendsType.Distributed() {
			switch {
			case member.flags&TypeFlagsUndefined != 0:
				facts |= TypeFactsEQUndefined | TypeFactsIsUndefined
			case member.flags&TypeFlagsNull != 0:
				facts |= TypeFactsEQNull | TypeFactsIsNull
			}
		}
	}
	if facts&TypeFactsIsUndefinedOrNull == TypeFactsIsUndefinedOrNull {
		facts |= TypeFactsEQUndefinedOrNull
	}
	return facts
}

// rulesOutMore reports whether a value of one `Unmatched` type has another one, because more tests for `undefined` and `null` were
// made: `Unmatched<T, undefined | null>` converts to `Unmatched<T, null>`.
func (r *Relater) rulesOutMore(source *Type, target *Type) bool {
	c := r.c
	if !c.static || !c.isUnmatchedType(source) || !c.isUnmatchedType(target) || !isNullable(target.AsConditionalType().extendsType) {
		return false
	}
	left := target.AsConditionalType().extendsType
	for t := source; c.isUnmatchedType(t); t = t.AsConditionalType().checkType {
		if ruledOut := t.AsConditionalType().extendsType; isNullable(ruledOut) {
			left = c.filterType(left, func(t *Type) bool { return !includesNullable(ruledOut, t) })
		}
		if left.flags&TypeFlagsNever != 0 && c.isTypeIdenticalTo(t.AsConditionalType().checkType, target.AsConditionalType().checkType) {
			return true
		}
	}
	// With type arguments, it can still be true. So a variance says nothing about it.
	c.reliabilityFlags |= RelationComparisonResultReportsUnmeasurable
	return false
}

// mayBeNoRecord reports whether a value of a `T` doesn't convert to `T & {}` because it can be a text, an array or anything else that
// isn't a record. TypeScript finds each of them assignable to `{}`.
func (r *Relater) mayBeNoRecord(source *Type, part *Type) bool {
	c := r.c
	return c.static && r.relation != c.comparableRelation && c.IsEmptyAnonymousObjectType(part) && c.isGenericObjectType(source) && !c.isAlwaysRecord(source)
}

// keepsBesideRecord reports whether a union keeps a type such as `Unmatched<T, undefined>` next to a record. For a `T` that can be a
// text, TypeScript takes it for a subtype of `{}` and would leave it out.
func (c *Checker) keepsBesideRecord(t *Type, record *Type) bool {
	return c.static && c.isUnmatchedType(t) && record.flags&TypeFlagsObject != 0 && someType(c.getBaseConstraintOrType(t), c.hasNoKeys)
}

// getIntersectionWithEmptyRecord returns what an intersection with `{}` is if the other parts tell: `never` if one of them is a text,
// an array or anything else that isn't a record, and `T` for a `T` that is always a record. Otherwise, it returns nil.
func (c *Checker) getIntersectionWithEmptyRecord(types []*Type) *Type {
	var others []*Type
	for _, t := range types {
		if !c.IsEmptyAnonymousObjectType(t) {
			others = append(others, t)
		}
	}
	for _, t := range others {
		if t.flags&TypeFlagsUnion != 0 {
			continue
		}
		constraint := t
		if t.flags&TypeFlagsTypeVariable != 0 {
			constraint = c.getBaseConstraintOfType(t)
		}
		if constraint != nil && constraint.flags&TypeFlagsNever == 0 && everyType(constraint, c.hasNoKeys) {
			return c.neverType
		}
	}
	if len(others) == 1 && others[0].flags&TypeFlagsTypeVariable != 0 && c.isAlwaysRecord(others[0]) {
		return others[0]
	}
	return nil
}

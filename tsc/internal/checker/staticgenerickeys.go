package checker

import (
	"slices"
	"strconv"
	"strings"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
	"github.com/microsoft/TypeScript/tsc/internal/diagnostics"
	"github.com/microsoft/TypeScript/tsc/internal/jsnum"
	"github.com/microsoft/TypeScript/tsc/internal/scanner"
)

// Generic code can read a value with a key that it doesn't know, as in `<T, K extends keyof T>(t: T, k: K) => t[k]`. In ts-static,
// the types say what it can find. Whether the value needs a conversion is decided in staticgenericreads.go.
//
//   - Only records and dictionaries have keys. For a string, an array, a function or a class, `keyof` is `never`, because
//     `length` and methods need a conversion that depends on `T`. A property that is named by a literal can still be read.
//   - The entry of a dictionary can be missing, so `T[K]` includes `undefined` if `T` is a dictionary. This is part of
//     getPropertyTypeForIndexType.
//   - For a mapped type `M` over unknown keys, `M[K]` includes `undefined` unless the key is certainly there. This is part of
//     substituteIndexedMappedType. `M[K]` itself stays exact when the type arguments are filled in.
//   - A type argument can have smaller properties than the constraint, and lack the optional ones. So only a value that fits for
//     every `T` converts to `T["a"]` or `keyof T`. A read of `t["a"]` has the type that the constraint declares.
//   - No new value converts to `Sizes[K]`, or to an entry `{ [P in K]: E }[K]` of a mapped type, because `K` can be `never`. The
//     second is part of getSimplifiedIndexedAccessTypeWorker. The same goes for `{ [P in keyof T]: E }["a"]`, because `T` can.

// hasNoKeys reports whether `keyof` is `never` for a type because it is neither a record nor a dictionary.
func (c *Checker) hasNoKeys(t *Type) bool {
	switch {
	case t.flags&TypeFlagsIntersection != 0:
		return core.Some(t.Types(), c.hasNoKeys)
	case t.flags&(TypeFlagsPrimitive|TypeFlagsTemplateLiteral|TypeFlagsStringMapping) != 0:
		return true
	case t.flags&TypeFlagsObject == 0 || t.objectFlags&ObjectFlagsMapped != 0:
		return false
	}
	return (&conversionPlanner{c: c}).kindOf(t) != valueKindRecord || t == c.globalStringType
}

// namesProperty reports whether each key that an index can be is the name of a public property, where the type of the object has
// no keys. The emitted code knows the property, so it can convert `length` and bind methods.
func (c *Checker) namesProperty(objectType *Type, index *Type) bool {
	if !someType(c.getBaseConstraintOrType(objectType), c.hasNoKeys) {
		return false
	}
	apparentType := c.getApparentType(objectType)
	return everyType(c.getBaseConstraintOrType(index), func(key *Type) bool {
		if key.flags&TypeFlagsStringLiteral == 0 {
			return false
		}
		prop := c.getPropertyOfType(apparentType, getPropertyNameFromType(key))
		return prop != nil && getDeclarationModifierFlagsFromSymbol(prop)&ast.ModifierFlagsNonPublicAccessibilityModifier == 0
	})
}

// mayMissKey reports whether a value of a generic mapped type can be without the property that an index reads. It is certainly
// there if the index can only be literals, and the constraint of the `T` in `keyof T` requires each of them. `-?` doesn't help,
// because the entries of a dictionary can still be missing.
func (c *Checker) mayMissKey(mappedType *Type, index *Type) bool {
	if !c.static || !c.isGenericMappedType(mappedType) {
		return false
	}
	var source *Type
	if c.isMappedTypeWithKeyofConstraintDeclaration(mappedType) {
		source = c.getBaseConstraintOrType(c.getModifiersTypeFromMappedType(mappedType))
	}
	return !everyType(c.getBaseConstraintOrType(index), func(key *Type) bool {
		if !isTypeUsableAsPropertyName(key) {
			return false
		}
		return source == nil || everyType(source, func(t *Type) bool {
			prop := c.getPropertyOfType(t, getPropertyNameFromType(key))
			return prop != nil && prop.Flags()&ast.SymbolFlagsOptional == 0
		})
	})
}

// copiesProperties reports whether a mapped type has the types of `T` itself, as `{ [P in keyof T]: T[P] }` or `{ [P in K]: T[P] }`
// for a `K extends keyof T`. Then `T[P]` already includes `undefined` where nothing can be found.
func (c *Checker) copiesProperties(mappedType *Type) bool {
	template := c.getTemplateTypeFromMappedType(mappedType)
	if template.flags&TypeFlagsIndexedAccess == 0 || template.AsIndexedAccessType().indexType != c.getTypeParameterFromMappedType(mappedType) {
		return false
	}
	var isKeyOfObject func(keys *Type) bool
	isKeyOfObject = func(keys *Type) bool {
		switch {
		case keys == nil:
			return false
		case keys.flags&TypeFlagsTypeParameter != 0:
			return isKeyOfObject(c.getConstraintOfTypeParameter(keys))
		case keys.flags&TypeFlagsIntersection != 0:
			return core.Some(keys.Types(), isKeyOfObject)
		}
		return keys.flags&TypeFlagsIndex != 0 && keys.AsIndexType().target == template.AsIndexedAccessType().objectType
	}
	return isKeyOfObject(c.getConstraintTypeFromMappedType(mappedType))
}

// acceptsNewEntry reports whether a value converts to an access of a generic mapped type if it converts to the type of the entries.
// It doesn't for `{ [P in K]: E }[K]` and `{ [P in keyof T]: E }["a"]`, because `K` and `T` can be `never`, and then the access has no
// values. With another known key, it doesn't if the mapped type removes the `?`, but the entry can still be missing. Then the type
// excludes an `undefined` that the entry can have.
func (c *Checker) acceptsNewEntry(mappedType *Type, index *Type) bool {
	return !c.static || !c.isGenericIndexType(index) && c.getMappedTypeThatCanBeNever(mappedType) == nil &&
		(getMappedTypeOptionality(mappedType) >= 0 || !c.mayMissKey(mappedType, index))
}

// getMappedTypeThatCanBeNever returns the `T` of a mapped type over `keyof T` if it can be `never`, because the mapped type is
// `never` then. It returns nil for any other type.
func (c *Checker) getMappedTypeThatCanBeNever(t *Type) *Type {
	if !c.isGenericMappedType(t) || c.getHomomorphicTypeVariable(core.OrElse(t.AsMappedType().target, t)) == nil {
		return nil
	}
	source := c.getActualTypeVariable(c.getModifiersTypeFromMappedType(t))
	if inner := c.getMappedTypeThatCanBeNever(source); inner != nil {
		return inner
	}
	if source.flags&TypeFlagsInstantiable != 0 ||
		source.flags&TypeFlagsIntersection != 0 && core.Some(source.Types(), func(t *Type) bool { return t.flags&TypeFlagsInstantiable != 0 }) {
		return source
	}
	return nil
}

// getOtherNameOfEntry returns what an access of a mapped type with a generic key stands for if the entries are those of another type:
// `Sizes[K]` for `{ [P in K]: Sizes[P] }[K]`. Otherwise, it returns the access itself.
func (c *Checker) getOtherNameOfEntry(access *Type, mappedType *Type, index *Type) *Type {
	template, parameter := c.getTemplateTypeFromMappedType(mappedType), c.getTypeParameterFromMappedType(mappedType)
	if getMappedTypeOptionality(mappedType) != 0 || c.getNameTypeFromMappedType(mappedType) != nil || template.flags&TypeFlagsIndexedAccess == 0 ||
		template.AsIndexedAccessType().indexType != parameter || c.mentionsAny(template.AsIndexedAccessType().objectType, []*Type{parameter}) {
		return access
	}
	return c.getSimplifiedType(c.getIndexedAccessType(template.AsIndexedAccessType().objectType, index), true /*writing*/)
}

// getNormalizedSource returns the source of a comparison in the form that is compared. Normalizing replaces `Form<T>[K]` by the type
// of the entries, which doesn't convert to `Form<T>[K]`. So this first removes the members of the source that already have the type
// of an entry in the target, as in a conversion from `Form<T>[K] | undefined` to `Form<T>[K] | string | undefined`.
func (r *Relater) getNormalizedSource(source *Type, target *Type, reportErrors bool) *Type {
	c := r.c
	if !c.static || !core.Some(source.Distributed(), c.isEntryOfMappedType) {
		return c.getNormalizedType(source, false /*writing*/)
	}
	entries := core.Filter(target.Distributed(), c.isEntryOfMappedType)
	if r.relation == c.identityRelation && (source.flags|target.flags)&TypeFlagsUnion != 0 {
		entries = nil
	}
	rest := c.filterType(source, func(member *Type) bool {
		return !core.Some(entries, func(entry *Type) bool { return r.isSameEntry(member, entry) })
	})
	if rest.flags&TypeFlagsNever != 0 {
		return c.getNormalizedType(target, true /*writing*/)
	}
	normalized := c.getNormalizedType(rest, false /*writing*/)
	if reportErrors && c.isEntryOfMappedType(rest) && c.isEntryOfMappedType(target) && c.getSimplifiedType(target, true /*writing*/) == target &&
		r.isRelatedTo(normalized, target, RecursionFlagsBoth, false /*reportErrors*/) == TernaryFalse {
		// The error is about the two objects or the two keys.
		return rest
	}
	return normalized
}

// replaceKnownEntries replaces accesses of generic mapped types by what they stand for, if that is the same for every type argument:
// `{ [P in K | "a"]: double }["a"]` by `double`, but not `{ [P in K]: double }[K]`.
func (c *Checker) replaceKnownEntries(t *Type) *Type {
	return c.mapType(t, func(t *Type) *Type {
		if t.flags&TypeFlagsIndexedAccess != 0 {
			if simplified := c.getSimplifiedType(t, true /*writing*/); simplified == c.getSimplifiedType(t, false /*writing*/) {
				return simplified
			}
		}
		return t
	})
}

// isEntryOfMappedType reports whether a type is an access such as `Form<T>[K]`, or an intersection with one.
func (c *Checker) isEntryOfMappedType(t *Type) bool {
	if t.flags&TypeFlagsIntersection != 0 {
		return core.Some(t.Types(), c.isEntryOfMappedType)
	}
	return t.flags&TypeFlagsIndexedAccess != 0 && c.isGenericMappedType(t.AsIndexedAccessType().objectType)
}

// isSameEntry reports whether a value of one entry has the type of another, because the object and the key convert: `Form<T>[L]` for
// `Form<T>[K]` if `L extends K`.
func (r *Relater) isSameEntry(source *Type, target *Type) bool {
	if source.flags&TypeFlagsIntersection != 0 {
		return r.relation != r.c.identityRelation && core.Some(source.Types(), func(t *Type) bool { return r.isSameEntry(t, target) })
	}
	if source.flags&TypeFlagsIndexedAccess != 0 && source.AsIndexedAccessType().indexType.flags&TypeFlagsUnion == 0 {
		if mappedType := source.AsIndexedAccessType().objectType; r.c.isGenericMappedType(mappedType) {
			source = r.c.getOtherNameOfEntry(source, mappedType, source.AsIndexedAccessType().indexType)
		}
	}
	if source == target {
		return true
	}
	if !r.c.isEntryOfMappedType(source) || target.flags&TypeFlagsIndexedAccess == 0 {
		return false
	}
	from, to := source.AsIndexedAccessType(), target.AsIndexedAccessType()
	return r.isRelatedTo(from.objectType, to.objectType, RecursionFlagsBoth, false /*reportErrors*/) == TernaryTrue &&
		r.isRelatedTo(from.indexType, to.indexType, RecursionFlagsBoth, false /*reportErrors*/) == TernaryTrue && !r.mayFindNothing(from, to)
}

// getTypeOfCopiedEntry returns the type of the entries of a mapped type over a dictionary. `{ [P in keyof T]: T[P] }` only has
// the entries that are present in `T`, so `T[P]` includes no `undefined` for them. It does inside of another type, as in
// `{ [P in keyof T]: { v: T[P] } }`, because generic code can create such a value from a `T[K]` that wasn't found.
func (c *Checker) getTypeOfCopiedEntry(mappedType *Type, key *Type, entryType *Type) *Type {
	if !c.acceptsUndefined(entryType) {
		return entryType
	}
	declared := core.OrElse(mappedType.AsMappedType().target, mappedType)
	source, parameter := c.getModifiersTypeFromMappedType(declared), c.getTypeParameterFromMappedType(declared)
	mapper := appendTypeMapping(mappedType.AsMappedType().mapper, parameter, key)
	return c.getUnionType(core.Map(c.getTemplateTypeFromMappedType(declared).Distributed(), func(t *Type) *Type {
		if t.flags&TypeFlagsIndexedAccess != 0 && t.AsIndexedAccessType().objectType == source && t.AsIndexedAccessType().indexType == parameter {
			if entry := c.getIndexedAccessTypeOrUndefined(c.instantiateType(source, mapper), key, AccessFlagsPresentEntry, nil, nil); entry != nil {
				return entry
			}
		}
		return c.instantiateType(t, mapper)
	}))
}

// comparesWithConstraint reports whether a value converts to a type such as `T["a"]` or `Sizes[K]` if it fits the constraint. In
// ts-static, it doesn't, because the constraint only says which values there can be at most. That is the same for a fixed type with
// a generic key, where every property is a `double`: `K` can be `never`, and `Sizes[never]` has no values.
func (r *Relater) comparesWithConstraint(source *Type, target *Type, reportErrors bool) bool {
	c := r.c
	if !c.static || r.relation != c.assignableRelation {
		return true
	}
	if reportErrors {
		r.explainNewValue(source, target)
	}
	return false
}

// explainNewValue names the type that a program can write instead of one such as `Sizes[K]`, and reports whether there is one.
func (r *Relater) explainNewValue(source *Type, target *Type) bool {
	c := r.c
	key, t := c.getTypeForNewValue(source, target)
	if t == nil {
		return false
	}
	r.reportError(diagnostics.X_0_has_no_values_if_1_is_never_so_only_a_value_that_already_has_this_type_is_accepted_For_a_new_value_write_the_type_of_the_properties_which_is_2, c.TypeToString(target), c.TypeToString(key), c.TypeToString(t))
	return true
}

// failsForNewBoolean explains why a `boolean` doesn't convert to a type such as `Sizes[K]`. It is the union `true | false`, for whose
// members TypeScript reports no errors of their own. Other unions name the member that fails.
func (r *Relater) failsForNewBoolean(source *Type, target *Type, reportErrors bool, intersectionState IntersectionState) bool {
	return r.c.static && reportErrors && r.relation == r.c.assignableRelation && source.flags&TypeFlagsBoolean != 0 && target.flags&TypeFlagsIndexedAccess != 0 &&
		r.eachTypeRelatedToType(source, target, false /*reportErrors*/, intersectionState) == TernaryFalse && r.explainNewValue(source, target)
}

// getTypeForNewValue returns the type that a program can write instead of `Sizes[K]` or `Form<T>[K]` to accept a value, and the key
// that can be `never`. It returns nil if there is none.
func (c *Checker) getTypeForNewValue(source *Type, target *Type) (key *Type, result *Type) {
	key = c.getKeyThatCanBeNever(target)
	if key == nil || c.isEntryOfMappedType(source) {
		return nil, nil
	}
	entry := c.getTypeOfNewEntry(target)
	if entry == target && source.flags&TypeFlagsInstantiable != 0 {
		return nil, nil
	}
	entry = c.mapType(entry, func(t *Type) *Type {
		if c.getKeyThatCanBeNever(t) != nil {
			return c.getBaseConstraintOfType(t)
		}
		return t
	})
	if entry == nil {
		return nil, nil
	}
	// An `undefined` that the value doesn't need would only be in the way.
	for _, t := range []*Type{c.getTypeWithFacts(entry, TypeFactsNEUndefined), entry} {
		if t.flags&TypeFlagsNever == 0 && c.isTypeAssignableTo(source, t) {
			return key, t
		}
	}
	return nil, nil
}

// getTypeOfNewEntry replaces an access of a mapped type by the type of the entries: `Form<T>[K]` by `Field<T[K]>`.
func (c *Checker) getTypeOfNewEntry(t *Type) *Type {
	if t.flags&TypeFlagsIndexedAccess == 0 {
		return t
	}
	access := t.AsIndexedAccessType()
	if c.isGenericMappedType(access.objectType) {
		mapper := newSimpleTypeMapper(c.getTypeParameterFromMappedType(access.objectType), access.indexType)
		return c.mapType(c.instantiateType(c.getTemplateTypeFromMappedType(access.objectType), mapper), c.getTypeOfNewEntry)
	}
	if objectType := c.getTypeOfNewEntry(access.objectType); objectType != access.objectType {
		if property := c.getIndexedAccessTypeOrUndefined(objectType, access.indexType, AccessFlagsNone, nil /*accessNode*/, nil /*alias*/); property != nil {
			return c.getTypeOfNewEntry(property)
		}
	}
	return t
}

// getKeyThatCanBeNever returns the generic key of an access such as `Sizes[K]`, `Shapes[K]["width"]` or `Form<T>[K]`, or the `T` of
// `Form<T>["name"]`. If it is `never`, so is the access. It returns nil if there is none, and for `T[K]`, for which no other type
// accepts more values.
func (c *Checker) getKeyThatCanBeNever(t *Type) *Type {
	var key *Type
	for t.flags&TypeFlagsIndexedAccess != 0 {
		access := t.AsIndexedAccessType()
		if c.isGenericIndexType(access.indexType) {
			key = access.indexType
		}
		t = access.objectType
		if key == nil {
			key = c.getMappedTypeThatCanBeNever(t)
		}
	}
	if c.isGenericObjectType(t) && !c.isGenericMappedType(t) {
		return nil
	}
	return key
}

// mayFindNothing reports whether the type argument for `U` in `U["a"]` may not declare the property, because it is optional in the
// constraint. Then `U["a"]` is `unknown`, and doesn't convert to `T["a"]`, although `U` converts to `T`.
func (r *Relater) mayFindNothing(source *IndexedAccessType, target *IndexedAccessType) bool {
	c := r.c
	if !c.static || r.relation == c.comparableRelation || r.relation == c.identityRelation || !c.isGenericObjectType(source.objectType) ||
		c.isTypeIdenticalTo(source.objectType, target.objectType) || everyType(c.getBaseConstraintOrType(source.objectType), c.hasNoKeys) ||
		r.isRelatedTo(source.indexType, c.getIndexType(source.objectType), RecursionFlagsBoth, false /*reportErrors*/) == TernaryTrue {
		return false
	}
	c.reliabilityFlags |= RelationComparisonResultReportsUnmeasurable
	return true
}

// hasKeysOf reports whether a type certainly has all keys of another one that it converts to. A type can convert to one with more
// optional properties, so only the type itself has them, or an intersection with it.
func (r *Relater) hasKeysOf(t *Type, other *Type) bool {
	c := r.c
	if !c.static || r.relation == c.comparableRelation {
		return true
	}
	otherParts := []*Type{other}
	if other.flags&TypeFlagsIntersection != 0 {
		otherParts = core.Filter(other.Types(), func(t *Type) bool { return !c.IsEmptyAnonymousObjectType(t) })
	}
	if core.Every(otherParts, func(other *Type) bool { return c.contains(t, other) }) {
		return true
	}
	// With type arguments, all keys can still be there. So a variance says nothing about them.
	c.reliabilityFlags |= RelationComparisonResultReportsUnmeasurable
	return false
}

// getKeysOfConstraint returns the keys that `keyof T` certainly has, going by what `T` simplifies to, or else by its constraint.
func (r *Relater) getKeysOfConstraint(t *Type, constraint *Type, indexFlags IndexFlags) *Type {
	c := r.c
	if !c.static || r.relation == c.comparableRelation || c.getSimplifiedType(t, false /*writing*/) != t {
		return c.getIndexTypeEx(constraint, indexFlags)
	}
	return c.getRequiredKeys(constraint, indexFlags, nil)
}

// getRequiredKeys returns the keys that every type has that satisfies a constraint. It may not declare the optional ones.
func (c *Checker) getRequiredKeys(t *Type, indexFlags IndexFlags, outer []*Type) *Type {
	t = c.getReducedType(t)
	getKeys := func(t *Type) *Type { return c.getRequiredKeys(t, indexFlags, outer) }
	switch {
	case slices.Contains(outer, t):
		return c.neverType
	case c.hasNoKeys(t):
		return c.neverType
	case t.flags&TypeFlagsUnion != 0:
		return c.getIntersectionType(core.Map(t.Types(), getKeys))
	case t.flags&TypeFlagsIntersection != 0:
		return c.getUnionType(core.Map(t.Types(), getKeys))
	case t.flags&TypeFlagsInstantiableNonPrimitive != 0:
		constraint := c.getSimplifiedTypeOrConstraint(t)
		if constraint == nil {
			return c.neverType
		}
		return c.getRequiredKeys(constraint, indexFlags, append(outer, t))
	case c.isGenericMappedType(t):
		modifiers, source := getMappedTypeModifiers(t), c.getModifiersTypeFromMappedType(t)
		switch {
		case modifiers&MappedTypeModifiersIncludeOptional != 0:
			return c.neverType
		case modifiers&MappedTypeModifiersExcludeOptional != 0 || source.flags&TypeFlagsUnknown != 0:
			return c.getIndexTypeEx(t, indexFlags)
		case c.getNameTypeFromMappedType(t) != nil:
			return c.neverType
		}
		// The type has the optional properties of its source.
		keys := c.getRequiredKeys(source, indexFlags, append(outer, t))
		if c.isMappedTypeWithKeyofConstraintDeclaration(t) {
			return keys
		}
		return c.getIntersectionType([]*Type{c.getConstraintTypeFromMappedType(t), keys})
	case t.flags&TypeFlagsObject != 0:
		optional := core.Filter(c.getPropertiesOfType(t), func(prop *ast.Symbol) bool { return prop.Flags()&ast.SymbolFlagsOptional != 0 })
		if len(optional) != 0 {
			names := core.Map(optional, func(prop *ast.Symbol) *Type {
				return c.getLiteralTypeFromProperty(prop, TypeFlagsStringOrNumberLiteralOrUnique, false /*includeNonPublic*/)
			})
			return c.filterType(c.getIndexTypeEx(t, indexFlags), func(key *Type) bool { return !slices.Contains(names, key) })
		}
	}
	return c.getIndexTypeEx(t, indexFlags)
}

// isKeyOfConstraint reports whether the constraint of a type has a key, which may be optional. It is enough to read a value: if the
// type argument doesn't declare the property, `T["a"]` is `unknown`.
func (c *Checker) isKeyOfConstraint(objectType *Type, index *Type) bool {
	var hasKey func(t *Type, outer []*Type) bool
	hasKey = func(t *Type, outer []*Type) bool {
		inner := func(t *Type) bool { return hasKey(t, outer) }
		switch {
		case slices.Contains(outer, t):
			return false
		case c.isTypeAssignableTo(index, c.getIndexType(t)):
			return true
		case t.flags&TypeFlagsUnion != 0:
			return core.Every(t.Types(), inner)
		case t.flags&TypeFlagsIntersection != 0:
			return core.Some(t.Types(), inner)
		case t.flags&TypeFlagsInstantiableNonPrimitive != 0:
			constraint := c.getSimplifiedTypeOrConstraint(t)
			return constraint != nil && hasKey(constraint, append(outer, t))
		case c.isGenericMappedType(t) && c.isMappedTypeWithKeyofConstraintDeclaration(t) && c.getNameTypeFromMappedType(t) == nil:
			return hasKey(c.getModifiersTypeFromMappedType(t), append(outer, t))
		}
		return false
	}
	return c.isGenericObjectType(objectType) && hasKey(objectType, nil)
}

// contains reports whether every member of a type is one of another type, perhaps with more properties: the type itself, an
// intersection with it, or a conditional type that only removes some of its members, such as `Unmatched<T, null>`.
func (c *Checker) contains(t *Type, other *Type) bool {
	switch {
	case c.isTypeIdenticalTo(t, other) || t.flags&TypeFlagsNever != 0:
		return true
	case t.flags&TypeFlagsIntersection != 0:
		return core.Some(t.Types(), func(t *Type) bool { return c.contains(t, other) })
	case t.flags&TypeFlagsSubstitution != 0:
		return c.contains(t.AsSubstitutionType().baseType, other)
	case t.flags&TypeFlagsConditional != 0:
		return c.contains(c.getTrueTypeFromConditionalType(t), other) && c.contains(c.getFalseTypeFromConditionalType(t), other)
	}
	return false
}

// getIndexOfGenericAccess returns the index type of an access that isn't resolved yet. TypeScript reads the elements of an array
// with a `number`, but the type that a program writes for them is `T[bigint]`.
func (c *Checker) getIndexOfGenericAccess(objectType *Type, indexType *Type) *Type {
	if c.static && indexType == c.numberType && c.isIndexable(c.getBaseConstraintOrType(objectType)) {
		return c.bigintType
	}
	return indexType
}

// ownTypesRelatedTo reports whether a value of a type parameter `T` converts to a type that mentions the types of its parts, such
// as `{ a: T["a"] }` or `T[bigint][]`. They fit every `T`, although the constraint doesn't show it.
func (r *Relater) ownTypesRelatedTo(source *Type, target *Type) Ternary {
	if r.relation != r.c.assignableRelation {
		return TernaryFalse
	}
	own := r.c.getConstraintWithOwnTypes(source, target)
	if own == nil {
		return TernaryFalse
	}
	return r.isRelatedTo(own, target, RecursionFlagsSource, false /*reportErrors*/)
}

// getConstraintWithOwnTypes returns the constraint of `T` with the types of the type argument: `{ a: T["a"] }` for
// `T extends { a: string }`. It returns nil if they can't matter for the target.
func (c *Checker) getConstraintWithOwnTypes(t *Type, target *Type) *Type {
	if !c.static || t.flags&TypeFlagsTypeVariable == 0 || target.flags&TypeFlagsObject == 0 || !c.couldContainTypeVariables(target) {
		return nil
	}
	constraint := c.getBaseConstraintOfType(t)
	if constraint == nil || someType(constraint, func(t *Type) bool { return t.flags&TypeFlagsObject == 0 || c.isGenericObjectType(t) }) {
		return nil
	}
	mayMention := func(t *Type) bool { return t != nil && c.couldContainTypeVariables(t) }
	own := c.mapType(constraint, func(member *Type) *Type {
		switch {
		case c.isArrayType(member) && c.isArrayType(target):
			return c.createArrayType(c.getIndexedAccessType(t, c.bigintType))
		case isTupleType(member) && member.TargetTupleType().combinedFlags&ElementFlagsVariable == 0:
			types := slices.Clone(c.getTypeArguments(member))
			for i := range types {
				index := c.getBigIntLiteralType(jsnum.NewPseudoBigInt(strconv.Itoa(i), false /*negative*/))
				if mayMention(c.getTypeOfPropertyOfType(target, strconv.Itoa(i))) {
					types[i] = c.getIndexedAccessType(t, index)
				}
			}
			return c.createTupleTypeEx(types, member.TargetTupleType().elementInfos, false /*readonly*/)
		case c.isRecord(member):
			for _, prop := range c.getPropertiesOfType(member) {
				name := c.getLiteralTypeFromProperty(prop, TypeFlagsStringLiteral, false /*includeNonPublic*/)
				if name.flags&TypeFlagsStringLiteral != 0 && mayMention(c.getTypeOfPropertyOfType(target, prop.Name())) {
					member = c.withProperty(member, prop.Name(), c.getIndexedAccessType(t, name), prop.Flags()&ast.SymbolFlagsOptional != 0)
				}
			}
		}
		return member
	})
	if own == constraint {
		return nil
	}
	return own
}

// suggestNamedType adds to an error how a function gets the exact type of a value that was read through a constraint, if the target
// needs it, as in `<T extends { a: string }>(t: T): T["a"] => t.a`.
func (r *Relater) suggestNamedType(target *Type) {
	c := r.c
	if !c.static || r.errorNode == nil || r.errorChain == nil || r.relation != c.assignableRelation || !core.Some(target.Distributed(), func(t *Type) bool {
		return t.flags&TypeFlagsIndexedAccess != 0 && c.getKeyThatCanBeNever(t) == nil
	}) {
		return
	}
	value := getCheckedValue(r.errorNode)
	if value == nil {
		return
	}
	object, pattern := c.describeGenericRead(value, "S")
	if object == nil {
		return
	}
	args := []any{c.TypeToString(object), c.TypeToString(c.GetNonNullableType(c.getTypeOfExpression(value))), pattern}
	// The chain can be shared with a saved state.
	var addLast func(chain *ErrorChain) *ErrorChain
	addLast = func(chain *ErrorChain) *ErrorChain {
		if chain == nil {
			return &ErrorChain{message: diagnostics.This_value_was_read_from_a_0_so_it_has_the_type_1_that_the_constraint_declares_without_what_the_type_argument_adds_To_keep_the_exact_type_name_it_as_in_S_extends_1_value_Colon_2, args: args}
		}
		return &ErrorChain{next: addLast(chain.next), message: chain.message, args: chain.args}
	}
	r.errorChain = addLast(r.errorChain)
}

// getCheckedValue returns the expression whose type was compared, for the node at which the error is reported.
func getCheckedValue(node *ast.Node) *ast.Node {
	parent := node.Parent
	switch {
	case ast.IsReturnStatement(node):
		return node.Expression()
	case ast.IsVariableDeclaration(node) || ast.IsPropertyAssignment(node):
		return node.Initializer()
	case parent != nil && (ast.IsVariableDeclaration(parent) || ast.IsPropertyAssignment(parent)) && parent.Name() == node:
		return parent.Initializer()
	case ast.IsExpression(node):
		return node
	}
	return nil
}

// describeGenericRead returns the type from which an expression reads by name or index, if it depends on a type parameter. It also
// writes a type like it, in which the given type stands for the part that is read: `{ a: { b: S } }` for `t.a.b`.
func (c *Checker) describeGenericRead(node *ast.Node, part string) (object *Type, pattern string) {
	node = ast.SkipParentheses(node)
	switch {
	case ast.IsIdentifier(node):
		symbol := c.getResolvedSymbol(node)
		declaration := symbol.ValueDeclaration()
		switch {
		case declaration == nil:
			return nil, ""
		case ast.IsBindingElement(declaration):
			return c.describeGenericPattern(declaration, part)
		case ast.IsVariableDeclaration(declaration) && declaration.Type() == nil && declaration.Initializer() != nil:
			return c.describeGenericRead(declaration.Initializer(), part)
		}
	case ast.IsPropertyAccessExpression(node):
		return c.describeObject(node.Expression(), node.Name().Text(), part)
	case ast.IsElementAccessExpression(node):
		argument := node.AsElementAccessExpression().ArgumentExpression
		if ast.IsStringLiteralLike(argument) {
			return c.describeObject(node.Expression(), argument.Text(), part)
		}
		t := c.getDeclaredTypeOfValue(node.Expression())
		constraint := c.getBaseConstraintOrType(t)
		switch {
		case everyType(constraint, c.isArrayType):
			pattern = part + "[]"
		case isTupleType(constraint) && ast.IsNumericLiteral(argument):
			types := core.Map(c.getTypeArguments(constraint), c.TypeToString)
			index, err := strconv.Atoi(argument.Text())
			if err != nil || index >= len(types) || constraint.TargetTupleType().combinedFlags&ElementFlagsNonRequired != 0 {
				return nil, ""
			}
			types[index] = part
			pattern = "[" + strings.Join(types, ", ") + "]"
		default:
			return nil, ""
		}
		if c.isGenericObjectType(t) {
			return t, pattern
		}
		return c.describeGenericRead(node.Expression(), pattern)
	}
	return nil, ""
}

func (c *Checker) describeObject(node *ast.Node, name string, part string) (object *Type, pattern string) {
	t := c.getDeclaredTypeOfValue(node)
	pattern = describeProperty(c.getPropertyOfType(c.getBaseConstraintOrType(t), name), name, part)
	switch {
	case !everyType(c.getBaseConstraintOrType(t), c.isRecord):
		return nil, ""
	case c.isGenericObjectType(t):
		return t, pattern
	}
	return c.describeGenericRead(node, pattern)
}

func (c *Checker) describeGenericPattern(element *ast.Node, part string) (object *Type, pattern string) {
	name := element.PropertyName()
	if name == nil {
		name = element.Name()
	}
	if !ast.IsObjectBindingPattern(element.Parent) || !ast.IsIdentifier(name) || element.AsBindingElement().DotDotDotToken != nil || element.Initializer() != nil {
		return nil, ""
	}
	pattern = describeProperty(nil /*prop*/, name.Text(), part)
	parent := element.Parent.Parent
	switch {
	case ast.IsBindingElement(parent):
		return c.describeGenericPattern(parent, pattern)
	case parent.Type() != nil:
		if t := c.getTypeFromTypeNode(parent.Type()); c.isGenericObjectType(t) && everyType(c.getBaseConstraintOrType(t), c.isRecord) {
			return t, describeProperty(c.getPropertyOfType(c.getBaseConstraintOrType(t), name.Text()), name.Text(), part)
		}
	case ast.IsVariableDeclaration(parent) && parent.Initializer() != nil:
		return c.describeObject(parent.Initializer(), name.Text(), part)
	}
	return nil, ""
}

func describeProperty(prop *ast.Symbol, name string, part string) string {
	if !scanner.IsIdentifierText(name, core.LanguageVariantStandard) {
		name = strconv.Quote(name)
	}
	if prop != nil && prop.Flags()&ast.SymbolFlagsOptional != 0 {
		name += "?"
	}
	return "{ " + name + ": " + part + " }"
}

// getDeclaredTypeOfValue returns the type of an expression. The checker replaces the type `T` of a variable by its constraint where
// a property is read.
func (c *Checker) getDeclaredTypeOfValue(node *ast.Node) *Type {
	node = ast.SkipParentheses(node)
	if ast.IsIdentifier(node) {
		return c.getTypeOfSymbol(c.getResolvedSymbol(node))
	}
	return c.getTypeOfExpression(node)
}

package checker

import (
	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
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

// promisesMissingKey reports whether an access of a mapped type that removes the `?` excludes an `undefined` that its template
// can have. So a value of the template's type can't convert to it.
func (c *Checker) promisesMissingKey(mappedType *Type, index *Type) bool {
	return c.static && getMappedTypeOptionality(mappedType) < 0 && c.mayMissKey(mappedType, index)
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

package checker

import (
	"slices"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
	"github.com/microsoft/TypeScript/tsc/internal/diagnostics"
)

// In ts-static, a type with an index signature is a dictionary, and any other type of an object that isn't nominal, an array or
// a function is a record. A dictionary can have known keys, which are always present: `{ a: string; [key: string]: string }`.
// A record converts to a dictionary, but a dictionary converts to a record only if it certainly has all of its properties. This
// is a difference between types only: `match` can still find a record type in the contents of a dictionary.
//
// An object literal with a computed key or the spread of a dictionary is a dictionary too. Its entries have the types of all
// parts, and it keeps the keys that it certainly has. A type argument that is inferred for a constraint with a dictionary keeps
// the keys of the argument, and staticknownkeys.go finds those that a comparison makes known.

// isDictionary reports whether a type is a dictionary, with or without known keys.
func (c *Checker) isDictionary(t *Type) bool {
	return c.isRecordOrDictionary(t) && len(c.getIndexInfosOfType(t)) != 0
}

func (c *Checker) isRecord(t *Type) bool {
	return c.isRecordOrDictionary(t) && len(c.getIndexInfosOfType(t)) == 0
}

// isRecordOrDictionary returns false for a type that depends on a type parameter, because the type argument decides.
func (c *Checker) isRecordOrDictionary(t *Type) bool {
	switch {
	case t.flags&TypeFlagsIntersection != 0:
		return core.Every(t.Types(), c.isRecordOrDictionary)
	case t.flags&TypeFlagsObject == 0 || t == c.globalStringType || c.isGenericObjectType(t) || c.containsArray(t):
		return false
	}
	return (&conversionPlanner{c: c}).kindOf(t) == valueKindRecord
}

// getMissingKey returns a property of a record type that a dictionary doesn't certainly have, or nil.
func (c *Checker) getMissingKey(dictionary *Type, record *Type) *ast.Symbol {
	return core.Find(c.getPropertiesOfType(record), func(prop *ast.Symbol) bool { return c.getPropertyOfType(dictionary, prop.Name()) == nil })
}

// A knownKeyProblem is a property that isn't allowed as a known key of a dictionary.
type knownKeyProblem struct {
	dictionary *Type
	property   *ast.Symbol
	// The index signature that doesn't accept the property. It is nil if the property is optional.
	info *IndexInfo
}

func (c *Checker) getKnownKeyProblem(t *Type) *knownKeyProblem {
	if !c.isDictionary(t) {
		return nil
	}
	for _, prop := range c.getPropertiesOfType(t) {
		if prop.Flags()&ast.SymbolFlagsOptional != 0 {
			return &knownKeyProblem{dictionary: t, property: prop}
		}
		if info := c.getApplicableIndexInfoForName(t, prop.Name()); info != nil && !c.isTypeAssignableTo(c.getTypeOfSymbol(prop), info.valueType) {
			return &knownKeyProblem{dictionary: t, property: prop, info: info}
		}
	}
	return nil
}

func (r *staticRules) reportKnownKey(node *ast.Node, problem *knownKeyProblem) {
	c := r.c
	name := c.symbolToString(problem.property)
	if problem.info == nil {
		c.error(node, diagnostics.X_0_is_optional_in_the_dictionary_type_1_but_a_key_that_a_dictionary_declares_is_always_present_Leave_it_out_because_the_index_signature_covers_keys_that_can_be_missing, name, c.TypeToString(problem.dictionary))
		return
	}
	c.error(node, diagnostics.Property_0_of_type_1_is_not_assignable_to_2_index_type_3, name, c.TypeToString(c.getTypeOfSymbol(problem.property)), c.TypeToString(problem.info.keyType), c.TypeToString(problem.info.valueType))
}

// checkKnownKeys reports a written type that is a dictionary with an optional property, or with one that doesn't convert to the
// type of the entries. In a type literal, TypeScript reports the latter.
func (r *staticRules) checkKnownKeys(node *ast.Node) bool {
	if ast.IsTypeLiteralNode(node) && r.hasErrorIn(node) {
		return false
	}
	for _, member := range r.c.getTypeFromTypeNode(node).Distributed() {
		if problem := r.c.getKnownKeyProblem(member); problem != nil {
			r.reportKnownKey(node, problem)
			return true
		}
	}
	return false
}

// findKnownKeyProblem looks for such a dictionary in all parts of a type.
func (r *staticRules) findKnownKeyProblem(t *Type) *knownKeyProblem {
	var problem *knownKeyProblem
	(&conversionPlanner{c: r.c}).searchNestedParts(t, true /*functions*/, false /*limit*/, maxNestedInstantiations, func(t *Type) bool {
		problem = r.c.getKnownKeyProblem(t)
		return problem != nil
	})
	return problem
}

// checkFilledKnownKeys is checkKnownKeys for a type that has the problem only because of its type arguments.
func (r *staticRules) checkFilledKnownKeys(node *ast.Node, declared []*Type, arguments []*Type, filled []*Type) bool {
	for _, t := range filled {
		problem := r.findKnownKeyProblem(t)
		if problem == nil {
			continue
		}
		if core.Some(slices.Concat(declared, arguments), func(t *Type) bool { return r.findKnownKeyProblem(t) != nil }) {
			// It is reported where it is written.
			return false
		}
		r.reportKnownKey(node, problem)
		return true
	}
	return false
}

// checkKnownKeysOfReference checks the types in a generic type with its type arguments.
func (r *staticRules) checkKnownKeysOfReference(node *ast.Node, t *Type) bool {
	if ast.IsIntersectionTypeNode(node) || len(node.TypeArguments()) == 0 {
		return false
	}
	arguments := core.Map(node.TypeArguments(), r.c.getTypeFromTypeNode)
	var declared []*Type
	if symbol := r.c.getSymbolFromTypeReference(node); symbol != nil && symbol != r.c.unknownSymbol && ast.IsTypeReferenceNode(node) {
		declared = append(declared, r.c.getDeclaredTypeOfSymbol(symbol))
	}
	return r.checkFilledKnownKeys(node, declared, arguments, []*Type{t})
}

// checkKnownKeysOfCall checks the types in the signature of a generic function with its type arguments.
func (r *staticRules) checkKnownKeysOfCall(node *ast.Node, signature *Signature) bool {
	c := r.c
	generic := signature.target
	if generic == nil || signature.mapper == nil || len(generic.TypeParameters()) == 0 || r.hasErrorIn(node) {
		return false
	}
	getTypes := func(signature *Signature) []*Type {
		return append(core.Map(signature.parameters, c.getTypeOfSymbol), c.getReturnTypeOfSignature(signature))
	}
	arguments := core.Map(generic.TypeParameters(), func(t *Type) *Type { return c.instantiateType(t, signature.mapper) })
	return r.checkFilledKnownKeys(ast.GetInvokedExpression(node), getTypes(generic), arguments, getTypes(signature))
}

// A knownKeys collects the keys that an object literal certainly has, in their order.
type knownKeys struct {
	c       *Checker
	members ast.SymbolTable
	entries *Type
}

// set adds a key with the types that its value can have. The property gives its name and declaration. If there are several
// types, the value can come from an entry with a key that isn't known, so its functions must have the same labels in both types.
func (k *knownKeys) set(prop *ast.Symbol, types ...*Type) {
	c := k.c
	t := c.getUnionTypeEx(types, c.getForgetfulUnionReduction(), nil, nil)
	if len(types) > 1 {
		if core.CountWhere(t.Distributed(), (&conversionPlanner{c: c}).holdsFunction) > 1 {
			t = k.entries
		} else {
			t = c.keepDeclaredOrder(t, k.entries)
		}
	}
	if prop.Flags()&ast.SymbolFlagsOptional != 0 || t != c.getTypeOfSymbol(prop) {
		prop = c.newPropertyLike(prop, t)
	}
	k.members.Set(prop.Name(), prop)
}

// newPropertyLike returns a required property with the name and declaration of another one.
func (c *Checker) newPropertyLike(prop *ast.Symbol, t *Type) *ast.Symbol {
	result := c.newSymbolEx(ast.SymbolFlagsProperty, prop.Name(), prop.CheckFlags()&(ast.CheckFlagsLate|ast.CheckFlagsReadonly))
	links := c.valueSymbolLinks.Get(result)
	links.resolvedType = t
	links.setNameType(c, c.valueSymbolLinks.Get(prop).getNameType())
	result.SetDeclarations(prop.Declarations())
	result.SetParent(prop.Parent())
	result.SetValueDeclaration(prop.ValueDeclaration())
	return result
}

// getSpreadOfDictionary is getSpreadType if at least one side is a dictionary.
func (c *Checker) getSpreadOfDictionary(left *Type, right *Type, symbol *ast.Symbol, objectFlags ObjectFlags, readonly bool) *Type {
	infos := slices.Concat(c.getIndexInfosOfType(left), c.getIndexInfosOfType(right))
	leftProperties := core.Filter(c.getPropertiesOfType(left), c.isSpreadableProperty)
	rightProperties := core.Filter(c.getPropertiesOfType(right), c.isSpreadableProperty)
	properties := slices.Concat(leftProperties, rightProperties)
	// The keys keep their type if all parts agree on it.
	keyType := infos[0].keyType
	if core.Some(infos, func(info *IndexInfo) bool { return info.keyType != keyType }) ||
		core.Some(properties, func(prop *ast.Symbol) bool {
			return !c.isApplicableIndexType(c.getLiteralTypeFromProperty(prop, TypeFlagsStringOrNumberLiteralOrUnique, true /*includeNonPublic*/), keyType)
		}) {
		keyType = c.stringType
	}
	types := core.Map(infos, func(info *IndexInfo) *Type { return info.valueType })
	types = append(types, core.Map(properties, c.getNonMissingTypeOfSymbol)...)
	info := c.newIndexInfo(keyType, c.getUnionTypeEx(types, c.getForgetfulUnionReduction(), nil, nil), readonly, nil /*declaration*/, nil /*components*/)

	isOptional := func(prop *ast.Symbol) bool { return prop.Flags()&ast.SymbolFlagsOptional != 0 }
	known := &knownKeys{c: c, members: ast.NewSymbolTable(), entries: info.valueType}
	for _, prop := range leftProperties {
		if isOptional(prop) {
			continue
		}
		t := c.getTypeOfSymbol(prop)
		if rightProp := c.getPropertyOfType(right, prop.Name()); rightProp != nil {
			known.set(prop, t, c.getNonMissingTypeOfSymbol(rightProp))
		} else if rightInfo := c.getApplicableIndexInfoForName(right, prop.Name()); rightInfo != nil {
			known.set(prop, t, rightInfo.valueType)
		} else {
			known.set(prop, t)
		}
	}
	for _, prop := range rightProperties {
		if !isOptional(prop) {
			known.set(prop, c.getTypeOfSymbol(prop))
		}
	}
	spread := c.newAnonymousType(symbol, known.members, nil, nil, []*IndexInfo{info})
	spread.objectFlags |= ObjectFlagsObjectLiteral | ObjectFlagsContainsObjectOrArrayLiteral | ObjectFlagsContainsSpread | objectFlags
	return spread
}

// getTypeOfComputedLiteral returns the type of an object literal with a computed key and these properties, of which those in the
// table have a known name.
func (c *Checker) getTypeOfComputedLiteral(symbol *ast.Symbol, properties []*ast.Symbol, table ast.SymbolTable, hasOnlyNumberKeys bool, readonly bool) *Type {
	keyType := c.stringType
	if hasOnlyNumberKeys && core.Every(properties, c.isSymbolWithNumericName) {
		keyType = c.numberType
	}
	info := c.getObjectLiteralIndexInfo(readonly, properties, keyType)
	info.components = nil
	known := &knownKeys{c: c, members: ast.NewSymbolTable(), entries: info.valueType}
	for i, prop := range properties {
		if table.Get(prop.Name()) != prop {
			continue
		}
		types := []*Type{c.getTypeOfSymbol(prop)}
		for _, later := range properties[i+1:] {
			if table.Get(later.Name()) != later && c.mayComputeName(later.Declarations()[0].Name(), prop.Name()) {
				types = append(types, c.getTypeOfSymbol(later))
			}
		}
		known.set(prop, types...)
	}
	return c.newAnonymousType(symbol, known.members, nil, nil, []*IndexInfo{info})
}

// mayComputeName reports whether a computed key can be this name.
func (c *Checker) mayComputeName(name *ast.Node, text string) bool {
	keyType := c.getBaseConstraintOrType(c.getTypeOfExpression(name.Expression()))
	return someType(keyType, func(t *Type) bool { return c.isApplicableIndexType(c.getStringLiteralType(text), t) })
}

// turnsRecordsIntoDictionaries reports whether a type has a record where another one has a dictionary, also inside of it. Generic
// code uses a value as it is, and may read or add any key of a dictionary. So such a type is no type argument for this constraint.
func (c *Checker) turnsRecordsIntoDictionaries(source *Type, target *Type) bool {
	p := &conversionPlanner{c: c}
	plan := p.build(source, target, false /*open*/)
	p.finish()
	seen := make(map[*conversionPlan]bool)
	var search func(plan *conversionPlan) bool
	search = func(plan *conversionPlan) bool {
		if plan == nil || seen[plan] {
			return false
		}
		seen[plan] = true
		if c.isDictionary(plan.target) && c.isRecord(p.constraintOf(plan.source)) {
			return true
		}
		found := false
		plan.forEachPart(func(part *conversionPlan) { found = found || search(part) })
		return found
	}
	return search(plan)
}

// A derivedType remembers how a type without a declaration was made, so that it can be made again when type arguments are filled
// in. TypeScript finds the type parameters of other types through their declarations.
type derivedType struct {
	base *Type
	// The base with a property of this name and type.
	name     string
	value    *Type
	optional bool
	// If this isn't nil, the base is an inferred type argument for this constraint, see keepKeysAsDictionary.
	constraint *Type
}

// derive returns the type that was made in this way before, or calls create for a new one, which can already be used there.
func (c *Checker) derive(key derivedType, create func(members ast.SymbolTable) []*IndexInfo) *Type {
	if t := c.derivedTypes[key]; t != nil {
		return t
	}
	if c.derivedTypes == nil {
		c.derivedTypes = make(map[derivedType]*Type)
		c.derivations = make(map[*Type]derivedType)
	}
	members := ast.NewSymbolTable()
	t := c.newAnonymousType(nil /*symbol*/, members, nil, nil, nil)
	c.derivedTypes[key] = t
	c.derivations[t] = key
	infos := create(members)
	c.setStructuredTypeMembers(t, members, nil, nil, infos)
	return t
}

// instantiateDerivedType fills in the type arguments of a derived type.
func (c *Checker) instantiateDerivedType(t *Type, key derivedType, mapper *TypeMapper) *Type {
	base := c.instantiateType(key.base, mapper)
	if key.constraint != nil {
		constraint := c.instantiateType(key.constraint, mapper)
		if base == key.base && constraint == key.constraint {
			return t
		}
		return c.keepKeysAsDictionary(base, constraint)
	}
	value := c.instantiateType(key.value, mapper)
	if base == key.base && value == key.value {
		return t
	}
	return c.withProperty(base, key.name, value, key.optional)
}

// withRequiredProperty returns a record or dictionary type in which a property is present and has the given type.
func (c *Checker) withRequiredProperty(t *Type, name string, value *Type) *Type {
	return c.withProperty(t, name, value, false /*optional*/)
}

func (c *Checker) withProperty(t *Type, name string, value *Type, optional bool) *Type {
	if !c.isRecordOrDictionary(t) {
		return t
	}
	return c.derive(derivedType{base: t, name: name, value: value, optional: optional}, func(members ast.SymbolTable) []*IndexInfo {
		for _, prop := range c.getPropertiesOfType(t) {
			if prop.Name() == name {
				prop = c.newPropertyLike(prop, value)
				if optional {
					prop.SetFlags(prop.Flags() | ast.SymbolFlagsOptional)
					c.valueSymbolLinks.Get(prop).resolvedType = c.getOptionalType(value, true /*isProperty*/)
				}
			}
			members.Set(prop.Name(), prop)
		}
		if members.Get(name) == nil {
			members.Set(name, c.newProperty(name, value))
		}
		return c.getIndexInfosOfType(t)
	})
}

// keepKeysAsDictionary turns the records in an inferred type argument into dictionaries where the constraint has one, at any
// depth. Their properties become known keys, so the type doesn't forget anything.
func (c *Checker) keepKeysAsDictionary(source *Type, constraint *Type) *Type {
	p := &conversionPlanner{c: c}
	depth := 0
	var visit func(source *Type, target *Type) *Type
	visit = func(source *Type, target *Type) *Type {
		if depth >= maxConversionDepth || isPrimitiveConversionType(source) || p.isGeneric(source) || !c.isTypeAssignableTo(source, target) || !c.turnsRecordsIntoDictionaries(source, target) {
			return source
		}
		depth++
		defer func() { depth-- }()
		if source.flags&TypeFlagsUnion != 0 {
			return c.mapType(source, func(t *Type) *Type { return visit(t, target) })
		}
		if target, _ = p.firstMatch(source, target.Distributed()); target == nil {
			return source
		}
		switch {
		case isTupleType(source):
			types := make([]*Type, 0, len(c.getTypeArguments(source)))
			for i, t := range c.getTypeArguments(source) {
				if element := p.getElementTypeAt(target, i); element != nil {
					t = visit(t, element)
				}
				types = append(types, t)
			}
			return c.createTupleTypeEx(types, source.TargetTupleType().elementInfos, false /*readonly*/)
		case c.isArrayType(source):
			return c.createArrayType(visit(c.getElementTypeOfArrayType(source), c.getIndexTypeOfType(target, c.numberType)))
		case !c.isRecordOrDictionary(source):
			return source
		}
		return c.derive(derivedType{base: source, constraint: target}, func(members ast.SymbolTable) []*IndexInfo {
			infos := c.getIndexInfosOfType(target)
			if sourceInfos := c.getIndexInfosOfType(source); len(sourceInfos) != 0 {
				infos = core.Map(sourceInfos, func(info *IndexInfo) *IndexInfo {
					targetInfo := c.getApplicableIndexInfo(target, info.keyType)
					if targetInfo == nil {
						return info
					}
					return c.newIndexInfo(info.keyType, visit(info.valueType, targetInfo.valueType), false /*isReadonly*/, nil, nil)
				})
			}
			for _, prop := range c.getPropertiesOfType(source) {
				optional := prop.Flags()&ast.SymbolFlagsOptional != 0
				if optional && len(infos) != 0 {
					// The entries cover it.
					continue
				}
				if part := p.getPart(target, propertyKey(prop.Name())); part != nil {
					t := c.getNonMissingTypeOfSymbol(prop)
					if kept := visit(t, part); kept != t {
						prop = c.newPropertyLike(prop, kept)
						if optional {
							prop.SetFlags(prop.Flags() | ast.SymbolFlagsOptional)
							c.valueSymbolLinks.Get(prop).resolvedType = c.getOptionalType(kept, true /*isProperty*/)
						}
					}
				}
				members.Set(prop.Name(), prop)
			}
			return infos
		})
	}
	return visit(source, constraint)
}

// isGenericDerivedType reports whether a derived type depends on a type parameter.
func (c *Checker) isGenericDerivedType(t *Type) bool {
	key, ok := c.derivations[t]
	return ok && (c.couldContainTypeVariables(key.base) || key.value != nil && c.couldContainTypeVariables(key.value) || key.constraint != nil && c.couldContainTypeVariables(key.constraint))
}

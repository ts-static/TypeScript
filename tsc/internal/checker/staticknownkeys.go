package checker

import (
	"slices"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
)

// In ts-static, a comparison such as `d.a !== undefined` proves that the dictionary `d` has the key `a`, so `a` becomes a known
// key in the type of `d` itself. The same holds for every record or dictionary around it: `v.d.a !== undefined` also narrows
// `v.d` and `v`. Values never change, so the proof stays true for copies. The type of a class instance stays the same, because
// it is nominal, and so does that of an array or tuple.
//
// Where branches meet, a dictionary gets back the type that it had before the comparison.

// narrowTypeByKnownKey narrows the type of a reference by a comparison of a property that was read from it.
func (c *Checker) narrowTypeByKnownKey(f *FlowState, t *Type, expr *ast.BinaryExpression, assumeTrue bool) *Type {
	operator := expr.OperatorToken.Kind
	if operator != ast.KindEqualsEqualsEqualsToken && operator != ast.KindExclamationEqualsEqualsToken || t.flags&TypeFlagsNever != 0 {
		return t
	}
	for _, sides := range [][2]*ast.Node{{expr.Left, expr.Right}, {expr.Right, expr.Left}} {
		path := c.getComparedPath(f.reference, sides[0])
		if path == nil {
			continue
		}
		value := sides[1]
		isEqual := assumeTrue == (operator == ast.KindEqualsEqualsEqualsToken)
		return c.narrowTypeAtPath(t, path, func(t *Type) *Type {
			narrowed := c.narrowTypeByEquality(t, operator, value, assumeTrue)
			if isEqual && !c.maybeTypeOfKind(c.getTypeOfExpression(value), TypeFlagsVoidLike|TypeFlagsAnyOrUnknown|TypeFlagsInstantiable) {
				// This also holds if the value is compared as another type of number.
				return c.withoutUndefined(narrowed)
			}
			return narrowed
		})
	}
	return t
}

// getComparedPath returns the names of the properties that lead from a reference to an expression, or nil if it isn't read from
// the reference. The expression can use constants without a declared type, as in `const { a } = d`.
func (c *Checker) getComparedPath(reference *ast.Node, expr *ast.Node) []string {
	var names []string
	for {
		expr = c.getReferenceCandidate(expr)
		switch {
		case ast.IsAccessExpression(expr):
			name, ok := c.getAccessedPropertyName(expr)
			if !ok {
				return nil
			}
			names = append(names, name)
			expr = expr.Expression()
		case ast.IsIdentifier(expr):
			symbol := c.getResolvedSymbol(expr)
			if !c.isConstantVariable(symbol) || symbol.ValueDeclaration() == nil {
				return nil
			}
			declaration := symbol.ValueDeclaration()
			for ast.IsBindingElement(declaration) {
				name, ok := c.getDestructuringPropertyName(declaration)
				if !ok || declaration.Initializer() != nil || hasDotDotDotToken(declaration) {
					return nil
				}
				names = append(names, name)
				declaration = declaration.Parent.Parent
			}
			if expr = getCandidateVariableDeclarationInitializer(declaration); expr == nil {
				return nil
			}
		default:
			return nil
		}
		if len(names) != 0 && c.isMatchingReference(reference, expr) {
			slices.Reverse(names)
			return names
		}
	}
}

// narrowTypeAtPath narrows the type of a property in a dictionary, and those of all records and dictionaries on the way.
func (c *Checker) narrowTypeAtPath(t *Type, path []string, narrow func(t *Type) *Type) *Type {
	maybeUndefined := func(t *Type) bool { return c.maybeTypeOfKind(t, TypeFlagsVoidLike) }
	return c.mapType(t, func(t *Type) *Type {
		if t.flags&TypeFlagsUnion != 0 {
			return c.narrowTypeAtPath(t, path, narrow)
		}
		if t.flags&TypeFlagsNullable != 0 && narrow(c.undefinedType).flags&TypeFlagsNever != 0 {
			// Reading a property of it with `?.` gives `undefined`.
			return c.neverType
		}
		if !c.isRecordOrDictionary(t) || len(path) == 1 && !c.isDictionary(t) {
			return t
		}
		name := path[0]
		var declared *Type
		prop := c.getPropertyOfType(t, name)
		isRequired := prop != nil && prop.Flags()&ast.SymbolFlagsOptional == 0
		if prop != nil {
			declared = c.getTypeOfSymbol(prop)
		} else if info := c.getApplicableIndexInfoForName(t, name); info != nil {
			declared = c.getOptionalType(info.valueType, true /*isProperty*/)
		} else {
			return t
		}
		var narrowed *Type
		if len(path) == 1 {
			narrowed = narrow(declared)
		} else {
			narrowed = c.narrowTypeAtPath(declared, path[1:], narrow)
		}
		if narrowed.flags&TypeFlagsNever != 0 || isRequired && narrowed == declared || !isRequired && maybeUndefined(narrowed) {
			return t
		}
		return c.withRequiredProperty(t, name, narrowed)
	})
}

// getTypesBefore returns a type and those that it had before each comparison.
func (c *Checker) getTypesBefore(t *Type) []*Type {
	types := []*Type{t}
	for {
		derivation, ok := c.derivations[t]
		if !ok || derivation.constraint != nil {
			return types
		}
		t = derivation.base
		types = append(types, t)
	}
}

// joinBranches returns the type for the types that a dictionary, or a record around one, has in two branches, or nil if they
// don't come from the same type. If both branches know the same key, it stays known.
func (c *Checker) joinBranches(a *Type, b *Type) *Type {
	first, second := c.derivations[a], c.derivations[b]
	if first.value != nil && second.value != nil && first.base == second.base && first.name == second.name {
		return c.withRequiredProperty(first.base, first.name, c.forgetKnownKeys(c.getUnionType([]*Type{first.value, second.value})))
	}
	others := c.getTypesBefore(b)
	return core.Find(c.getTypesBefore(a), func(t *Type) bool { return slices.Contains(others, t) })
}

// forgetKnownKeys joins the members of a union that were the same type before some comparisons.
func (c *Checker) forgetKnownKeys(t *Type) *Type {
	if t.flags&TypeFlagsUnion == 0 || len(c.derivations) == 0 {
		return t
	}
	members := slices.Clone(t.Types())
	changed := false
	for i := 0; i < len(members); i++ {
		for j := i + 1; j < len(members); j++ {
			if joined := c.joinBranches(members[i], members[j]); joined != nil {
				members[i] = joined
				members = slices.Delete(members, j, j+1)
				changed = true
				j = i
			}
		}
	}
	if !changed {
		return t
	}
	return c.getUnionTypeEx(members, c.getForgetfulUnionReduction(), nil, nil)
}

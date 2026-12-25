package checker

import (
	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
)

// In ts-static, a rest element next to a computed key, as in `const { [item]: _, ...rest } = prices`, is only allowed for a
// dictionary, unless the type of the key is a single literal. The type of `rest` forgets every named key that the computed key could
// match, because one of them can be missing. They are still covered by the type of the entries, to which their values are converted:
// for `prices: { shipping: 5; [item: string]: double }`, `rest` is a `{ [item: string]: double }`, and `5` becomes `5.0`.
//
// For a record, no type of entries would cover a key that is forgotten, and the named keys of a type parameter aren't known.

// getOpenKeys returns the types of the computed keys next to a rest element that can have several names.
func (c *Checker) getOpenKeys(names []*ast.Node) []*Type {
	var types []*Type
	for _, name := range names {
		if !ast.IsComputedPropertyName(name) {
			continue
		}
		if t := c.getTypeOfExpression(name.Expression()); !c.isErrorType(t) && !isTypeUsableAsPropertyName(t) {
			types = append(types, t)
		}
	}
	return types
}

// getNamesOfPattern returns the names that the elements next to a rest element read.
func getNamesOfPattern(pattern *ast.Node) []*ast.Node {
	return core.MapNonNil(pattern.Elements(), func(element *ast.Node) *ast.Node {
		if hasDotDotDotToken(element) {
			return nil
		}
		return element.PropertyNameOrName()
	})
}

// getForgottenType returns the type of the entries if the rest of a dictionary forgets one of its named keys, or nil if it keeps
// the key.
func (c *Checker) getForgottenType(dictionary *Type, name string, openKeys []*Type) *Type {
	if !core.Some(openKeys, func(t *Type) bool {
		return c.isTypeAssignableTo(c.getStringLiteralType(name), c.getBaseConstraintOrType(t))
	}) {
		return nil
	}
	if info := c.getApplicableIndexInfoForName(dictionary, name); info != nil {
		return info.valueType
	}
	return nil
}

// getRestOfDictionary returns the type of a rest element next to computed keys that can have several names. It returns nil if
// there is no such key, and for a type that isn't a dictionary, for which checkKeysNextToRest reports an error.
func (c *Checker) getRestOfDictionary(source *Type, names []*ast.Node, symbol *ast.Symbol) *Type {
	if !c.static {
		return nil
	}
	openKeys := c.getOpenKeys(names)
	if len(openKeys) == 0 || !c.isDictionary(source) {
		return nil
	}
	omitted := make(map[string]bool)
	for _, name := range names {
		if t := c.getLiteralTypeFromPropertyName(name); isTypeUsableAsPropertyName(t) {
			omitted[getPropertyNameFromType(t)] = true
		}
	}
	properties := c.getPropertiesOfType(source)
	kept := core.Filter(properties, func(prop *ast.Symbol) bool {
		return !omitted[prop.Name()] && c.getForgottenType(source, prop.Name(), openKeys) == nil
	})
	if len(kept) == len(properties) {
		return source
	}
	members := ast.NewSymbolTable()
	for _, prop := range kept {
		members.Set(prop.Name(), c.getSpreadSymbol(prop, false /*readonly*/))
	}
	result := c.newAnonymousType(symbol, members, nil /*callSignatures*/, nil /*constructSignatures*/, c.getIndexInfosOfType(source))
	result.objectFlags |= ObjectFlagsObjectRestType
	return result
}

// getForgottenReader returns the reader for the value of a named key that a rest element forgets, or nil if its type doesn't
// change.
func (w *conversionWalker) getForgottenReader(rest *ast.Node, member *Type, key partKey, partType *Type) *valueReader {
	c := w.c
	if key.isRest || key.isElement || !c.isDictionary(member) {
		return nil
	}
	entryType := c.getForgottenType(member, key.name, c.getOpenKeys(getNamesOfPattern(rest.Parent)))
	if entryType == nil || everyType(partType, func(t *Type) bool {
		return someType(entryType, func(other *Type) bool { return t == other || c.isTypeIdenticalTo(t, other) })
	}) {
		return nil
	}
	reader := w.getMovedReader(w.typeOfVariable(rest), key, entryType)
	// This is also the type that the computed key reads.
	target := c.getUnionType([]*Type{entryType, c.undefinedType})
	if c.getConversionPlan(partType, target, false /*open*/) == nil {
		return reader
	}
	reader.target = target
	reader.union = core.OrElse(reader.union, reader.target)
	return reader
}

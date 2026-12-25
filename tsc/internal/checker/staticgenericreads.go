package checker

import (
	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
	"github.com/microsoft/TypeScript/tsc/internal/diagnostics"
	"github.com/microsoft/TypeScript/tsc/internal/printer"
)

// A read with a generic key, as in `<T, K extends keyof T>(values: T, key: K) => values[key]`, gives the same value as the same
// read written for the actual types. If `K` is `string`, the key can find a known key of a dictionary, whose value then has to be
// converted to the type of the entries: with `{ a: 1; [key: string]: double }`, `1` becomes `1.0`. If `K` is `"a"`, it stays `1`.
// If `K` is a union, functions can need labels.
//
// Such a read is carried out in two steps of its function (see versions.go), and both can depend on the version. The first
// converts the object, so that all functions that the key can find have the same labels. The second converts the value. After that,
// the value has exactly the type `T[K]`, so the code around the read doesn't have to know about this.

// hasGenericKey reports whether an expression is a read with a key whose type depends on a type parameter. The elements of an
// array, and properties such as `length` that only have a name, are read in the usual way.
func (w *conversionWalker) hasGenericKey(node *ast.Node) bool {
	c := w.c
	if !ast.IsElementAccessExpression(node) || ast.IsAssignmentTarget(node) {
		return false
	}
	keyType := c.getTypeOfExpression(node.AsElementAccessExpression().ArgumentExpression)
	objectType := c.GetNonNullableType(c.getTypeOfExpression(node.Expression()))
	return c.isGenericIndexType(keyType) && !c.isErrorType(objectType) && !c.maybeTypeOfKindConsideringBaseConstraint(keyType, TypeFlagsBigIntLike) &&
		!c.namesProperty(objectType, keyType)
}

// A keyedRead says how to carry out a read with a generic key.
type keyedRead struct {
	object versionResult // Applies to the object
	value  versionResult // Applies to the value that was read
}

// visitGenericRead records the steps of a read with a generic key.
func (w *conversionWalker) visitGenericRead(node *ast.Node) {
	c := w.c
	object := node.Expression()
	declared := c.getTypeOfExpression(object)
	keyType := c.getTypeOfExpression(node.AsElementAccessExpression().ArgumentExpression)
	if !w.mayDependOnKey(declared, keyType, func() bool {
		if w.isOpen(object) {
			return true
		}
		// If nothing has to be converted for the widest key, the same is true for all others.
		read := w.getKeyedRead(node, c.getBaseConstraintOrType(keyType))
		return read != keyedRead{} || w.dependsOnLabels(declared)
	}) {
		return
	}
	types := []*Type{declared, keyType}
	if w.isOpen(object) && !w.isGeneric(declared) {
		// The type of the object comes from a constraint.
		types = append(types, w.getParametersInScope()...)
	}
	run := func(env *versionEnv) keyedRead {
		return (&conversionWalker{c: c, env: env}).getKeyedRead(node, env.fill(c, keyType))
	}
	w.conversions[object] = append(w.conversions[object], w.addConversionStep(object, types, func(env *versionEnv) versionResult { return run(env).object }).placeholder)
	// These are always steps, because the key is generic, so addResult has nothing to decide. Other conversions of the node expect the
	// type `T[K]`, so this one comes first.
	step := w.addConversionStep(node, types, func(env *versionEnv) versionResult { return run(env).value })
	w.conversions[node] = append([]*printer.Conversion{step.placeholder}, w.conversions[node]...)
}

// mayDependOnKey reports whether a read with a generic key can need a conversion for some type arguments. It calls `convertsKnown`
// if the type of the object isn't a type parameter itself.
func (w *conversionWalker) mayDependOnKey(declared *Type, keyType *Type, convertsKnown func() bool) bool {
	c := w.c
	p := &conversionPlanner{c: c}
	objectType := c.GetNonNullableType(declared)
	keys := c.getBaseConstraintOrType(keyType)
	if everyType(keys, isTypeUsableAsPropertyName) {
		if keys.flags&TypeFlagsUnion == 0 {
			// The type of the value is that of this property.
			return false
		}
		// Properties with several names only differ in the labels of functions.
		if t := c.getIndexedAccessTypeOrUndefined(p.constraintOf(objectType), keys, AccessFlagsNone, nil /*accessNode*/, nil /*alias*/); t != nil && everyType(t, isPrimitiveConversionType) {
			return false
		}
	}
	if w.isGeneric(objectType) {
		// All entries of `{ [P in keyof T]: bigint }` have the same type.
		return !c.isGenericMappedType(objectType) || c.mentionsAny(c.getTemplateTypeFromMappedType(objectType), []*Type{c.getTypeParameterFromMappedType(objectType)})
	}
	return convertsKnown()
}

// checkGenericKeyOfPattern reports an element of a pattern such as `const { [key]: value } = values` if `values[key]` would need
// a conversion that depends on the type arguments. If the type of `values` isn't a type parameter, getComputedReader does this.
func (w *conversionWalker) checkGenericKeyOfPattern(element *ast.Node) {
	c := w.c
	name := element.PropertyName()
	if name == nil || !ast.IsComputedPropertyName(name) || !ast.IsObjectBindingPattern(element.Parent) {
		return
	}
	declaration := element.Parent.Parent
	t, keyType := c.getTypeForBindingElementParent(declaration, CheckModeNormal), c.getTypeOfExpression(name.Expression())
	if t == nil || c.isErrorType(t) || !c.isGenericIndexType(keyType) || c.namesProperty(t, keyType) || !w.mayDependOnKey(t, keyType, func() bool { return false }) {
		return
	}
	if rules := (&staticRules{c: c, file: ast.GetSourceFileOfNode(element)}); !rules.hasErrorIn(ast.GetRootDeclaration(element)) {
		c.error(element, diagnostics.Destructuring_a_computed_key_of_a_value_of_type_0_is_not_supported_yet_in_this_pattern_Read_it_with_instead, c.TypeToString(c.GetNonNullableType(t)))
	}
}

// getKeyedRead returns the conversions for a read with a key of a given type.
func (w *conversionWalker) getKeyedRead(node *ast.Node, keyType *Type) keyedRead {
	c := w.c
	object := node.Expression()
	declared := c.getTypeOfExpression(object)
	filled := w.typeOf(object)
	fail := func(message *diagnostics.Message, isOpen bool) keyedRead {
		result := versionResult{problem: &versionProblem{message: message, args: []any{c.TypeToString(filled), c.TypeToString(w.typeOf(node))}, isOpen: isOpen}}
		return keyedRead{object: result, value: result}
	}
	if everyType(keyType, isTypeUsableAsPropertyName) && keyType.flags&TypeFlagsUnion == 0 {
		return keyedRead{}
	}
	// The type that the object really has, and the union whose labels its functions have
	actual, union := filled, w.getLabelUnion(object)
	if w.isOpen(object) && !w.isGeneric(declared) {
		finder := &actualTypeFinder{p: &conversionPlanner{c: c}, env: w.env}
		actual = finder.getType(object)
		if finder.failed && !finder.isOpen {
			return fail(diagnostics.Converting_type_0_to_type_1_is_not_supported_yet, false)
		}
		if finder.isOpen {
			return fail(diagnostics.Converting_type_0_to_type_1_depends_on_a_type_parameter_which_is_not_supported_yet, true)
		}
		union = actual
	}
	objectType := c.GetNonNullableType(actual)
	if w.isGeneric(objectType) || c.isGenericIndexType(keyType) {
		return fail(diagnostics.Converting_type_0_to_type_1_depends_on_a_type_parameter_which_is_not_supported_yet, true)
	}

	p := &conversionPlanner{c: c}
	valueUnion, reader := w.getPartsOfAccess(objectType, union, getNamesOfKeys(keyType), nil /*methods*/, func(member *Type) []partKey { return p.getKeysOfType(member, keyType) })
	var read keyedRead
	if reader != nil {
		read.object = p.getResult(c.getReadPlan(actual, union, reader), actual, actual)
	}
	// If the types mention type parameters, the member of a union is chosen before they are filled in, as for every conversion.
	if !w.isGeneric(declared) && actual == filled {
		p.env = w.env
		objectType = c.GetNonNullableType(declared)
	}
	getValueType := func(t *Type) *Type {
		result := c.getIndexedAccessTypeOrUndefined(c.GetNonNullableType(t), keyType, AccessFlagsNone, nil /*accessNode*/, nil /*alias*/)
		if result != nil && ast.IsOptionalChain(node) {
			result = c.getUnionType([]*Type{result, c.undefinedType})
		}
		return result
	}
	target := getValueType(core.IfElse(p.env != nil || actual == filled, objectType, filled))
	source := getValueType(objectType)
	if source == nil || target == nil || c.isErrorType(source) || c.isErrorType(target) {
		return fail(diagnostics.Converting_type_0_to_type_1_is_not_supported_yet, false)
	}
	if known := c.getKnownTypes(objectType, keyType); known != nil {
		source = c.getUnionType([]*Type{source, known})
	}
	if valueUnion == nil {
		valueUnion = w.env.fill(c, source)
	}
	if !c.isTypeAssignableTo(source, target) {
		return fail(diagnostics.Converting_type_0_to_type_1_is_not_supported_yet, false)
	}
	filledSource, filledTarget := p.fill(source), p.fill(target)
	read.value = p.getResult(p.getPlan(source, target, valueUnion, false /*open*/), filledSource, filledTarget)
	return read
}

// keyChoosesLabels reports whether functions that a generic key can find have different labels. Then the type arguments decide
// whether they need another one.
func (w *conversionWalker) keyChoosesLabels(objectType *Type, keyType *Type) bool {
	p := &conversionPlanner{c: w.c}
	keys := w.c.getBaseConstraintOrType(keyType)
	union, reader := w.getPartsOfAccess(objectType, objectType, nil /*names*/, nil /*methods*/, func(member *Type) []partKey { return p.getKeysOfType(member, keys) })
	return reader != nil && p.mayMentionLabels(union)
}

// getNamesOfKeys returns the names that a key of a type can be, or nil if they aren't known.
func getNamesOfKeys(keyType *Type) []string {
	if !everyType(keyType, isTypeUsableAsPropertyName) {
		return nil
	}
	return core.Map(keyType.Distributed(), getPropertyNameFromType)
}

// getTypeOfGenericRead returns the type that a read with a generic key has before any narrowing.
func (w *conversionWalker) getTypeOfGenericRead(node *ast.Node) *Type {
	c := w.c
	objectType := c.GetNonNullableType(c.getTypeOfExpression(node.Expression()))
	return c.getIndexedAccessTypeOrUndefined(objectType, c.getTypeOfExpression(node.AsElementAccessExpression().ArgumentExpression), AccessFlagsNone, nil, nil)
}

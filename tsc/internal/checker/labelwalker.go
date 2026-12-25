package checker

import (
	"slices"
	"strconv"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
	"github.com/microsoft/TypeScript/tsc/internal/diagnostics"
)

// The functions in a value have the labels of the union that it was converted to. This file finds that union for an
// expression, and the reads that enter another union, see labels.go. Such a read converts the value that is read from, so
// `c.f` becomes `convert(c).f`, where the labels of `f` depend on the member that `c` belongs to.

// getLabelUnion returns the union whose labels the functions in the value of an expression have. After narrowing, this is
// still the declared type.
func (w *conversionWalker) getLabelUnion(node *ast.Node) *Type {
	c := w.c
	switch node.Kind {
	case ast.KindParenthesizedExpression, ast.KindSatisfiesExpression, ast.KindNonNullExpression, ast.KindAsExpression:
		return w.getLabelUnion(node.Expression())
	case ast.KindIdentifier:
		if symbol := c.getResolvedSymbol(node); symbol != nil && symbol != c.unknownSymbol && symbol != c.undefinedSymbol {
			return w.env.fill(c, c.getRegularTypeOfObjectLiteral(c.getTypeOfSymbol(symbol)))
		}
	case ast.KindPropertyAccessExpression, ast.KindElementAccessExpression:
		union, _ := w.getAccess(node)
		return union
	}
	return w.typeOf(node)
}

// A readFinder returns the type of a value, the union whose labels its functions have, and how it is read. It is called once
// for the generic function, and again for each version, in which the walker knows the type arguments.
type readFinder func(w *conversionWalker) (t *Type, union *Type, reader *valueReader)

// read converts a value so that the parts that are read from it have the right labels.
func (w *conversionWalker) read(node *ast.Node, find readFinder) {
	c := w.c
	t, union, reader := find(w)
	if c.isErrorType(t) {
		// The checker has reported this.
		return
	}
	if w.isGeneric(t) {
		// The parts are open, and are converted where they are used.
		w.bindMethods(node, t, reader)
		return
	}
	getResult := func(t *Type, union *Type, reader *valueReader) versionResult {
		return (&conversionPlanner{c: c}).getResult(c.getReadPlan(t, union, reader), t, core.OrElse(reader.union, t))
	}
	result := getResult(t, union, reader)
	if types := []*Type{t, union, core.OrElse(reader.union, t)}; result.problem == nil && w.dependsOnLabels(types...) || result.problem != nil && result.problem.isOpen && w.dependsOnVersion(types...) {
		step := w.addConversionStep(node, types, func(env *versionEnv) versionResult {
			return getResult(find(&conversionWalker{c: c, env: env}))
		})
		step.hasDefault, step.fallback = result.problem == nil, result.conversion
		w.conversions[node] = append(w.conversions[node], step.placeholder)
		return
	}
	if result.problem != nil {
		c.error(node, result.problem.message, result.problem.args...)
	} else if result.conversion != nil {
		w.conversions[node] = append(w.conversions[node], result.conversion)
	}
}

// readExpression is read for an expression at a place where no type is expected.
func (w *conversionWalker) readExpression(node *ast.Node, getReader func(w *conversionWalker) *valueReader) {
	source, open := w.getSource(node)
	isConverted := open || source != w.typeOf(node)
	if isConverted {
		w.convert(node, w.typeOf(node))
	} else {
		w.skip(node)
	}
	w.read(node, func(w *conversionWalker) (*Type, *Type, *valueReader) {
		t := w.typeOf(node)
		if isConverted {
			return t, t, getReader(w)
		}
		return t, w.getLabelUnion(node), getReader(w)
	})
}

// typeOfVariable returns the type of a variable, parameter or element of a pattern.
func (w *conversionWalker) typeOfVariable(declaration *ast.Node) *Type {
	return w.env.fill(w.c, w.c.getTypeOfSymbol(w.c.getSymbolOfDeclaration(declaration)))
}

// getKeysOfAccess returns the parts that an access to a value of a type that isn't a union can read.
func (w *conversionWalker) getKeysOfAccess(node *ast.Node, member *Type) []partKey {
	c := w.c
	p := &conversionPlanner{c: c}
	if ast.IsPropertyAccessExpression(node) {
		return []partKey{propertyKey(node.Name().Text())}
	}
	return p.getKeysOfType(member, c.getTypeOfExpression(node.AsElementAccessExpression().ArgumentExpression))
}

// getKeysOfType returns the parts of a value that a key of a type can find.
func (p *conversionPlanner) getKeysOfType(member *Type, keyType *Type) []partKey {
	if !everyType(keyType, isTypeUsableAsPropertyName) {
		return p.getPartKeys(member)
	}
	return core.Map(keyType.Distributed(), func(t *Type) partKey {
		return p.getKeyOfName(member, getPropertyNameFromType(t))
	})
}

func (p *conversionPlanner) getKeyOfName(t *Type, name string) partKey {
	if p.kindOf(t) != valueKindArray {
		return propertyKey(name)
	}
	index, err := strconv.Atoi(name)
	if err != nil || index < 0 {
		return propertyKey(name)
	}
	if isTupleType(t) {
		return elementKey(min(index, t.TargetTupleType().fixedLength))
	}
	return elementKey(0)
}

// getAccess returns the union whose labels the result of a property or element access has. If the object has to be
// converted for that, it also returns how it is read.
func (w *conversionWalker) getAccess(node *ast.Node) (*Type, *valueReader) {
	c := w.c
	p := &conversionPlanner{c: c}
	result := w.typeOf(node)
	if w.hasGenericKey(node) {
		// See visitGenericRead.
		return result, nil
	}
	object := node.Expression()
	objectType := c.GetNonNullableType(w.typeOf(object))
	if c.isErrorType(objectType) || p.isGeneric(objectType) || w.isOpen(object) {
		return result, nil
	}
	methods := w.getMethodsOfAccess(node, objectType)
	isMethodOnly := len(methods) == len(objectType.Distributed())
	if symbol := c.symbolNodeLinks.Get(node).resolvedSymbol; symbol != nil && p.isLibraryMethod(symbol) && (len(methods) == 0 || isMethodOnly && isCallee(node)) {
		// The library uses the whole object at its type.
		return result, &valueReader{union: w.typeOf(object)}
	}
	names, _ := w.getNamesOfAccess(node)
	union, reader := w.getPartsOfAccess(objectType, w.getLabelUnion(object), names, methods, func(member *Type) []partKey { return w.getKeysOfAccess(node, member) })
	return core.OrElse(union, result), reader
}

// getPartsOfAccess is getAccess for an object of a known type, of which certain methods and parts can be read. The names are nil if
// they aren't known, and the union is nil if nothing can be read.
func (w *conversionWalker) getPartsOfAccess(objectType *Type, objectUnion *Type, names []string, methods []*Type, getKeys func(member *Type) []partKey) (*Type, *valueReader) {
	c := w.c
	p := &conversionPlanner{c: c}
	var types, unions []*Type
	for _, method := range methods {
		// The function that is bound has no label yet.
		types = append(types, method)
		unions = core.AppendIfUnique(unions, method)
	}
	for _, member := range objectType.Distributed() {
		if isPrimitiveConversionType(member) {
			continue
		}
		for _, key := range getKeys(member) {
			if part := p.getPart(member, key); part != nil {
				types = append(types, part)
				unions = core.AppendIfUnique(unions, p.getLabelledUnion(part, p.getPartUnion(member, objectUnion, key)))
			}
		}
	}
	switch len(unions) {
	case 0:
		return nil, nil
	case 1:
		return unions[0], nil
	}
	union := c.getUnionType(types)
	return union, &valueReader{names: names, part: func(member *Type, key partKey, partType *Type) *valueReader {
		for _, other := range getKeys(member) {
			if key == other || key.isRest && !other.isElement && c.getPropertyOfType(member, other.name) == nil {
				return &valueReader{union: union, isAccess: true}
			}
		}
		return nil
	}}
}

// getVariableReader returns the reader for a value that a variable or pattern gets.
func (w *conversionWalker) getVariableReader(declaration *ast.Node) *valueReader {
	if ast.IsBindingPattern(declaration.Name()) {
		return w.getPatternReader(declaration.Name())
	}
	return &valueReader{union: w.typeOfVariable(declaration)}
}

// getPositionsOfPattern returns the number of elements that a pattern for an array reads one by one, also in `...[a, b]`.
func getPositionsOfPattern(pattern *ast.Node) int {
	elements := pattern.Elements()
	if len(elements) != 0 {
		if last := elements[len(elements)-1]; hasDotDotDotToken(last) && ast.IsArrayBindingPattern(last.Name()) {
			return len(elements) - 1 + getPositionsOfPattern(last.Name())
		}
	}
	return len(elements)
}

func (w *conversionWalker) getPatternReader(pattern *ast.Node) *valueReader {
	c := w.c
	p := &conversionPlanner{c: c}
	elements := pattern.Elements()
	if ast.IsArrayBindingPattern(pattern) {
		return &valueReader{positions: getPositionsOfPattern(pattern), texts: c.getSplitTexts(pattern), part: func(member *Type, key partKey, partType *Type) *valueReader {
			if !key.isElement {
				return nil
			}
			var readers []*valueReader
			for i, element := range elements {
				if element.Name() == nil {
					continue
				}
				if hasDotDotDotToken(element) {
					if key.index >= i {
						readers = append(readers, w.getRestReader(element, member, key, partType, i))
					}
				} else if key.index == i {
					readers = append(readers, w.getVariableReader(element))
				}
			}
			return p.combineReaders(partType, readers)
		}}
	}
	inherits := func(member *Type) bool { return w.patternInherits(pattern, member) }
	return &valueReader{names: w.getAllNamesOfPattern(pattern), inherits: inherits, part: func(member *Type, key partKey, partType *Type) *valueReader {
		var readers []*valueReader
		var names []string
		for _, element := range elements {
			if hasDotDotDotToken(element) {
				if key.isRest || !core.Some(names, func(name string) bool { return name == key.name }) {
					readers = append(readers, w.getRestReader(element, member, key, partType, 0))
				}
				continue
			}
			nameType := c.getLiteralTypeFromPropertyName(element.PropertyNameOrName())
			if !isTypeUsableAsPropertyName(nameType) {
				if keys := c.getBaseConstraintOrType(nameType); !key.isRest && !key.isElement && everyType(keys, isTypeUsableAsPropertyName) &&
					!someType(keys, func(t *Type) bool { return getPropertyNameFromType(t) == key.name }) {
					continue
				}
				if isMethodKey(c, member, key) {
					// Such a key can't be the name of a method that the checker knows.
					readers = append(readers, &valueReader{failed: true})
				} else {
					readers = append(readers, w.getComputedReader(element, partType))
				}
				continue
			}
			name := getPropertyNameFromType(nameType)
			names = append(names, name)
			if p.getKeyOfName(member, name) == key || key.isRest && c.getPropertyOfType(member, name) == nil {
				readers = append(readers, w.getVariableReader(element))
			}
		}
		return p.combineReaders(partType, readers)
	}}
}

// getComputedReader returns the reader for a part of a value that an element of a pattern with a computed key can read. The type
// of the element is that of the entries of a dictionary, to which a known key has to be converted. See also getIndexedType.
// A known key that doesn't fit this type can't be read, such as `b` with a key of type `a${string}`.
func (w *conversionWalker) getComputedReader(element *ast.Node, partType *Type) *valueReader {
	c := w.c
	reader := w.getVariableReader(element)
	parentType, keyType := w.getOperandsOfComputedRead(element)
	if parentType == nil {
		return reader
	}
	declared := c.getIndexedAccessTypeOrUndefined(parentType, keyType, AccessFlagsExpressionPosition|AccessFlagsAllowMissing, nil /*accessNode*/, nil /*alias*/)
	if declared == nil {
		return reader
	}
	if c.isGenericIndexType(keyType) && w.keyChoosesLabels(parentType, keyType) {
		return &valueReader{failed: true, target: declared}
	}
	// With a generic key, the type is `V[K]`.
	target := (&conversionPlanner{c: c}).constraintOf(declared)
	if everyType(partType, func(t *Type) bool {
		return someType(target, func(other *Type) bool { return t == other || c.isTypeIdenticalTo(t, other) })
	}) || !c.isTypeAssignableTo(partType, target) || c.getConversionPlan(partType, target, false /*open*/) == nil {
		return reader
	}
	if target != declared {
		// The type argument decides whether the value is converted.
		return &valueReader{failed: true, target: target}
	}
	if reader.part != nil {
		// A pattern reads from the converted value, which can't be converted once more.
		if c.getReadPlan(target, target, reader) != nil {
			return &valueReader{failed: true, target: target}
		}
		return &valueReader{target: target, union: target}
	}
	return &valueReader{target: target, union: core.OrElse(reader.union, target)}
}

// getOperandsOfComputedRead returns the types of the object and the key that an element of a pattern with a computed key reads, or
// nil. The element itself has another type if there is a default value or a comparison.
func (w *conversionWalker) getOperandsOfComputedRead(element *ast.Node) (objectType *Type, keyType *Type) {
	c := w.c
	parentType := c.getTypeForBindingElementParent(element.Parent.Parent, CheckModeNormal)
	if parentType == nil {
		return nil, nil
	}
	parentType = (&conversionPlanner{c: c}).constraintOf(c.GetNonNullableType(w.env.fill(c, parentType)))
	if c.isErrorType(parentType) {
		return nil, nil
	}
	return parentType, w.env.fill(c, c.getLiteralTypeFromPropertyName(element.PropertyName()))
}

// haveSameTarget reports whether two readers that convert a value of a type do so in the same way.
func (p *conversionPlanner) haveSameTarget(t *Type, first *valueReader, second *valueReader) bool {
	if second.target == nil {
		return false
	}
	if first.target == second.target || p.c.isTypeIdenticalTo(first.target, second.target) {
		return p.haveSameLabels(first.target, first.union, second.union)
	}
	if p.mayMentionLabels(first.union) || p.mayMentionLabels(second.union) {
		return false
	}
	getPlan := func(target *Type) *conversionPlan { return p.c.getConversionPlan(t, target, false /*open*/) }
	return isSameConversion(getPlan(first.target), getPlan(second.target), make(map[[2]*conversionPlan]bool))
}

// combineReaders returns a reader for a part that is read several times, or nil if it isn't read.
func (p *conversionPlanner) combineReaders(t *Type, readers []*valueReader) *valueReader {
	if core.Some(readers, func(reader *valueReader) bool { return reader != nil && reader.needsText }) || p.needTextAndParts(t, readers) {
		return &valueReader{failed: true, needsText: true}
	}
	if core.Some(readers, func(reader *valueReader) bool { return reader != nil && reader.needsMethod }) || p.needWholeAndMethods(t, readers) {
		return &valueReader{failed: true, needsMethod: true}
	}
	if index := slices.IndexFunc(readers, func(reader *valueReader) bool { return reader != nil && reader.target != nil }); index >= 0 {
		first := readers[index]
		if core.Every(readers, func(reader *valueReader) bool {
			return reader == nil || !reader.failed && p.haveSameTarget(t, first, reader)
		}) {
			return first
		}
		// One value can't be both converted and as it is.
		return &valueReader{failed: true, target: first.target}
	}
	var result *valueReader
	for _, reader := range readers {
		if reader == nil || result != nil && reader.keepsLabels() {
			continue
		}
		switch {
		case result == nil || result.keepsLabels():
			result = reader
		case result.failed || reader.failed:
			return &valueReader{failed: true}
		case result.union != nil && reader.union != nil && p.haveSameLabels(t, result.union, reader.union):
			// Either one is right for both.
			continue
		case result.part != nil && reader.part != nil:
			first, second := result.part, reader.part
			firstInherits, secondInherits := result.inherits, reader.inherits
			var names []string
			if result.names != nil && reader.names != nil {
				names = slices.Concat(result.names, reader.names)
			}
			inherits := func(member *Type) bool {
				return firstInherits != nil && firstInherits(member) || secondInherits != nil && secondInherits(member)
			}
			result = &valueReader{names: names, inherits: inherits, positions: max(result.positions, reader.positions), texts: core.OrElse(result.texts, reader.texts), part: func(member *Type, key partKey, partType *Type) *valueReader {
				return p.combineReaders(partType, []*valueReader{first(member, key, partType), second(member, key, partType)})
			}}
		case p.mayMentionLabels(t) || result.union != nil && p.mayMentionLabels(result.union) || reader.union != nil && p.mayMentionLabels(reader.union):
			// One value can't have the labels for both.
			return &valueReader{failed: true}
		default:
			return &valueReader{}
		}
	}
	return result
}

// getRestReader returns the reader for a part of a value that becomes a part of a variable `...rest`. The first elements
// of an array are left out.
func (w *conversionWalker) getRestReader(element *ast.Node, member *Type, key partKey, partType *Type, start int) *valueReader {
	if isMethodKey(w.c, member, key) {
		// Such a rest element is an error.
		return nil
	}
	if key.isElement {
		key.index -= start
	}
	if ast.IsBindingPattern(element.Name()) {
		return w.getPatternReader(element.Name()).part(member, key, partType)
	}
	if reader := w.getForgottenReader(element, member, key, partType); reader != nil {
		return reader
	}
	return w.getMovedReader(w.typeOfVariable(element), key, partType)
}

// getMovedReader returns the reader for a part of a value that becomes the same part of a value of another type. Every
// member of that type which can have this part must give it the same labels.
func (w *conversionWalker) getMovedReader(target *Type, key partKey, partType *Type) *valueReader {
	c := w.c
	p := &conversionPlanner{c: c}
	var unions []*Type
	for _, member := range target.Distributed() {
		if isPrimitiveConversionType(member) || p.isGeneric(member) {
			continue
		}
		part := p.getPart(member, key)
		if part == nil || !everyType(partType, func(t *Type) bool {
			return someType(part, func(other *Type) bool { return t == other || c.isTypeIdenticalTo(t, other) })
		}) {
			continue
		}
		unions = core.AppendIfUnique(unions, p.getLabelledUnion(partType, p.getPartUnion(member, target, key)))
	}
	switch len(unions) {
	case 0:
		return &valueReader{failed: p.mayMentionLabels(target)}
	case 1:
		return &valueReader{union: unions[0]}
	}
	return &valueReader{failed: true}
}

// getSpreadReader returns the reader for a value that is spread into an object literal, whose type can be a union that is
// ambiguous only without the properties that are replaced.
func (w *conversionWalker) getSpreadReader(spread *ast.Node) *valueReader {
	c := w.c
	literal := spread.Parent
	target := w.typeOf(literal)
	replaced := make(map[string]bool)
	isLater := false
	for _, property := range literal.Properties() {
		if isLater && property.Name() != nil {
			if nameType := c.getLiteralTypeFromPropertyName(property.Name()); isTypeUsableAsPropertyName(nameType) {
				replaced[getPropertyNameFromType(nameType)] = true
			}
		} else if isLater && ast.IsSpreadAssignment(property) {
			for _, prop := range c.getPropertiesOfType(w.typeOf(property.Expression())) {
				if prop.Flags()&ast.SymbolFlagsOptional == 0 {
					replaced[prop.Name()] = true
				}
			}
		}
		isLater = isLater || property == spread
	}
	return &valueReader{part: func(member *Type, key partKey, partType *Type) *valueReader {
		if isMethodKey(w.c, member, key) {
			// Such a spread is an error.
			return nil
		}
		if !key.isRest && replaced[key.name] {
			return &valueReader{}
		}
		return w.getMovedReader(target, key, partType)
	}}
}

// readElements converts the value that a `for...of` statement iterates over.
func (w *conversionWalker) readElements(statement *ast.Node) {
	if getReader := w.getElementsReader(statement); getReader != nil {
		w.readExpression(statement.Expression(), getReader)
	}
}

// getElementsReader returns the reader for the value that a `for...of` statement iterates over.
func (w *conversionWalker) getElementsReader(statement *ast.Node) func(w *conversionWalker) *valueReader {
	initializer := statement.AsForInOrOfStatement().Initializer
	if !ast.IsVariableDeclarationList(initializer) || len(initializer.AsVariableDeclarationList().Declarations.Nodes) != 1 {
		return nil
	}
	variable := initializer.AsVariableDeclarationList().Declarations.Nodes[0]
	// Only arrays and strings can be iterated over.
	return func(w *conversionWalker) *valueReader {
		elementReader := w.getVariableReader(variable)
		return &valueReader{part: func(member *Type, key partKey, partType *Type) *valueReader {
			if !key.isElement {
				return nil
			}
			return elementReader
		}}
	}
}

// convertCallee converts a union of functions to the single function type that was computed for a call, so that each
// function gets the arguments that it declares.
func (w *conversionWalker) convertCallee(callee *ast.Node, signature *Signature) {
	c := w.c
	p := &conversionPlanner{c: c}
	source := w.typeOf(callee)
	target := c.getOrCreateTypeFromSignature(signature)
	if inner := ast.SkipParentheses(callee); ast.IsAccessExpression(inner) {
		if symbol := c.symbolNodeLinks.Get(inner).resolvedSymbol; symbol != nil && p.isLibraryMethod(symbol) && !w.isMethodInSomeMembers(inner) {
			// It has to be called on its object. The library passes only what a function declares.
			if p.mayMentionLabels(c.getReturnTypeOfSignature(signature)) || p.mayMentionLabels(target) {
				c.error(callee, diagnostics.Converting_type_0_to_type_1_is_not_supported_yet, c.TypeToString(source), c.TypeToString(target))
			}
			return
		}
	}
	if others := c.filterType(source, isPrimitiveConversionType); others.flags&TypeFlagsNever == 0 {
		// The value is undefined in an optional call.
		target = c.getUnionType([]*Type{others, target})
	}
	if !c.isTypeAssignableTo(source, target) {
		c.error(callee, diagnostics.Converting_type_0_to_type_1_is_not_supported_yet, c.TypeToString(source), c.TypeToString(target))
		return
	}
	w.convertFrom(callee, source, target, w.getLabelUnion(callee), false /*open*/)
}

// checkTypeArguments reports a use of a generic function whose type arguments create a union in which the function would
// have to add labels. If the function is used by its name, it has a version that does so.
func (w *conversionWalker) checkTypeArguments(node *ast.Node, signature *Signature) {
	c := w.c
	inner := ast.SkipParentheses(node)
	if ast.IsExpressionWithTypeArguments(inner) {
		inner = ast.SkipParentheses(inner.Expression())
	}
	isNamed := c.getNamedFunction(inner) != nil
	check := func(signature *Signature) *versionProblem {
		change := (&conversionPlanner{c: c}).findChangedLabels(signature)
		if change == nil || isNamed && !change.isError {
			return nil
		}
		return change.problem(c)
	}
	if problem := check(signature); problem != nil {
		c.error(node, problem.message, problem.args...)
		return
	}
	if isNamed || signature.target == nil || signature.mapper == nil {
		return
	}
	arguments := core.Map(signature.target.TypeParameters(), func(t *Type) *Type { return c.instantiateType(t, signature.mapper) })
	if w.dependsOnVersion(arguments...) {
		w.addStep(&versionStep{node: node, types: arguments, hasDefault: true, run: func(env *versionEnv) versionResult {
			filled := core.Map(arguments, func(t *Type) *Type { return env.fill(c, t) })
			return versionResult{problem: check(c.getSignatureInstantiation(signature.target, filled, false, nil))}
		}})
	}
}

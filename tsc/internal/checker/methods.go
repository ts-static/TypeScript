package checker

import (
	"slices"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
	"github.com/microsoft/TypeScript/tsc/internal/diagnostics"
	"github.com/microsoft/TypeScript/tsc/internal/printer"
)

// A method that is read without being called becomes a function that is bound to its value (ADR 0008). `s.toUpperCase` is
// emitted as `__bind(s, "toUpperCase")`. A pattern can't do this, so the value that it destructures is replaced by a record
// with the bound methods, in the same way as labels are added, see labelwalker.go.
//
// Only strings, arrays and values of nominal types have methods. A function in a record is an ordinary property.

// getMethodType returns the type of a method of a value whose type isn't a union, or nil if it has no such method.
func (p *conversionPlanner) getMethodType(t *Type, name string) *Type {
	if kind := p.kindOf(t); kind == valueKindRecord || kind == valueKindFunction {
		return nil
	}
	if prop := p.c.getPropertyOfType(p.c.getApparentType(t), name); prop != nil && prop.Flags()&ast.SymbolFlagsMethod != 0 {
		return p.c.getTypeOfSymbol(prop)
	}
	return nil
}

func isMethodKey(c *Checker, t *Type, key partKey) bool {
	return !key.isElement && !key.isRest && (&conversionPlanner{c: c}).getMethodType(t, key.name) != nil
}

// isCallee reports whether an expression is the function of a call, so that a method is called on its value.
func isCallee(node *ast.Node) bool {
	parent := node.Parent
	switch parent.Kind {
	case ast.KindParenthesizedExpression, ast.KindSatisfiesExpression, ast.KindNonNullExpression:
		return isCallee(parent)
	case ast.KindCallExpression:
		return parent.Expression() == node
	case ast.KindTaggedTemplateExpression:
		return parent.AsTaggedTemplateExpression().Tag == node
	}
	return false
}

// getNamesOfAccess returns the names of the properties that an access can read, or false if they aren't known.
func (w *conversionWalker) getNamesOfAccess(node *ast.Node) ([]string, bool) {
	if ast.IsPropertyAccessExpression(node) {
		return []string{node.Name().Text()}, true
	}
	c := w.c
	indexType := c.getBaseConstraintOrType(c.getTypeOfExpression(node.AsElementAccessExpression().ArgumentExpression))
	if !everyType(indexType, isTypeUsableAsPropertyName) {
		return nil, false
	}
	return core.Map(indexType.Distributed(), getPropertyNameFromType), true
}

// getMethodsOfAccess returns the types of the methods that an access to a value can read.
func (w *conversionWalker) getMethodsOfAccess(node *ast.Node, objectType *Type) []*Type {
	names, ok := w.getNamesOfAccess(node)
	if !ok {
		return nil
	}
	p := &conversionPlanner{c: w.c}
	var types []*Type
	for _, member := range p.constraintOf(objectType).Distributed() {
		for _, name := range names {
			if method := p.getMethodType(member, name); method != nil {
				types = append(types, method)
			}
		}
	}
	return types
}

// isMethodInSomeMembers reports whether an access reads a method of some members of a union, and a property of others.
func (w *conversionWalker) isMethodInSomeMembers(node *ast.Node) bool {
	objectType := (&conversionPlanner{c: w.c}).constraintOf(w.c.GetNonNullableType(w.typeOf(node.Expression())))
	methods := w.getMethodsOfAccess(node, objectType)
	return len(methods) != 0 && len(methods) < len(objectType.Distributed())
}

// visitMethodOfAccess binds a method that isn't called directly. One that is called has to be bound only if it is converted
// before that.
func (w *conversionWalker) visitMethodOfAccess(node *ast.Node) {
	c := w.c
	object := node.Expression()
	objectType := c.GetNonNullableType(w.typeOf(object))
	if c.isErrorType(objectType) {
		return
	}
	methods := w.getMethodsOfAccess(node, objectType)
	if len(methods) == 0 {
		return
	}
	if isCallee(node) {
		isConverted := len(w.conversions[node]) != 0
		for outer := node.Parent; !isConverted && isCallee(outer); outer = outer.Parent {
			isConverted = len(w.conversions[outer]) != 0
		}
		if !isConverted {
			return
		}
	} else if p := (&conversionPlanner{c: c}); w.isOpenReceiver(object) {
		// The object isn't converted, so nothing gives the function a label.
		result := p.constraintOf(w.typeOf(node))
		if core.Some(methods, func(method *Type) bool { return p.getLabelIn(method, result) >= 0 }) {
			c.error(node, diagnostics.Converting_type_0_to_type_1_is_not_supported_yet, c.TypeToString(c.getUnionType(methods)), c.TypeToString(result))
			return
		}
	}
	w.conversions[node] = append([]*printer.Conversion{{Kind: printer.ConversionKindBind}}, w.conversions[node]...)
}

// bindMethods replaces a value by one with the methods that are read from it, without changing any labels. The type of the
// value can be a type parameter.
func (w *conversionWalker) bindMethods(node *ast.Node, t *Type, reader *valueReader) {
	if reader == nil {
		return
	}
	p := &conversionPlanner{c: w.c}
	plan := p.buildMethodRead(t, reader)
	p.finish()
	if !isNeeded(plan) {
		return
	}
	result := p.getResult(plan, t, t)
	if result.problem != nil {
		w.c.error(node, result.problem.message, result.problem.args...)
	} else if result.conversion != nil {
		w.conversions[node] = append(w.conversions[node], result.conversion)
	}
}

// buildMethodRead is buildRead for a value that can have more properties than the constraint of its type mentions. Labels
// don't matter, because the variables that are read from it are converted where they are used.
func (p *conversionPlanner) buildMethodRead(t *Type, reader *valueReader) *conversionPlan {
	constraint := p.constraintOf(t)
	if p.isGeneric(constraint) {
		constraint = p.c.getApparentType(constraint)
	}
	if p.isGeneric(constraint) || constraint.flags&TypeFlagsUnknown != 0 {
		return p.buildReadOfUnknown(t, reader)
	}
	outer := p.onlyMethods
	p.onlyMethods = true
	defer func() { p.onlyMethods = outer }()
	return p.buildRead(p.normalize(constraint), constraint, reader)
}

// bindsMethods reports whether a reader needs methods or their labels from a value of a type, or properties that can be
// missing, see inherited.go.
func (p *conversionPlanner) bindsMethods(t *Type, reader *valueReader) bool {
	planner := &conversionPlanner{c: p.c, onlyMethods: true}
	plan := planner.buildRead(planner.normalize(planner.constraintOf(t)), t, reader)
	planner.finish()
	return isNeeded(plan)
}

// needWholeAndMethods reports whether one reader needs a value for its methods, or for a property that can be missing, and
// another one needs it as it is.
func (p *conversionPlanner) needWholeAndMethods(t *Type, readers []*valueReader) bool {
	return core.Some(readers, func(reader *valueReader) bool { return reader != nil && reader.part == nil && !reader.failed }) &&
		core.Some(readers, func(reader *valueReader) bool {
			return reader != nil && reader.part != nil && p.bindsMethods(t, reader)
		})
}

// getMethodReads returns the methods that are read from a string, an array or a value of a nominal type.
func (p *conversionPlanner) getMethodReads(t *Type, reader *valueReader) []conversionPlanProperty {
	var methods []conversionPlanProperty
	for _, prop := range p.c.getPropertiesOfType(p.c.getApparentType(t)) {
		method := p.getMethodType(t, prop.Name())
		if method == nil {
			continue
		}
		methodReader := reader.part(t, propertyKey(prop.Name()), method)
		if methodReader == nil {
			continue
		}
		label := -1
		if methodReader.union != nil {
			label = p.getLabelIn(method, p.constraintOf(methodReader.union))
		}
		if methodReader.isAccess && label < 0 {
			continue
		}
		plan := &conversionPlan{kind: conversionPlanKindBind, label: label, drops: true, isRead: true}
		plan.source, plan.target, plan.sourceUnion, plan.targetUnion = method, method, method, method
		if methodReader.failed {
			plan.fail(diagnostics.Destructuring_a_method_or_a_property_that_can_be_missing_from_a_value_of_type_0_is_not_supported_yet_in_this_pattern_Read_it_with_or_instead)
		}
		p.plans = append(p.plans, plan)
		methods = append(methods, conversionPlanProperty{name: prop.Name(), plan: plan})
	}
	return methods
}

// fillReadOfNominal plans a read from a string, a value of a nominal type, or an array of which methods are read.
func (p *conversionPlanner) fillReadOfNominal(plan *conversionPlan, reader *valueReader) {
	c := p.c
	t := plan.source
	fail := func() {
		plan.fail(diagnostics.Destructuring_a_method_or_a_property_that_can_be_missing_from_a_value_of_type_0_is_not_supported_yet_in_this_pattern_Read_it_with_or_instead)
	}
	plan.kind = conversionPlanKindRecord
	plan.properties = p.getMethodReads(t, reader)
	plan.keepsOthers = reader.names == nil || !core.Every(reader.names, func(name string) bool { return p.getMethodType(t, name) != nil })

	if p.kindOf(t) == valueKindNominal {
		for _, prop := range c.getPropertiesOfType(t) {
			if prop.Flags()&ast.SymbolFlagsMethod != 0 {
				continue
			}
			partType := c.getTypeOfSymbol(prop)
			if part := reader.part(t, propertyKey(prop.Name()), partType); part != nil {
				if partPlan := p.buildRead(p.normalize(partType), partType, part); partPlan != nil {
					plan.properties = append(plan.properties, conversionPlanProperty{name: prop.Name(), optional: prop.Flags()&ast.SymbolFlagsOptional != 0, plan: partPlan})
				}
			}
		}
		return
	}

	// Parts that are read by their index, as in `{ "0": { toUpperCase } = "" }`
	for _, name := range reader.names {
		key := p.getKeyOfName(t, name)
		if p.getMethodType(t, name) != nil {
			continue
		}
		partType := c.stringType
		if key.isElement {
			partType = p.getPart(t, key)
		}
		if partType == nil {
			continue
		}
		if part := reader.part(t, key, partType); part != nil && p.bindsMethods(partType, part) {
			fail()
			return
		}
	}
	if t.flags&TypeFlagsStringLike == 0 || len(plan.properties) != 0 {
		return
	}
	// The characters of a string
	read := func(index int) *conversionPlan {
		if part := reader.part(t, elementKey(index), c.stringType); part != nil {
			return p.buildRead(c.stringType, c.stringType, part)
		}
		return nil
	}
	plan.kind = conversionPlanKindArray
	plan.isString = true
	plan.keepsOthers = false
	for i := range reader.positions {
		plan.elements = append(plan.elements, read(i))
	}
	plan.rest = read(reader.positions)
}

// getAllNamesOfPattern returns the names of all properties that a pattern for an object reads, or nil if they aren't known.
func (w *conversionWalker) getAllNamesOfPattern(pattern *ast.Node) []string {
	names := []string{}
	for _, element := range pattern.Elements() {
		if hasDotDotDotToken(element) {
			return nil
		}
		nameType := w.c.getLiteralTypeFromPropertyName(element.PropertyNameOrName())
		if !isTypeUsableAsPropertyName(nameType) {
			return nil
		}
		if name := getPropertyNameFromType(nameType); !slices.Contains(names, name) {
			names = append(names, name)
		}
	}
	return names
}

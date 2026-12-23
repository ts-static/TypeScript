package checker

import (
	"fmt"
	"maps"
	"math"
	"slices"
	"strconv"
	"strings"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
	"github.com/microsoft/TypeScript/tsc/internal/diagnostics"
	"github.com/microsoft/TypeScript/tsc/internal/printer"
)

// `match` judges data by its contents, see "Fit" in docs/ts-static/type-theory.md. Where types don't decide whether a value
// fits the type of a handler, this file finds
//
//   - whether all, some or no values of a type fit another one (relateFit),
//   - which values are left when those that fit are taken away (removeFitting),
//   - a test for the values that fit (testFit), and
//   - the conversion of such a value (buildFit).
//
// A value has no undeclared properties, so all of them start from its type, and only look at what this type leaves open.
// Types that depend on a type parameter don't get here, except where the types decide (ticket 30).

type fitPair struct {
	source *Type
	target *Type
}

// If neither is set, only some values fit, or it isn't known.
type fitRelation struct {
	always bool
	never  bool
}

// A partSource says which values a part of a record or array can have.
type partSource struct {
	t *Type // Without `undefined`. It is `never` if there is no other value.
	// The part can be missing, or be `undefined`, which is the same to a match.
	absent       bool
	hasUndefined bool
}

func (s partSource) maybeUndefined() bool {
	return s.absent || s.hasUndefined
}

// A partTarget is the type that a part of a value has to fit.
type partTarget struct {
	t        *Type
	optional bool
}

func (p *conversionPlanner) acceptsUndefined(t *Type) bool {
	return t.flags&TypeFlagsAnyOrUnknown != 0 || someType(t, func(t *Type) bool { return t.flags&TypeFlagsVoidLike != 0 })
}

func (p *conversionPlanner) maybeUndefined(target partTarget) bool {
	return target.optional || p.acceptsUndefined(target.t)
}

func (p *conversionPlanner) newPartSource(t *Type, absent bool) partSource {
	defined := p.c.filterType(t, func(t *Type) bool { return t.flags&TypeFlagsVoidLike == 0 })
	return partSource{t: defined, absent: absent, hasUndefined: defined != t}
}

// getSourceProperty returns the values that a property can have, and whether the type declares it.
func (p *conversionPlanner) getSourceProperty(t *Type, name string) (partSource, bool) {
	target := p.getTargetProperty(t, name)
	if target == nil {
		return partSource{t: p.c.neverType, absent: true}, false
	}
	return p.newPartSource(target.t, target.optional), true
}

// getTargetProperty returns the type that a property has to fit, or nil if the type doesn't declare it.
func (p *conversionPlanner) getTargetProperty(t *Type, name string) *partTarget {
	c := p.c
	if prop := c.getPropertyOfType(t, name); prop != nil {
		optional := prop.Flags()&ast.SymbolFlagsOptional != 0
		return &partTarget{c.removeMissingType(c.getTypeOfSymbol(prop), optional), optional}
	}
	if info := c.getApplicableIndexInfoForName(t, name); info != nil {
		return &partTarget{info.valueType, true}
	}
	return nil
}

// relateFit reports whether all or no values of a type fit another one.
func (p *conversionPlanner) relateFit(source *Type, target *Type) fitRelation {
	c := p.c
	if relation, ok := c.fitRelations[fitPair{source, target}]; ok {
		return relation
	}
	// Values are finite, so a recursive type may rely on the result for the values inside of it. The largest solution is
	// therefore the right one.
	relations := make(map[fitPair]fitRelation)
	var pairs []fitPair
	relate := func(source *Type, target *Type) fitRelation {
		pair := fitPair{source, target}
		if relation, ok := c.fitRelations[pair]; ok {
			return relation
		}
		relation, ok := relations[pair]
		if !ok {
			if len(pairs) >= maxConversionPlans {
				return fitRelation{}
			}
			relation = fitRelation{always: true, never: true}
			relations[pair] = relation
			pairs = append(pairs, pair)
		}
		return relation
	}
	relate(source, target)
	for changed := true; changed; {
		changed = false
		// Pairs that are found on the way follow in the next round.
		count := len(pairs)
		for _, pair := range pairs {
			if relation := p.computeFit(pair.source, pair.target, relate); relation != relations[pair] {
				relations[pair] = relation
				changed = true
			}
		}
		changed = changed || len(pairs) != count
	}
	if c.fitRelations == nil {
		c.fitRelations = make(map[fitPair]fitRelation)
	}
	maps.Copy(c.fitRelations, relations)
	return relations[fitPair{source, target}]
}

// computeFit only looks at the assignability of primitives and functions. For data, it doesn't say enough: a `string` is
// assignable to `{}` and to `string[]`, and `{ y?: 1 }` to `{ y: 1 } | { x: null; y?: string }`.
func (p *conversionPlanner) computeFit(source *Type, target *Type, relate func(source *Type, target *Type) fitRelation) fitRelation {
	result := fitRelation{always: true, never: true}
	add := func(relation fitRelation) {
		result.always = result.always && relation.always
		result.never = result.never && relation.never
	}
	if source.flags&TypeFlagsUnion != 0 {
		for _, t := range source.Types() {
			add(relate(t, target))
		}
		return result
	}
	switch {
	case source.flags&TypeFlagsNever != 0:
		return result
	case target.flags&TypeFlagsAnyOrUnknown != 0:
		return fitRelation{always: true}
	case source.flags&TypeFlagsAnyOrUnknown != 0:
		return fitRelation{}
	case target.flags&TypeFlagsUnion != 0:
		result.always = false
		for _, t := range target.Types() {
			relation := relate(source, t)
			result.always = result.always || relation.always
			result.never = result.never && relation.never
		}
		result.always = result.always || p.fitsByProperty(source, target, relate)
		return result
	case isPrimitiveConversionType(source) || isPrimitiveConversionType(target):
		return fitRelation{always: p.convertsTo(source, target) && p.isPrimitiveConversion(source, target), never: !p.mayFit(source, target, false /*open*/, 0)}
	case p.isGeneric(source) || p.isGeneric(target) || target.flags&TypeFlagsNonPrimitive != 0:
		return fitRelation{}
	}
	kind := p.kindOf(source)
	if kind != p.kindOf(target) {
		return fitRelation{never: true}
	}
	result.never = false
	addPart := func(relation fitRelation) {
		result.always = result.always && relation.always
		result.never = result.never || relation.never
	}
	switch kind {
	case valueKindFunction:
		converts := p.convertsTo(source, target)
		return fitRelation{always: converts, never: !converts}
	case valueKindArray:
		minSource, maxSource, okSource := p.getLengths(source)
		minTarget, maxTarget, okTarget := p.getLengths(target)
		if !okSource || !okTarget {
			return fitRelation{}
		}
		addPart(fitRelation{always: minTarget <= minSource && maxSource <= maxTarget, never: minSource > maxTarget || minTarget > maxSource})
		maxLength := min(maxSource, maxTarget)
		fixedLength := p.getFixedLength(source, target)
		for i := range min(fixedLength, maxLength) {
			relation := relate(p.getElementTypeAt(source, i), p.getElementTypeAt(target, i))
			relation.never = relation.never && i < max(minSource, minTarget)
			addPart(relation)
		}
		if maxLength == math.MaxInt {
			addPart(fitRelation{always: relate(p.getElementTypeAt(source, fixedLength), p.getElementTypeAt(target, fixedLength)).always})
		}
	case valueKindRecord:
		parts, ok := p.getRecordParts(source, target)
		if !ok {
			return fitRelation{}
		}
		for _, part := range parts {
			addPart(part.relate(p, relate))
		}
	default:
		return fitRelation{}
	}
	return result
}

// A recordPart is a property that a record type mentions, and what it has to fit.
type recordPart struct {
	name   string
	isRest bool // All properties that neither type mentions by name
	source partSource
	target partTarget
}

// relate reports whether all or no values have a part that fits.
func (part recordPart) relate(p *conversionPlanner, relate func(source *Type, target *Type) fitRelation) fitRelation {
	relation := relate(part.source.t, part.target.t)
	if part.source.maybeUndefined() {
		accepts := p.maybeUndefined(part.target)
		relation.always = relation.always && accepts
		relation.never = relation.never && !accepts
	}
	return relation
}

// getRecordParts returns the properties that decide whether a value of one record type fits another one.
func (p *conversionPlanner) getRecordParts(source *Type, target *Type) ([]recordPart, bool) {
	sourceInfo, okSource := p.getIndexInfoOfDictionary(source)
	targetInfo, okTarget := p.getIndexInfoOfDictionary(target)
	if !okSource || !okTarget || sourceInfo != nil && targetInfo != nil && sourceInfo.keyType != targetInfo.keyType {
		return nil, false
	}
	var parts []recordPart
	for _, name := range p.getTargetNames([]*Type{source}, target) {
		part, _ := p.getSourceProperty(source, name)
		parts = append(parts, recordPart{name: name, source: part, target: *p.getTargetProperty(target, name)})
	}
	if sourceInfo != nil && targetInfo != nil {
		parts = append(parts, recordPart{isRest: true, source: p.newPartSource(sourceInfo.valueType, true /*absent*/), target: partTarget{targetInfo.valueType, true}})
	}
	return parts, true
}

// fitsByProperty reports whether every value of a record type fits some member of a union, because one property such as
// `kind` decides which one.
func (p *conversionPlanner) fitsByProperty(source *Type, target *Type, relate func(source *Type, target *Type) fitRelation) bool {
	if p.isGeneric(source) || p.kindOf(source) != valueKindRecord {
		return false
	}
	return core.Some(p.c.getPropertiesOfType(source), func(prop *ast.Symbol) bool {
		whole, _ := p.getSourceProperty(source, prop.Name())
		var values []partSource
		for _, t := range whole.t.Distributed() {
			if t.flags&TypeFlagsNever == 0 {
				values = append(values, partSource{t: t})
			}
		}
		if whole.maybeUndefined() {
			values = append(values, partSource{t: p.c.neverType, absent: whole.absent, hasUndefined: whole.hasUndefined})
		}
		return len(values) > 1 && core.Every(values, func(value partSource) bool {
			return someType(target, func(t *Type) bool {
				if p.isGeneric(t) || p.kindOf(t) != valueKindRecord {
					return false
				}
				parts, ok := p.getRecordParts(source, t)
				return ok && core.Every(parts, func(part recordPart) bool {
					if part.name == prop.Name() && !part.isRest {
						part.source = value
					}
					return part.relate(p, relate).always
				})
			})
		})
	})
}

// getTargetNames returns the properties that the target declares, and those that some of the given types declare and the
// target only by its index signature.
func (p *conversionPlanner) getTargetNames(sources []*Type, target *Type) []string {
	c := p.c
	var names []string
	for _, prop := range c.getPropertiesOfType(target) {
		names = append(names, prop.Name())
	}
	for _, source := range sources {
		for _, prop := range c.getPropertiesOfType(source) {
			if name := prop.Name(); c.getApplicableIndexInfoForName(target, name) != nil {
				names = core.AppendIfUnique(names, name)
			}
		}
	}
	return names
}

func (p *conversionPlanner) getFixedLength(types ...*Type) int {
	fixedLength := 0
	for _, t := range types {
		if isTupleType(t) {
			fixedLength = max(fixedLength, t.TargetTupleType().fixedLength)
		}
	}
	return fixedLength
}

// removeFitting returns the types of the values that are left when those that fit the target are taken away. A record or
// array is split if only one of its properties or elements, or only its length, decides. Otherwise it stays whole. The
// source isn't a union.
func (p *conversionPlanner) removeFitting(source *Type, target *Type) []*Type {
	types := []*Type{source}
	for _, t := range target.Distributed() {
		var left []*Type
		for _, source := range types {
			left = append(left, p.removeFittingMember(source, t, 0)...)
		}
		types = left
	}
	return types
}

func (p *conversionPlanner) removeFittingMember(source *Type, target *Type, depth int) []*Type {
	c := p.c
	relation := p.relateFit(source, target)
	unchanged := []*Type{source}
	switch {
	case relation.never:
		return unchanged
	case relation.always:
		return nil
	case depth > 5 || isPrimitiveConversionType(source) || p.mayMentionLabels(source):
		// The labels of functions depend on the declared type.
		return unchanged
	}
	pair := fitPair{source, target}
	if left, ok := c.fitRemainders[pair]; ok {
		return left
	}
	left := unchanged
	switch p.kindOf(source) {
	case valueKindArray:
		left = p.splitArray(source, target, depth)
	case valueKindRecord:
		left = p.splitRecord(source, target, depth)
	}
	if depth == 0 {
		if c.fitRemainders == nil {
			c.fitRemainders = make(map[fitPair][]*Type)
		}
		c.fitRemainders[pair] = left
	}
	return left
}

// removeFittingPart is removeFitting for a part of a value. It returns nil if nothing changes.
func (p *conversionPlanner) removeFittingPart(source partSource, target partTarget, depth int) *partSource {
	left := source
	if source.maybeUndefined() && p.maybeUndefined(target) {
		left.absent, left.hasUndefined = false, false
	}
	var types []*Type
	for _, t := range source.t.Distributed() {
		parts := []*Type{t}
		for _, member := range target.t.Distributed() {
			var rest []*Type
			for _, part := range parts {
				rest = append(rest, p.removeFittingMember(part, member, depth+1)...)
			}
			parts = rest
		}
		types = append(types, parts...)
	}
	if !slices.Equal(types, source.t.Distributed()) {
		left.t = p.c.getUnionType(types)
	}
	if left == source {
		return nil
	}
	return &left
}

func (p *conversionPlanner) splitRecord(source *Type, target *Type, depth int) []*Type {
	c := p.c
	unchanged := []*Type{source}
	parts, ok := p.getRecordParts(source, target)
	if !ok {
		return unchanged
	}
	// The only property that decides.
	var changed *ast.Symbol
	var left *partSource
	for _, part := range parts {
		if part.relate(p, p.relateFit).always {
			continue
		}
		if changed != nil || part.isRest || isLateBoundName(part.name) {
			return unchanged
		}
		if changed = c.getPropertyOfType(source, part.name); changed == nil {
			return unchanged
		}
		if left = p.removeFittingPart(part.source, part.target, depth); left == nil {
			return unchanged
		}
	}
	if changed == nil {
		return unchanged
	}
	members := ast.NewSymbolTable()
	for _, prop := range c.getPropertiesOfType(source) {
		if prop != changed {
			members.Set(prop.Name(), prop)
			continue
		}
		t := left.t
		if left.hasUndefined {
			t = c.getUnionType([]*Type{t, c.undefinedType})
		}
		if t.flags&TypeFlagsNever != 0 {
			// The property is always missing.
			if !left.absent {
				return nil
			}
			continue
		}
		flags := ast.SymbolFlagsProperty
		if left.absent {
			flags |= ast.SymbolFlagsOptional
			t = c.addOptionalityEx(t, true /*isProperty*/, true /*isOptional*/)
		}
		symbol := c.newSymbolEx(flags, prop.Name(), prop.CheckFlags()&ast.CheckFlagsReadonly)
		symbol.SetDeclarations(prop.Declarations())
		symbol.SetParent(prop.Parent())
		symbol.SetValueDeclaration(prop.ValueDeclaration())
		links := c.valueSymbolLinks.Get(symbol)
		links.resolvedType = t
		links.target = prop
		members.Set(prop.Name(), symbol)
	}
	return []*Type{c.newAnonymousType(nil, members, nil, nil, c.getIndexInfosOfType(source))}
}

func (p *conversionPlanner) splitArray(source *Type, target *Type, depth int) []*Type {
	unchanged := []*Type{source}
	minSource, maxSource, okSource := p.getLengths(source)
	minTarget, maxTarget, okTarget := p.getLengths(target)
	if !okSource || !okTarget {
		return unchanged
	}
	lengthDecides := minSource < minTarget || maxSource > maxTarget
	maxLength := min(maxSource, maxTarget)
	fixedLength := p.getFixedLength(source, target)
	changed := -1
	var left *partSource
	for i := range min(fixedLength, maxLength) {
		sourceElement, targetElement := p.getElementTypeAt(source, i), p.getElementTypeAt(target, i)
		if p.relateFit(sourceElement, targetElement).always {
			continue
		}
		if lengthDecides || changed >= 0 || i >= p.getFixedLength(source) {
			return unchanged
		}
		changed = i
		if left = p.removeFittingPart(p.newPartSource(sourceElement, false /*absent*/), partTarget{t: targetElement}, depth); left == nil {
			return unchanged
		}
	}
	if maxLength == math.MaxInt && !p.relateFit(p.getElementTypeAt(source, fixedLength), p.getElementTypeAt(target, fixedLength)).always {
		return unchanged
	}
	if changed >= 0 {
		t := left.t
		if left.hasUndefined {
			t = p.c.getUnionType([]*Type{t, p.c.undefinedType})
		}
		if t.flags&TypeFlagsNever != 0 {
			return nil
		}
		// An array without this element fits.
		return []*Type{p.newTuple(source, max(minSource, changed+1), maxSource, changed, t)}
	}
	var types []*Type
	if minSource < minTarget {
		types = append(types, p.newTuple(source, minSource, minTarget-1, -1, nil))
	}
	if maxSource > maxTarget {
		types = append(types, p.newTuple(source, maxTarget+1, maxSource, -1, nil))
	}
	return types
}

// newTuple returns the type of the values of an array type that have certain lengths. The element at the index `changed`
// has another type.
func (p *conversionPlanner) newTuple(source *Type, minLength int, maxLength int, changed int, changedType *Type) *Type {
	c := p.c
	fixedLength := maxLength
	if maxLength == math.MaxInt {
		fixedLength = max(minLength, p.getFixedLength(source))
	}
	var types []*Type
	var infos []TupleElementInfo
	for i := range fixedLength {
		t := core.IfElse(i == changed, changedType, p.getElementTypeAt(source, i))
		flags := ElementFlagsRequired
		if i >= minLength {
			flags = ElementFlagsOptional
			t = c.addOptionalityEx(t, true /*isProperty*/, true /*isOptional*/)
		}
		types = append(types, t)
		infos = append(infos, TupleElementInfo{flags: flags})
	}
	if maxLength == math.MaxInt {
		types = append(types, p.getElementTypeAt(source, fixedLength))
		infos = append(infos, TupleElementInfo{flags: ElementFlagsRest})
	}
	return c.createTupleTypeEx(types, infos, false /*readonly*/)
}

// A fitSource is a type that a tested value can have, and the union that decides about the labels of its functions.
type fitSource struct {
	t     *Type
	union *Type
}

type fitResult int32

const (
	fitResultNever fitResult = iota
	fitResultAlways
	fitResultTest
	fitResultUnsupported
)

type fitTest struct {
	result fitResult
	test   *printer.ConversionTest
	// The function for a recursive type.
	function *printer.ConversionTest
	active   bool
	called   bool
}

// testFit returns a test for the values of several types that fit the target.
func (p *conversionPlanner) testFit(sources []fitSource, target *Type) (*printer.ConversionTest, fitResult) {
	var members []fitSource
	relation := fitRelation{always: true, never: true}
	for _, source := range sources {
		for _, t := range source.t.Distributed() {
			if t.flags&TypeFlagsNever != 0 {
				continue
			}
			member := fitSource{t: t, union: p.getLabelledUnion(t, source.union)}
			if !slices.Contains(members, member) {
				members = append(members, member)
				r := p.relateFit(t, target)
				relation.always = relation.always && r.always
				relation.never = relation.never && r.never
			}
		}
	}
	switch {
	case relation.never:
		return nil, fitResultNever
	case relation.always:
		return nil, fitResultAlways
	case target.flags&TypeFlagsUnion != 0:
		var tests []*printer.ConversionTest
		hasBoolean := core.CountWhere(target.Types(), func(t *Type) bool { return t.flags&TypeFlagsBooleanLiteral != 0 }) > 1
		for _, t := range target.Types() {
			if hasBoolean && t.flags&TypeFlagsBooleanLiteral != 0 {
				if core.Some(members, func(member fitSource) bool { return member.t.flags&TypeFlagsBooleanLiteral != 0 }) {
					tests = appendConversionTest(tests, &printer.ConversionTest{Kind: printer.ConversionTestKindTypeof, Text: "boolean"})
				}
				continue
			}
			test, result := p.testFit(members, t)
			switch result {
			case fitResultNever:
				continue
			case fitResultTest:
				tests = appendConversionTest(tests, test)
			default:
				return nil, result
			}
		}
		if len(tests) == 0 {
			return nil, fitResultNever
		}
		return combineConversionTests(printer.ConversionTestKindAny, tests), fitResultTest
	case core.Some(members, func(member fitSource) bool { return p.isGeneric(member.t) }):
		return nil, fitResultUnsupported
	}
	if isPrimitiveConversionType(target) {
		return p.testPrimitiveFit(members, target)
	}

	key := p.getFitKey(members, target)
	entry := p.c.fitTests[key]
	if entry == nil {
		if p.depth >= maxConversionDepth {
			return nil, fitResultUnsupported
		}
		if p.c.fitTests == nil {
			p.c.fitTests = make(map[string]*fitTest)
		}
		entry = &fitTest{active: true, function: &printer.ConversionTest{Kind: printer.ConversionTestKindFunction}}
		p.c.fitTests[key] = entry
		p.depth++
		entry.test, entry.result = p.testDataFit(members, target)
		p.depth--
		entry.active = false
		if entry.called && entry.result == fitResultTest {
			entry.function.Operands = []*printer.ConversionTest{entry.test}
			entry.test = entry.function
		}
	}
	if entry.active {
		entry.called = true
		return entry.function, fitResultTest
	}
	return entry.test, entry.result
}

func (p *conversionPlanner) getFitKey(sources []fitSource, target *Type) string {
	var key strings.Builder
	fmt.Fprintf(&key, "%d", target.id)
	for _, source := range sources {
		fmt.Fprintf(&key, ",%d:%d", source.t.id, source.union.id)
	}
	return key.String()
}

// testKind returns a test for the values of a kind, or nil if all values have it.
func (p *conversionPlanner) testKind(kind string, sources []fitSource) (*printer.ConversionTest, bool) {
	var others []string
	for _, source := range sources {
		other := p.typeofKind(source.t)
		if other == "" {
			return nil, false
		}
		if other != kind {
			others = core.AppendIfUnique(others, other)
		}
	}
	if len(others) == 0 {
		return nil, true
	}
	switch kind {
	case "null":
		return &printer.ConversionTest{Kind: printer.ConversionTestKindNull}, true
	case "undefined":
		return &printer.ConversionTest{Kind: printer.ConversionTestKindUndefined}, true
	case "array":
		return &printer.ConversionTest{Kind: printer.ConversionTestKindArray}, true
	case "object":
		var tests []*printer.ConversionTest
		if core.Some(others, func(other string) bool { return other != "null" && other != "array" }) {
			tests = append(tests, &printer.ConversionTest{Kind: printer.ConversionTestKindTypeof, Text: kind})
		}
		if slices.Contains(others, "null") {
			tests = append(tests, &printer.ConversionTest{Kind: printer.ConversionTestKindNotNull})
		}
		if slices.Contains(others, "array") {
			tests = append(tests, &printer.ConversionTest{Kind: printer.ConversionTestKindNotArray})
		}
		return combineConversionTests(printer.ConversionTestKindAll, tests), true
	}
	return &printer.ConversionTest{Kind: printer.ConversionTestKindTypeof, Text: kind}, true
}

func (p *conversionPlanner) testPrimitiveFit(sources []fitSource, target *Type) (*printer.ConversionTest, fitResult) {
	kind := p.typeofKind(target)
	isLiteral := target.flags&TypeFlagsLiteral != 0 && target.AsLiteralType().value != nil
	hasKind, needsValue := false, false
	var tests []*printer.ConversionTest
	for _, source := range sources {
		relation := p.relateFit(source.t, target)
		switch {
		case relation.never:
			needsValue = needsValue || p.typeofKind(source.t) == kind
		case p.typeofKind(source.t) != kind:
			// A `bigint` literal that becomes a `double`.
			if source.t.flags&TypeFlagsLiteral == 0 || source.t.AsLiteralType().value == nil {
				return nil, fitResultUnsupported
			}
			tests = appendConversionTest(tests, &printer.ConversionTest{Kind: printer.ConversionTestKindEquals, Value: source.t.AsLiteralType().value})
		default:
			hasKind = true
			needsValue = needsValue || !relation.always
		}
	}
	if hasKind && isLiteral {
		tests = appendConversionTest(tests, &printer.ConversionTest{Kind: printer.ConversionTestKindEquals, Value: target.AsLiteralType().value})
	} else if hasKind {
		test, ok := p.testKind(kind, sources)
		if !ok || test == nil || needsValue {
			return nil, fitResultUnsupported
		}
		tests = appendConversionTest(tests, test)
	}
	return combineConversionTests(printer.ConversionTestKindAny, tests), fitResultTest
}

// testDataFit is testFit for a target that is a record, array or function.
func (p *conversionPlanner) testDataFit(sources []fitSource, target *Type) (*printer.ConversionTest, fitResult) {
	kind := p.typeofKind(target)
	kindTest, ok := p.testKind(kind, sources)
	if !ok || kind == "" || target.flags&TypeFlagsNonPrimitive != 0 {
		return nil, fitResultUnsupported
	}
	sources = core.Filter(sources, func(source fitSource) bool { return p.typeofKind(source.t) == kind })
	var tests []*printer.ConversionTest
	var result fitResult
	switch kind {
	case "object":
		tests, result = p.testRecordFit(sources, target)
	case "array":
		tests, result = p.testArrayFit(sources, target)
	default:
		tests, result = p.testFunctionFit(sources, target)
	}
	if result == fitResultNever || result == fitResultUnsupported {
		return nil, result
	}
	if kindTest != nil {
		if kindTest.Kind == printer.ConversionTestKindAll {
			tests = append(slices.Clone(kindTest.Operands), tests...)
		} else {
			tests = append([]*printer.ConversionTest{kindTest}, tests...)
		}
	}
	if len(tests) == 0 {
		return nil, fitResultAlways
	}
	return combineConversionTests(printer.ConversionTestKindAll, tests), fitResultTest
}

// testFunctionFit tests the label of a function, because JavaScript can't see its type.
func (p *conversionPlanner) testFunctionFit(sources []fitSource, target *Type) ([]*printer.ConversionTest, fitResult) {
	var fitting, others []*Type
	for _, source := range sources {
		if source.union != sources[0].union && core.Some(sources, func(other fitSource) bool { return p.relateFit(other.t, target) != p.relateFit(source.t, target) }) {
			return nil, fitResultUnsupported
		}
		if p.relateFit(source.t, target).always {
			fitting = append(fitting, source.t)
		} else {
			others = append(others, source.t)
		}
	}
	switch {
	case len(fitting) == 0:
		return nil, fitResultNever
	case len(others) == 0:
		return nil, fitResultAlways
	}
	test, ok := p.getMemberTest(fitting, others, sources[0].union, 0)
	if !ok || test == nil {
		return nil, fitResultUnsupported
	}
	return []*printer.ConversionTest{test}, fitResultTest
}

// Every object inherits these from JavaScript, so reading them doesn't show that they are missing.
var inheritedNames = []string{
	"constructor", "hasOwnProperty", "isPrototypeOf", "propertyIsEnumerable", "toLocaleString", "toString", "valueOf",
	"__proto__", "__defineGetter__", "__defineSetter__", "__lookupGetter__", "__lookupSetter__",
}

func knownTest(test *printer.ConversionTest) *printer.ConversionTest {
	return &printer.ConversionTest{Kind: printer.ConversionTestKindKnown, Operands: []*printer.ConversionTest{test}}
}

// testPartFit is testFit for a part of a value, where a missing part is the same as `undefined`.
func (p *conversionPlanner) testPartFit(sources []fitSource, maybeUndefined bool, target partTarget) (*printer.ConversionTest, fitResult) {
	t := target.t
	if maybeUndefined {
		sources = append([]fitSource{{t: p.c.undefinedType, union: p.c.undefinedType}}, sources...)
		if p.maybeUndefined(target) && !p.acceptsUndefined(t) {
			t = p.c.getUnionType([]*Type{t, p.c.undefinedType})
		}
	}
	return p.testFit(sources, t)
}

func (p *conversionPlanner) testRecordFit(sources []fitSource, target *Type) ([]*printer.ConversionTest, fitResult) {
	targetInfo, ok := p.getIndexInfoOfDictionary(target)
	if !ok {
		return nil, fitResultUnsupported
	}
	types := core.Map(sources, func(source fitSource) *Type { return source.t })
	names := p.getTargetNames(types, target)
	var tests []*printer.ConversionTest
	for _, name := range names {
		if isLateBoundName(name) {
			return nil, fitResultUnsupported
		}
		var parts []fitSource
		absent, maybeUndefined := false, false
		for _, source := range sources {
			part, declared := p.getSourceProperty(source.t, name)
			absent = absent || part.absent
			maybeUndefined = maybeUndefined || part.maybeUndefined()
			if declared {
				parts = append(parts, fitSource{part.t, p.getPartUnion(source.t, source.union, propertyKey(name))})
			}
		}
		targetPart := *p.getTargetProperty(target, name)
		test, result := p.testPartFit(parts, maybeUndefined, targetPart)
		switch result {
		case fitResultAlways:
			continue
		case fitResultNever, fitResultUnsupported:
			return nil, result
		}
		test = propertyTest(name, knownTest(test))
		if absent && slices.Contains(inheritedNames, name) {
			if p.maybeUndefined(targetPart) {
				isMissing := &printer.ConversionTest{Kind: printer.ConversionTestKindHasNot, Text: name}
				test = &printer.ConversionTest{Kind: printer.ConversionTestKindAny, Operands: []*printer.ConversionTest{isMissing, test}}
			} else {
				tests = append(tests, &printer.ConversionTest{Kind: printer.ConversionTestKindHas, Text: name})
			}
		}
		tests = append(tests, test)
	}
	if targetInfo == nil {
		return tests, fitResultTest
	}
	var parts []fitSource
	for _, source := range sources {
		info, ok := p.getIndexInfoOfDictionary(source.t)
		if !ok || info != nil && info.keyType != targetInfo.keyType {
			return nil, fitResultUnsupported
		}
		if info != nil {
			parts = append(parts, fitSource{p.newPartSource(info.valueType, true /*absent*/).t, p.getPartUnion(source.t, source.union, partKey{isRest: true})})
		}
	}
	if len(parts) == 0 {
		return tests, fitResultTest
	}
	hasUndefined := core.Some(sources, func(source fitSource) bool {
		info, _ := p.getIndexInfoOfDictionary(source.t)
		return info != nil && p.acceptsUndefined(info.valueType)
	})
	test, result := p.testPartFit(parts, hasUndefined, partTarget{targetInfo.valueType, true})
	switch result {
	case fitResultUnsupported:
		return nil, result
	case fitResultNever:
		tests = append(tests, &printer.ConversionTest{Kind: printer.ConversionTestKindEveryOther, Names: names})
	case fitResultTest:
		tests = append(tests, &printer.ConversionTest{Kind: printer.ConversionTestKindEveryOther, Names: names, Operands: []*printer.ConversionTest{knownTest(test)}})
	}
	return tests, fitResultTest
}

func (p *conversionPlanner) testArrayFit(sources []fitSource, target *Type) ([]*printer.ConversionTest, fitResult) {
	minTarget, maxTarget, ok := p.getLengths(target)
	if !ok {
		return nil, fitResultUnsupported
	}
	minSource, maxSource := math.MaxInt, 0
	fixedLength := p.getFixedLength(target)
	for _, source := range sources {
		minLength, maxLength, ok := p.getLengths(source.t)
		if !ok {
			return nil, fitResultUnsupported
		}
		minSource, maxSource = min(minSource, minLength), max(maxSource, maxLength)
		fixedLength = max(fixedLength, p.getFixedLength(source.t))
	}
	// Tests the elements at an index, or all from there on.
	testElement := func(index int) (*printer.ConversionTest, fitResult) {
		var parts []fitSource
		for _, source := range sources {
			if _, maxLength, _ := p.getLengths(source.t); maxLength > index {
				parts = append(parts, fitSource{p.getElementTypeAt(source.t, index), p.getPartUnion(source.t, source.union, elementKey(index))})
			}
		}
		return p.testFit(parts, p.getElementTypeAt(target, index))
	}
	var tests []*printer.ConversionTest
	maxLength := min(maxSource, maxTarget)
	for i := range min(fixedLength, maxLength) {
		if i >= maxLength {
			break
		}
		test, result := testElement(i)
		switch result {
		case fitResultUnsupported:
			return nil, result
		case fitResultNever:
			if i < minTarget {
				return nil, result
			}
			// Only shorter arrays fit.
			maxTarget, maxLength = i, i
		case fitResultTest:
			test = propertyTest(strconv.Itoa(i), knownTest(test))
			if i >= max(minSource, minTarget) {
				isMissing := &printer.ConversionTest{Kind: printer.ConversionTestKindNotLonger, Length: i}
				test = &printer.ConversionTest{Kind: printer.ConversionTestKindAny, Operands: []*printer.ConversionTest{isMissing, test}}
			}
			tests = append(tests, test)
		}
	}
	if maxLength == math.MaxInt {
		test, result := testElement(fixedLength)
		switch result {
		case fitResultUnsupported:
			return nil, result
		case fitResultNever:
			maxTarget = fixedLength
		case fitResultTest:
			tests = append(tests, &printer.ConversionTest{Kind: printer.ConversionTestKindEvery, Length: fixedLength, Operands: []*printer.ConversionTest{knownTest(test)}})
		}
	}
	var lengths []*printer.ConversionTest
	if minSource < minTarget {
		lengths = append(lengths, &printer.ConversionTest{Kind: printer.ConversionTestKindLonger, Length: minTarget - 1})
	}
	if maxSource > maxTarget {
		lengths = append(lengths, &printer.ConversionTest{Kind: printer.ConversionTestKindNotLonger, Length: maxTarget})
	}
	return append(lengths, tests...), fitResultTest
}

// getFitPlan plans the conversion of a value that fits the target. Its functions have the labels of sourceUnion.
func (p *conversionPlanner) getFitPlan(source *Type, target *Type, sourceUnion *Type) *conversionPlan {
	plan := p.buildFit(source, target, sourceUnion, target)
	p.finish()
	if !isNeeded(plan) {
		return nil
	}
	return plan
}

// buildFit is buildIn for the values that fit the target. The types choose the member of the target if they can, and
// otherwise it is the first one that the value fits.
func (p *conversionPlanner) buildFit(source *Type, target *Type, sourceUnion *Type, targetUnion *Type) *conversionPlan {
	return p.buildMemberFit(source, source, target, sourceUnion, targetUnion)
}

// buildMemberFit is buildFit for a member of the type of the tested value. The tests are the same for all members, so that
// members with the same conversions don't have to be told apart.
func (p *conversionPlanner) buildMemberFit(source *Type, tested *Type, target *Type, sourceUnion *Type, targetUnion *Type) *conversionPlan {
	source, target = p.normalize(source), p.normalize(target)
	members := core.Filter(source.Distributed(), func(t *Type) bool { return !p.relateFit(t, target).never })
	key := conversionPlanKey{source: source, target: target, sourceUnion: p.getLabelledUnion(source, sourceUnion), targetUnion: p.getLabelledUnion(target, targetUnion), tested: p.getLabelledUnion(tested, sourceUnion)}
	switch {
	case len(members) == 0 || target.flags&TypeFlagsAnyOrUnknown != 0:
		return nil
	case len(members) > 1:
		return p.plan(key, func(plan *conversionPlan) {
			plan.kind = conversionPlanKindUnion
			plan.members = members
			plan.elements = core.Map(members, func(member *Type) *conversionPlan {
				return p.buildMemberFit(member, source, target, key.sourceUnion, key.targetUnion)
			})
		})
	case source != members[0]:
		return p.buildMemberFit(members[0], source, target, key.sourceUnion, key.targetUnion)
	case isPrimitiveConversionType(source):
		if p.relateFit(source, target).always {
			return p.buildIn(source, target, sourceUnion, targetUnion, false /*open*/)
		}
		// A literal of the target, which has the same value.
		return nil
	case (p.kindOf(source) == valueKindFunction || p.mentionsTypeParameter(source) || p.mentionsTypeParameter(target)) && p.convertsTo(source, target):
		return p.buildIn(source, target, sourceUnion, targetUnion, false /*open*/)
	}
	var targets []*Type
	for _, t := range target.Distributed() {
		relation := p.relateFit(source, t)
		if !relation.never {
			targets = append(targets, t)
		}
		if relation.always {
			// The types choose this member.
			targets = []*Type{t}
			break
		}
	}
	if len(targets) == 1 && targets[0] != target {
		return p.buildMemberFit(source, tested, targets[0], key.sourceUnion, key.targetUnion)
	}
	return p.plan(key, func(plan *conversionPlan) {
		if len(targets) > 1 {
			plan.kind = conversionPlanKindFirstFit
			plan.members = targets
			plan.elements = core.Map(targets, func(t *Type) *conversionPlan {
				return p.buildMemberFit(source, tested, t, key.sourceUnion, key.targetUnion)
			})
			return
		}
		switch p.kindOf(source) {
		case valueKindRecord:
			p.fillFittingRecord(plan)
		case valueKindArray:
			p.fillFittingArray(plan)
		default:
			plan.fail(diagnostics.Converting_type_0_to_type_1_is_not_supported_yet)
		}
	})
}

// buildFittingPart plans the conversion of a part that fits its type.
func (p *conversionPlanner) buildFittingPart(plan *conversionPlan, key partKey, source *Type, target *Type) *conversionPlan {
	return p.buildFit(source, target, p.getPartUnion(plan.source, plan.sourceUnion, key), p.getPartUnion(plan.target, plan.targetUnion, key))
}

func (p *conversionPlanner) fillFittingRecord(plan *conversionPlan) {
	c := p.c
	source, target := plan.source, plan.target
	sourceInfo, okSource := p.getIndexInfoOfDictionary(source)
	targetInfo, okTarget := p.getIndexInfoOfDictionary(target)
	if !okSource || !okTarget {
		plan.fail(diagnostics.Converting_type_0_to_type_1_is_not_supported_yet)
		return
	}
	plan.kind = core.IfElse(targetInfo == nil, conversionPlanKindRecord, conversionPlanKindDictionary)
	names := p.getTargetNames([]*Type{source}, target)
	keepsUndefined := false
	convert := func(key partKey, part partSource, targetPart partTarget) *conversionPlan {
		t := part.t
		if p.acceptsUndefined(targetPart.t) && (part.hasUndefined || part.absent && !targetPart.optional) {
			t = c.getUnionType([]*Type{t, c.undefinedType})
		}
		keepsUndefined = keepsUndefined || part.hasUndefined && p.acceptsUndefined(targetPart.t)
		return p.buildFittingPart(plan, key, t, targetPart.t)
	}
	for _, name := range names {
		part, declared := p.getSourceProperty(source, name)
		targetPart := *p.getTargetProperty(target, name)
		property := conversionPlanProperty{name: name}
		if targetPart.optional {
			if !declared {
				continue
			}
			property.optional = part.absent
			property.omitsUndefined = part.hasUndefined && !p.acceptsUndefined(targetPart.t)
			plan.drops = plan.drops || property.omitsUndefined
		} else if part.absent && p.acceptsUndefined(targetPart.t) {
			// The result has the property, with the value `undefined`.
			if targetInfo != nil || slices.Contains(inheritedNames, name) {
				plan.fail(diagnostics.Converting_type_0_to_type_1_is_not_supported_yet)
				return
			}
			plan.drops = true
		}
		property.plan = convert(propertyKey(name), part, targetPart)
		plan.properties = append(plan.properties, property)
	}
	if targetInfo == nil {
		// Undeclared properties are dropped.
		plan.drops = plan.drops || sourceInfo != nil ||
			core.Some(c.getPropertiesOfType(source), func(prop *ast.Symbol) bool { return c.getPropertyOfType(target, prop.Name()) == nil })
		return
	}
	plan.omitsUndefined = core.Some(plan.properties, func(property conversionPlanProperty) bool { return property.omitsUndefined })
	if sourceInfo != nil {
		part := p.newPartSource(sourceInfo.valueType, true /*absent*/)
		plan.rest = convert(partKey{isRest: true}, part, partTarget{targetInfo.valueType, true})
		plan.omitsUndefined = plan.omitsUndefined || part.hasUndefined && !p.acceptsUndefined(targetInfo.valueType)
	}
	plan.drops = plan.drops || plan.omitsUndefined
	if plan.omitsUndefined && keepsUndefined || core.Some(c.getPropertiesOfType(source), func(prop *ast.Symbol) bool { return p.getTargetProperty(target, prop.Name()) == nil }) {
		// A dictionary is copied with all its properties.
		plan.fail(diagnostics.Converting_type_0_to_type_1_is_not_supported_yet)
	}
}

func (p *conversionPlanner) fillFittingArray(plan *conversionPlan) {
	plan.kind = conversionPlanKindArray
	_, maxSource, okSource := p.getLengths(plan.source)
	_, maxTarget, okTarget := p.getLengths(plan.target)
	if !okSource || !okTarget {
		plan.fail(diagnostics.Converting_type_0_to_type_1_is_not_supported_yet)
		return
	}
	convert := func(index int) *conversionPlan {
		return p.buildFittingPart(plan, elementKey(index), p.getElementTypeAt(plan.source, index), p.getElementTypeAt(plan.target, index))
	}
	fixedLength, maxLength := p.getFixedLength(plan.source, plan.target), min(maxSource, maxTarget)
	for i := range min(fixedLength, maxLength) {
		plan.elements = append(plan.elements, convert(i))
	}
	if maxLength == math.MaxInt {
		plan.rest = convert(fixedLength)
	}
}

// getFitCases returns the members of the target that a value can fit, of which the first one decides.
func (p *conversionPlanner) getFitCases(plan *conversionPlan) ([]*conversionPlanCase, bool) {
	var cases []*conversionPlanCase
	for i, t := range plan.members {
		cases = append(cases, &conversionPlanCase{types: []*Type{t}, plan: skipChoices(plan.elements[i])})
	}
	// The last case needs no test, and neither do those before it with the same conversion.
	for len(cases) > 1 && isSameConversion(cases[len(cases)-1].plan, cases[len(cases)-2].plan, make(map[[2]*conversionPlan]bool)) {
		cases = cases[:len(cases)-1]
	}
	for _, fitCase := range cases[:len(cases)-1] {
		test, result := p.testFit([]fitSource{{plan.tested, plan.sourceUnion}}, fitCase.types[0])
		if result != fitResultTest {
			return nil, false
		}
		fitCase.test = test
	}
	return cases, true
}

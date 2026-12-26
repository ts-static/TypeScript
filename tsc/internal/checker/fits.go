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
// The type of a value can depend on a type parameter. Its contents decide nevertheless, unless the handler's type contains
// functions or a type parameter itself.

type fitPair struct {
	source *Type
	target *Type
	// The value can have properties that the source doesn't declare, because it was reached through the constraint of a type
	// parameter.
	open bool
}

// If neither is set, only some values fit, or it isn't known.
type fitRelation struct {
	always bool
	never  bool
}

// A partSource says which values a part of a record or array can have.
type partSource struct {
	t *Type // Without `undefined`. It is `never` if there is no other value.
	// The part can be missing, or be `undefined`.
	absent       bool
	hasUndefined bool
	// The type depends on a type parameter, for which the type argument can contain `undefined`.
	argumentUndefined bool
}

// A partTarget is the type that a part of a value has to fit. An optional part also accepts `undefined`, and is left out then.
type partTarget struct {
	t        *Type
	optional bool
}

// omitsUndefined reports whether a part has to be left out if it is `undefined`.
func (p *conversionPlanner) omitsUndefined(source partSource, target partTarget) bool {
	return target.optional && (source.hasUndefined || source.argumentUndefined) && !p.acceptsUndefined(target.t)
}

func (p *conversionPlanner) acceptsUndefined(t *Type) bool {
	return p.c.acceptsUndefined(t)
}

func (p *conversionPlanner) maybeUndefined(target partTarget) bool {
	return target.optional || p.acceptsUndefined(target.t)
}

func (p *conversionPlanner) newPartSource(t *Type, absent bool) partSource {
	if isUnknownType(t) {
		return partSource{t: t, absent: absent, hasUndefined: true}
	}
	defined := p.c.filterType(t, func(t *Type) bool { return t.flags&TypeFlagsVoidLike == 0 })
	return partSource{t: defined, absent: absent, hasUndefined: defined != t, argumentUndefined: p.argumentMayBeUndefined(defined)}
}

// argumentMayBeUndefined reports whether a type contains a type parameter that can stand for `undefined`.
func (p *conversionPlanner) argumentMayBeUndefined(t *Type) bool {
	return someType(t, func(t *Type) bool {
		return p.isGeneric(t) && core.Some(p.getOpenTypes(t), p.acceptsUndefined)
	})
}

// getSourceProperty returns the values that a property can have, and whether the type declares it.
func (p *conversionPlanner) getSourceProperty(t *Type, name string, open bool) (partSource, bool) {
	target := p.getTargetProperty(t, name)
	if target == nil && (open || isUnknownType(t)) {
		return partSource{t: p.c.unknownType, absent: true, hasUndefined: true}, true
	}
	if target == nil {
		return partSource{t: p.c.neverType, absent: true}, false
	}
	return p.newPartSource(target.t, target.optional), true
}

// getSourceIndexInfo returns the index signature for the properties that a type doesn't mention by name. A value of which
// only the constraint is known can have any.
func (p *conversionPlanner) getSourceIndexInfo(t *Type, open bool) (*IndexInfo, bool) {
	info, ok := p.getIndexInfoOfDictionary(t)
	if ok && info == nil && (open || isUnknownType(t)) {
		info = p.c.newIndexInfo(p.c.stringType, p.c.unknownType, false /*isReadonly*/, nil, nil)
	}
	return info, ok
}

func (p *conversionPlanner) getSourceElement(t *Type, index int) *Type {
	if isUnknownType(t) {
		return t
	}
	return p.getElementTypeAt(t, index)
}

// getFitUnion returns the union that decides about the labels in a part of a value.
func (p *conversionPlanner) getFitUnion(source fitSource, part *Type, key partKey) *Type {
	if isUnknownType(source.t) || isUnknownType(part) {
		return part
	}
	if union := p.getPartUnion(source.t, source.union, key); union != nil {
		return union
	}
	return part
}

func isUnknownType(t *Type) bool {
	return t.flags&TypeFlagsAnyOrUnknown != 0
}

// getOpenTypes returns the types that a value of a generic type can have according to its constraint. The value can also have
// properties that they don't declare. If nothing is known, the only type is `unknown`.
func (p *conversionPlanner) getOpenTypes(t *Type) []*Type {
	types := p.constraintOf(t).Distributed()
	if core.Some(types, func(t *Type) bool { return p.isGeneric(t) || p.isOpenEnded(t) }) {
		return []*Type{p.c.unknownType}
	}
	return types
}

// isOpenEnded reports whether a constraint says nothing about the kind of a value. A written `{}` accepts only records and
// dictionaries.
func (p *conversionPlanner) isOpenEnded(t *Type) bool {
	return t.flags&(TypeFlagsAnyOrUnknown|TypeFlagsNonPrimitive) != 0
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
	return p.relateOpenFit(source, target, false /*open*/)
}

// relateOpenFit is relateFit for a value that can have undeclared properties if open is set.
func (p *conversionPlanner) relateOpenFit(source *Type, target *Type, open bool) fitRelation {
	c := p.c
	if relation, ok := c.fitRelations[fitPair{source, target, open}]; ok {
		return relation
	}
	// Values are finite, so a recursive type may rely on the result for the values inside of it. The largest solution is
	// therefore the right one.
	relations := make(map[fitPair]fitRelation)
	depths := make(map[fitPair]int)
	var pairs []fitPair
	depth := 0
	isCut := false
	failures := make(map[declarationPair]int)
	relate := func(source *Type, target *Type, open bool) fitRelation {
		pair := fitPair{source, target, open}
		if relation, ok := c.fitRelations[pair]; ok {
			return relation
		}
		relation, ok := relations[pair]
		if !ok {
			if depth > maxConversionDepth || len(pairs) >= maxConversionPlans {
				// The types may grow without end, so nothing is known.
				isCut = true
				return fitRelation{}
			}
			depths[pair] = depth
			if !open && p.fitsByConversion(source, target, failures) {
				relation = fitRelation{always: true}
				relations[pair] = relation
				return relation
			}
			relation = fitRelation{always: true, never: true}
			relations[pair] = relation
			pairs = append(pairs, pair)
		}
		return relation
	}
	relate(source, target, open)
	for changed := true; changed; {
		changed = false
		// Pairs that are found on the way follow in the next round.
		count := len(pairs)
		// A pair depends on those that were found after it, so going backwards needs few rounds for deep types.
		for _, pair := range slices.Backward(pairs) {
			depth = depths[pair] + 1
			if relation := p.computeFit(pair, relate); relation != relations[pair] {
				relations[pair] = relation
				changed = true
			}
		}
		changed = changed || len(pairs) != count
	}
	if c.fitRelations == nil {
		c.fitRelations = make(map[fitPair]fitRelation)
	}
	root := fitPair{source, target, open}
	if isCut {
		// More may be known about the inner pairs if the search starts there.
		c.fitRelations[root] = relations[root]
	} else {
		maps.Copy(c.fitRelations, relations)
	}
	return relations[root]
}

// computeFit only looks at the assignability of primitives and functions. For data, it doesn't say enough: a `string` is
// assignable to `{}` and to `string[]`, and `{ y?: 1 }` to `{ y: 1 } | { x: null; y?: string }`.
func (p *conversionPlanner) computeFit(pair fitPair, relateOpen func(source *Type, target *Type, open bool) fitRelation) fitRelation {
	source, target := pair.source, pair.target
	relate := func(source *Type, target *Type) fitRelation { return relateOpen(source, target, pair.open) }
	if source == target && !pair.open && source.flags&TypeFlagsNever == 0 {
		// This also holds if the parts of the type never end.
		return fitRelation{always: true}
	}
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
	case isUnknownType(source) || pair.open && p.isOpenEnded(source):
		return fitRelation{}
	case p.isGeneric(source):
		return p.computeGenericFit(source, target, relateOpen)
	case target.flags&TypeFlagsUnion != 0:
		result.always = false
		for _, t := range target.Types() {
			relation := relate(source, t)
			result.always = result.always || relation.always
			result.never = result.never && relation.never
		}
		result.always = result.always || p.fitsByProperty(source, target, pair.open, relate)
		return result
	case p.isGeneric(target):
		// The answer depends on the type argument, unless its constraint rules the source out.
		return fitRelation{never: p.getTest(source, target, false /*exact*/, 0) != nil}
	case source.flags&TypeFlagsBigIntLike != 0 && target.flags&TypeFlagsNumberLike != 0:
		// The literal `3` converts to a `double`, but as another value.
		return fitRelation{never: true}
	case isPrimitiveConversionType(source) && p.c.isDecimal(target):
		// So do all literals to `decimal`.
		return fitRelation{never: true}
	case isPrimitiveConversionType(source) || isPrimitiveConversionType(target):
		return fitRelation{always: p.convertsTo(source, target) && p.isPrimitiveConversion(source, target), never: !p.mayFit(source, target, false /*open*/, 0)}
	case target.flags&TypeFlagsNonPrimitive != 0:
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
	case valueKindNominal:
		return fitRelation{always: source.symbol == target.symbol, never: source.symbol != target.symbol}
	case valueKindFunction:
		converts := p.convertsTo(source, target)
		// The type argument can be a type that converts, although its constraint doesn't.
		return fitRelation{always: converts, never: !converts && !pair.open && !p.mentionsTypeParameter(source) && !p.mentionsTypeParameter(target)}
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
		parts, ok := p.getRecordParts(source, target, pair.open)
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

// computeGenericFit is computeFit for a type parameter, or a type that depends on one. It has to be right for every type
// argument.
func (p *conversionPlanner) computeGenericFit(source *Type, target *Type, relate func(source *Type, target *Type, open bool) fitRelation) fitRelation {
	if someType(target, func(t *Type) bool { return t == source || t == p.getMatchedType(source) }) {
		return fitRelation{always: true}
	}
	result := fitRelation{always: true, never: true}
	for _, t := range p.getOpenTypes(source) {
		relation := relate(t, target, true /*open*/)
		result.always = result.always && relation.always
		result.never = result.never && relation.never
	}
	if result.never || result.always {
		return result
	}
	// Values that fit an earlier handler are ruled out.
	for t := source; p.c.isUnmatchedType(t); t = t.AsConditionalType().checkType {
		matched := t.AsConditionalType().extendsType
		if everyType(target, func(t *Type) bool { return relate(t, matched, true /*open*/).always }) {
			return fitRelation{never: true}
		}
	}
	return result
}

// getMatchedType returns the type of a value before earlier handlers ruled out some of its values.
func (p *conversionPlanner) getMatchedType(t *Type) *Type {
	for p.c.isUnmatchedType(t) {
		t = t.AsConditionalType().checkType
	}
	return t
}

func (c *Checker) isUnmatchedType(t *Type) bool {
	return t.flags&TypeFlagsConditional != 0 && c.isUnmatchedRoot(t.AsConditionalType().root)
}

// isUnmatchedRoot reports whether a conditional type is the `Unmatched` of the library.
func (c *Checker) isUnmatchedRoot(root *ConditionalRoot) bool {
	return c.static && root.alias != nil && root.alias.symbol != nil && root.alias.symbol.Name() == "Unmatched" && c.isDeclaredInLibrary(root.alias.symbol)
}

// computeBaseConstraintOfUnmatched computes the base constraint of an `Unmatched` type. Every member of a handler's type can
// add another `Unmatched`, so this doesn't go through getResolvedBaseConstraint for each of them, which stops at 10 levels.
func (c *Checker) computeBaseConstraintOfUnmatched(t *Type, stack []baseConstraintFrame) *Type {
	var chain []*Type
	for ; c.isUnmatchedType(t); t = t.AsConditionalType().checkType {
		chain = append(chain, t)
	}
	constraint := c.getNextBaseConstraint(t, stack)
	if constraint == nil {
		return nil
	}
	for _, unmatched := range slices.Backward(chain) {
		d := unmatched.AsConditionalType()
		left := c.getConditionalTypeInstantiation(unmatched, prependTypeMapping(d.root.checkType, constraint, d.mapper), true /*forConstraint*/, nil)
		// As for other conditional types, a constraint that would be `never`, or that can't be decided yet, isn't narrowed.
		if left.flags&TypeFlagsNever == 0 && !someType(left, c.isUnmatchedType) {
			constraint = left
		}
	}
	return constraint
}

// getUnmatchedMember returns `Unmatched` for a type that isn't generic, and isn't a union: `never` if all of its values fit.
func (c *Checker) getUnmatchedMember(t *Type, target *Type) *Type {
	p := &conversionPlanner{c: c}
	// The type can be the constraint of a type parameter, whose values can have other properties.
	if !p.isOpenEnded(t) && p.relateOpenFit(t, target, true /*open*/).always {
		return c.neverType
	}
	return t
}

// keepsUnmatchedLabels reports whether the values of a union have the labels for the members that `Unmatched` leaves. The
// generic function passes them on as they are.
func (c *Checker) keepsUnmatchedLabels(union *Type, unmatched *Type) bool {
	p := &conversionPlanner{c: c}
	if union.flags&TypeFlagsUnion == 0 || unmatched.flags&TypeFlagsNever != 0 || !p.mayMentionLabels(union) {
		return true
	}
	return !p.containsGeneric(union) && !p.containsGeneric(unmatched) && p.haveSameLabels(unmatched, union, unmatched)
}

// getUnmatchedType returns the type of the values of a generic type that don't fit the target, or nil if all of them do.
func (p *conversionPlanner) getUnmatchedType(source *Type, target *Type) *Type {
	if core.Every(p.getOpenTypes(source), func(t *Type) bool { return !isUnknownType(t) && p.relateOpenFit(t, target, true /*open*/).always }) {
		return nil
	}
	source, target = p.c.joinTests(source, target)
	symbol := p.c.getGlobalTypeAliasSymbol("Unmatched", 2 /*arity*/, false /*reportErrors*/)
	if symbol == nil || target.flags&TypeFlagsNever != 0 || p.mentionsTypeParameter(target) || p.holdsFunction(target) {
		return source
	}
	return p.c.getTypeAliasInstantiation(symbol, []*Type{source, target}, nil)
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
	if part.source.absent {
		relation.always = relation.always && part.target.optional
		relation.never = relation.never && !part.target.optional
	}
	accepts := p.maybeUndefined(part.target)
	switch {
	case part.source.hasUndefined:
		if !accepts && p.argumentMayBeUndefined(part.target.t) {
			return fitRelation{}
		}
		relation.always = relation.always && accepts
		relation.never = relation.never && !accepts
	case part.source.argumentUndefined:
		relation.never = relation.never && !accepts
	}
	return relation
}

// getRecordParts returns the properties that decide whether a value of one record type fits another one.
func (p *conversionPlanner) getRecordParts(source *Type, target *Type, open bool) ([]recordPart, bool) {
	sourceInfo, okSource := p.getSourceIndexInfo(source, open)
	targetInfo, okTarget := p.getIndexInfoOfDictionary(target)
	if !okSource || !okTarget || sourceInfo != nil && targetInfo != nil && withoutParts(sourceInfo.keyType) != withoutParts(targetInfo.keyType) {
		return nil, false
	}
	var parts []recordPart
	for _, name := range p.getTargetNames([]*Type{source}, target) {
		part, _ := p.getSourceProperty(source, name, open)
		parts = append(parts, recordPart{name: name, source: part, target: *p.getTargetProperty(target, name)})
	}
	if sourceInfo != nil && targetInfo != nil {
		parts = append(parts, recordPart{isRest: true, source: p.newPartSource(sourceInfo.valueType, true /*absent*/), target: partTarget{targetInfo.valueType, true}})
	}
	return parts, true
}

// fitsByProperty reports whether every value of a record type fits some member of a union, because one property such as
// `kind` decides which one.
func (p *conversionPlanner) fitsByProperty(source *Type, target *Type, open bool, relate func(source *Type, target *Type) fitRelation) bool {
	if p.isGeneric(source) || p.kindOf(source) != valueKindRecord {
		return false
	}
	return core.Some(p.c.getPropertiesOfType(source), func(prop *ast.Symbol) bool {
		whole, _ := p.getSourceProperty(source, prop.Name(), open)
		var values []partSource
		for _, t := range whole.t.Distributed() {
			if t.flags&TypeFlagsNever == 0 {
				values = append(values, partSource{t: t})
			}
		}
		if whole.absent {
			values = append(values, partSource{t: p.c.neverType, absent: true})
		}
		if whole.hasUndefined || whole.argumentUndefined {
			values = append(values, partSource{t: p.c.neverType, hasUndefined: true})
		}
		return len(values) > 1 && core.Every(values, func(value partSource) bool {
			return someType(target, func(t *Type) bool {
				if p.isGeneric(t) || p.kindOf(t) != valueKindRecord {
					return false
				}
				parts, ok := p.getRecordParts(source, t, open)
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
	case depth > 5 || isPrimitiveConversionType(source) || p.isGeneric(target) || p.mayMentionLabels(source) || p.isEndless(source):
		// The labels of functions depend on the declared type.
		return unchanged
	}
	if p.isGeneric(source) {
		if left := p.getUnmatchedType(source, target); left != nil {
			return []*Type{left}
		}
		return nil
	}
	pair := fitPair{source: source, target: target}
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
	left.absent = source.absent && !target.optional
	left.hasUndefined = source.hasUndefined && !p.maybeUndefined(target)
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

// isTaken reports whether every value that fits the type of a handler also fits one of the earlier handlers. The members that
// are left don't always say so: after `"a"`, a `string` is still a `string`, and a record stays whole if several properties
// decide. The union is the type of the value.
func (p *conversionPlanner) isTaken(members []*Type, target *Type, earlier []*Type, union *Type) bool {
	// The type of a function, or a type argument, can fit the target and not an earlier type to which the target converts.
	isData := func(t *Type) bool { return !p.holdsFunction(t) && !p.mentionsTypeParameter(t) }
	var data []*Type
	for _, t := range earlier {
		data = append(data, core.Filter(t.Distributed(), isData)...)
	}
	taken := p.c.getUnionType(data)
	for _, t := range target.Distributed() {
		if !core.Some(members, func(member *Type) bool {
			fit, _ := p.getFit(member, t, union)
			return fit != matchFitNever
		}) {
			continue
		}
		isSame := core.Some(earlier, func(other *Type) bool {
			return someType(other, func(other *Type) bool { return p.c.isTypeIdenticalTo(t, other) })
		})
		// The value can have properties that the target doesn't declare, and an earlier type can restrict them.
		if !isSame && !(isData(t) && p.relateOpenFit(t, taken, true /*open*/).always) {
			return false
		}
	}
	return true
}

func (p *conversionPlanner) splitRecord(source *Type, target *Type, depth int) []*Type {
	c := p.c
	unchanged := []*Type{source}
	parts, ok := p.getRecordParts(source, target, false /*open*/)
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
	var symbol *ast.Symbol
	if p.match != nil && (c.couldContainTypeVariables(source) || c.couldContainTypeVariables(target)) {
		// This says which type parameters the type can mention, so that type arguments are filled in.
		symbol = c.newSymbol(ast.SymbolFlagsObjectLiteral, ast.InternalSymbolNameObject)
		symbol.SetDeclarations([]*ast.Node{p.match})
	}
	return []*Type{c.newAnonymousType(symbol, members, nil, nil, c.getIndexInfosOfType(source))}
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
	open  bool // The value can have undeclared properties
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
			r := p.relateOpenFit(t, target, source.open)
			relation.always = relation.always && r.always
			relation.never = relation.never && r.never
			if p.isGeneric(t) {
				// The contents are tested, which are the same for every type argument.
				for _, t := range p.getOpenTypes(t) {
					members = core.AppendIfUnique(members, fitSource{t: t, union: t, open: true})
				}
				continue
			}
			if source.open && p.isOpenEnded(t) {
				members = core.AppendIfUnique(members, fitSource{t: p.c.unknownType, union: p.c.unknownType, open: true})
				continue
			}
			members = core.AppendIfUnique(members, fitSource{t: t, union: p.getLabelledUnion(t, source.union), open: source.open})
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
				if core.Some(members, func(member fitSource) bool {
					return member.t.flags&TypeFlagsBooleanLiteral != 0 || isUnknownType(member.t)
				}) {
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
	case p.isGeneric(target):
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
		fmt.Fprintf(&key, ",%d:%d:%t", source.t.id, source.union.id, source.open)
	}
	return key.String()
}

// testKind returns a test for the values of a kind, or nil if all values have it.
func (p *conversionPlanner) testKind(kind string, sources []fitSource) (*printer.ConversionTest, bool) {
	var others []string
	for _, source := range sources {
		if isUnknownType(source.t) {
			for _, other := range []string{"undefined", "null", "array", "object", nominalKindPrefix} {
				if other != kind {
					others = core.AppendIfUnique(others, other)
				}
			}
			continue
		}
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
		if core.Some(others, func(other string) bool {
			return other != "null" && other != "array" && !isNominalKind(other)
		}) {
			tests = append(tests, &printer.ConversionTest{Kind: printer.ConversionTestKindTypeof, Text: kind})
		}
		if slices.Contains(others, "null") {
			tests = append(tests, &printer.ConversionTest{Kind: printer.ConversionTestKindNotNull})
		}
		if slices.Contains(others, "array") {
			tests = append(tests, &printer.ConversionTest{Kind: printer.ConversionTestKindNotArray})
		}
		if core.Some(others, isNominalKind) {
			tests = append(tests, notNominalTest())
		}
		return combineConversionTests(printer.ConversionTestKindAll, tests), true
	}
	if isNominalKind(kind) {
		return p.c.newInstanceTest(kind), true
	}
	return &printer.ConversionTest{Kind: printer.ConversionTestKindTypeof, Text: kind}, true
}

func (p *conversionPlanner) testPrimitiveFit(sources []fitSource, target *Type) (*printer.ConversionTest, fitResult) {
	kind := p.typeofKind(target)
	isLiteral := target.flags&TypeFlagsLiteral != 0 && target.AsLiteralType().value != nil
	pattern, isTemplate := p.c.getTemplatePattern(target)
	hasKind, needsValue := false, false
	var tests []*printer.ConversionTest
	for _, source := range sources {
		relation := p.relateOpenFit(source.t, target, source.open)
		switch {
		case isUnknownType(source.t):
			if !isLiteral && !isTemplate && target.flags&(TypeFlagsString|TypeFlagsNumber|TypeFlagsBigInt|TypeFlagsBoolean|TypeFlagsESSymbol|TypeFlagsVoidLike|TypeFlagsNull) == 0 {
				return nil, fitResultUnsupported
			}
			hasKind = true
			needsValue = needsValue || isTemplate
		case relation.never:
			needsValue = needsValue || p.typeofKind(source.t) == kind
		case p.typeofKind(source.t) != kind:
			return nil, fitResultUnsupported
		default:
			hasKind = true
			needsValue = needsValue || !relation.always
		}
	}
	if hasKind && isLiteral {
		tests = appendConversionTest(tests, &printer.ConversionTest{Kind: printer.ConversionTestKindEquals, Value: target.AsLiteralType().value})
	} else if hasKind {
		test, ok := p.testKind(kind, sources)
		if !ok || test == nil && !needsValue || needsValue && !isTemplate {
			return nil, fitResultUnsupported
		}
		var all []*printer.ConversionTest
		if test != nil {
			all = append(all, test)
		}
		if needsValue {
			all = append(all, &printer.ConversionTest{Kind: printer.ConversionTestKindMatches, Text: pattern})
		}
		tests = appendConversionTest(tests, combineConversionTests(printer.ConversionTestKindAll, all))
	}
	return combineConversionTests(printer.ConversionTestKindAny, tests), fitResultTest
}

// testDataFit is testFit for a target that is a record, array, function or nominal type.
func (p *conversionPlanner) testDataFit(sources []fitSource, target *Type) (*printer.ConversionTest, fitResult) {
	kind := p.typeofKind(target)
	kindTest, ok := p.testKind(kind, sources)
	if !ok || kind == "" || target.flags&TypeFlagsNonPrimitive != 0 {
		return nil, fitResultUnsupported
	}
	sources = core.Filter(sources, func(source fitSource) bool { return isUnknownType(source.t) || p.typeofKind(source.t) == kind })
	var tests []*printer.ConversionTest
	result := fitResultAlways
	switch {
	case isNominalKind(kind):
		// The kind decides.
	case kind == "object":
		tests, result = p.testRecordFit(sources, target)
	case kind == "array":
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
	isUndecided := func(t *Type) bool { return p.mentionsTypeParameter(t) }
	if core.Some(sources, func(source fitSource) bool { return source.open || isUnknownType(source.t) || isUndecided(source.t) }) || isUndecided(target) {
		return nil, fitResultUnsupported
	}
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

func knownTest(test *printer.ConversionTest) *printer.ConversionTest {
	return &printer.ConversionTest{Kind: printer.ConversionTestKindKnown, Operands: []*printer.ConversionTest{test}}
}

// testPartFit is testFit for a part of a value. A missing part is read as `undefined`, so that `undefined` is among the
// sources. If the target accepts only one of them, the caller tests whether the part is there.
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
		maybeAbsent, maybeUndefined := false, false
		for _, source := range sources {
			part, declared := p.getSourceProperty(source.t, name, source.open)
			maybeAbsent = maybeAbsent || part.absent
			maybeUndefined = maybeUndefined || part.hasUndefined || part.argumentUndefined
			if declared {
				parts = append(parts, fitSource{part.t, p.getFitUnion(source, part.t, propertyKey(name)), source.open})
			}
		}
		targetPart := *p.getTargetProperty(target, name)
		// Reading the property doesn't tell whether it is there.
		testsPresence := maybeAbsent && !targetPart.optional && p.maybeUndefined(targetPart)
		test, result := p.testPartFit(parts, maybeUndefined || maybeAbsent && !testsPresence, targetPart)
		if testsPresence && (result == fitResultAlways || result == fitResultTest) {
			tests = append(tests, &printer.ConversionTest{Kind: printer.ConversionTestKindHas, Text: name})
		}
		switch result {
		case fitResultAlways:
			continue
		case fitResultNever, fitResultUnsupported:
			return nil, result
		}
		tests = append(tests, propertyTest(name, knownTest(test)))
	}
	if targetInfo == nil {
		return tests, fitResultTest
	}
	var parts []fitSource
	for _, source := range sources {
		info, ok := p.getSourceIndexInfo(source.t, source.open)
		if !ok || info != nil && withoutParts(info.keyType) != withoutParts(targetInfo.keyType) {
			return nil, fitResultUnsupported
		}
		if info != nil {
			t := p.newPartSource(info.valueType, true /*absent*/).t
			parts = append(parts, fitSource{t, p.getFitUnion(source, t, partKey{isRest: true}), source.open})
		}
	}
	if len(parts) == 0 {
		return tests, fitResultTest
	}
	hasUndefined := core.Some(sources, func(source fitSource) bool {
		info, _ := p.getSourceIndexInfo(source.t, source.open)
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
				t := p.getSourceElement(source.t, index)
				parts = append(parts, fitSource{t, p.getFitUnion(source, t, elementKey(index)), source.open})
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
	plan := p.buildFit(source, target, sourceUnion, target, false /*open*/)
	p.finish()
	if !isNeeded(plan) {
		return nil
	}
	return plan
}

// buildFit is buildIn for the values that fit the target. The types choose the member of the target if they can, and
// otherwise it is the first one that the value fits.
func (p *conversionPlanner) buildFit(source *Type, target *Type, sourceUnion *Type, targetUnion *Type, open bool) *conversionPlan {
	source = p.normalize(source)
	if p.isGeneric(source) {
		if p.mentionsTypeParameter(target) || p.holdsFunction(target) {
			// The types decide.
			return p.buildIn(source, target, sourceUnion, targetUnion, false /*open*/)
		}
		if everyType(target, isPrimitiveConversionType) {
			return nil
		}
		// Only the contents say what the conversion has to drop.
		open = true
		if source.flags&TypeFlagsUnion != 0 {
			source = p.c.unknownType
		} else if types := p.getOpenTypes(source); len(types) == 1 {
			source = types[0]
		} else {
			source = p.c.getUnionType(types)
		}
		sourceUnion = source
	}
	return p.buildMemberFit(source, source, target, sourceUnion, targetUnion, open)
}

// withoutConvertedNumbers removes `double` from the target for a `bigint` literal, and `decimal` for every literal, because
// a literal doesn't fit them.
func (p *conversionPlanner) withoutConvertedNumbers(source *Type, target *Type) *Type {
	if source.flags&(TypeFlagsBigIntLike|TypeFlagsNumberLike) == 0 {
		return target
	}
	return p.c.filterType(target, func(t *Type) bool {
		return !p.c.isDecimal(t) && (source.flags&TypeFlagsBigIntLike == 0 || t.flags&TypeFlagsNumberLike == 0)
	})
}

// buildMemberFit is buildFit for a member of the type of the tested value. The tests are the same for all members, so that
// members with the same conversions don't have to be told apart.
func (p *conversionPlanner) buildMemberFit(source *Type, tested *Type, target *Type, sourceUnion *Type, targetUnion *Type, open bool) *conversionPlan {
	if p.unsteadyFits == nil {
		p.unsteadyFits = make(map[declarationPair]int)
	}
	source, target = p.normalize(source), p.normalize(target)
	if open && (someType(source, p.isOpenEnded) || p.haveCommonValues(source)) {
		source = p.c.unknownType
		tested, sourceUnion = source, source
	}
	members := core.Filter(source.Distributed(), func(t *Type) bool { return !p.relateOpenFit(t, target, open).never })
	key := conversionPlanKey{source: source, target: target, open: open, sourceUnion: p.getLabelledUnion(source, sourceUnion), targetUnion: p.getLabelledUnion(target, targetUnion), tested: p.getLabelledUnion(tested, sourceUnion)}
	switch {
	case len(members) == 0 || target.flags&TypeFlagsAnyOrUnknown != 0:
		return nil
	case source == target && source.flags&TypeFlagsUnion == 0 && !open && key.sourceUnion == key.targetUnion:
		// As in buildIn, the value stays as it is. The parts of the type may never end.
		return nil
	case len(members) > 1:
		return p.plan(key, func(plan *conversionPlan) {
			plan.kind = conversionPlanKindUnion
			plan.members = members
			plan.elements = core.Map(members, func(member *Type) *conversionPlan {
				return p.buildMemberFit(member, source, target, key.sourceUnion, key.targetUnion, open)
			})
		})
	case source != members[0]:
		return p.buildMemberFit(members[0], source, target, key.sourceUnion, key.targetUnion, open)
	case isPrimitiveConversionType(source):
		// A literal isn't converted to a `double` or `decimal` that comes first, because it doesn't fit.
		if target = p.withoutConvertedNumbers(source, target); p.relateFit(source, target).always {
			return p.buildIn(source, target, sourceUnion, targetUnion, false /*open*/)
		}
		// A literal of the target, which has the same value.
		return nil
	case p.kindOf(source) == valueKindFunction && p.convertsTo(source, target), !open && p.fitsByConversion(source, target, p.unsteadyFits):
		return p.buildIn(source, target, sourceUnion, targetUnion, open)
	case p.kindOf(source) == valueKindNominal || isUnknownType(source) && isPrimitiveConversionType(target):
		return nil
	}
	var targets []*Type
	members = target.Distributed()
	if same := p.c.findIdentical(source, members); same != nil && !open {
		// As in firstMatch, the value stays as it is.
		members = []*Type{same}
	}
	for _, t := range members {
		relation := p.relateOpenFit(source, t, open)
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
		part := p.buildMemberFit(source, tested, targets[0], key.sourceUnion, key.targetUnion, open)
		if open || !p.c.isTypeAssignableTo(source, targets[0]) {
			return part
		}
		return p.plan(key, func(plan *conversionPlan) {
			plan.kind = conversionPlanKindChoice
			plan.elements = []*conversionPlan{part}
			p.checkChoice(plan, source, targets[0], members)
		})
	}
	if p.kindOf(target) == valueKindNominal {
		return nil
	}
	return p.plan(key, func(plan *conversionPlan) {
		if len(targets) > 1 {
			plan.kind = conversionPlanKindFirstFit
			plan.members = targets
			plan.elements = core.Map(targets, func(t *Type) *conversionPlan {
				return p.buildMemberFit(source, tested, t, key.sourceUnion, key.targetUnion, open)
			})
			return
		}
		switch p.kindOf(core.IfElse(isUnknownType(source), target, source)) {
		case valueKindRecord:
			p.fillFittingRecord(plan)
		case valueKindArray:
			p.fillFittingArray(plan)
		default:
			plan.fail(diagnostics.Converting_type_0_to_type_1_is_not_supported_yet)
		}
	})
}

// haveCommonValues reports whether a value can belong to several members of a union if it has undeclared properties, so that
// only its contents say what to convert.
func (p *conversionPlanner) haveCommonValues(union *Type) bool {
	members := core.Filter(union.Distributed(), func(t *Type) bool { return !isPrimitiveConversionType(t) })
	for i, a := range members {
		if core.Some(members[i+1:], func(b *Type) bool { return !p.relateOpenFit(a, b, true /*open*/).never }) {
			return true
		}
	}
	return false
}

// buildFittingPart plans the conversion of a part that fits its type.
func (p *conversionPlanner) buildFittingPart(plan *conversionPlan, key partKey, source *Type, target *Type) *conversionPlan {
	return p.buildFit(source, target, p.getFitUnion(fitSource{t: plan.source, union: plan.sourceUnion}, source, key), p.getPartUnion(plan.target, plan.targetUnion, key), plan.open)
}

func (p *conversionPlanner) fillFittingRecord(plan *conversionPlan) {
	c := p.c
	source, target := plan.source, plan.target
	sourceInfo, okSource := p.getSourceIndexInfo(source, plan.open)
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
		if part.hasUndefined && p.acceptsUndefined(targetPart.t) {
			t = c.getUnionType([]*Type{t, c.undefinedType})
		}
		keepsUndefined = keepsUndefined || (part.hasUndefined || part.argumentUndefined) && p.acceptsUndefined(targetPart.t)
		return p.buildFittingPart(plan, key, t, targetPart.t)
	}
	for _, name := range names {
		part, declared := p.getSourceProperty(source, name, plan.open)
		targetPart := *p.getTargetProperty(target, name)
		property := conversionPlanProperty{name: name}
		if targetPart.optional {
			if !declared {
				continue
			}
			property.optional = part.absent
			property.omitsUndefined = p.omitsUndefined(part, targetPart)
			plan.drops = plan.drops || property.omitsUndefined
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
		plan.omitsUndefined = plan.omitsUndefined || p.omitsUndefined(part, partTarget{targetInfo.valueType, true})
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
		return p.buildFittingPart(plan, elementKey(index), p.getSourceElement(plan.source, index), p.getElementTypeAt(plan.target, index))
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
		test, result := p.testFit([]fitSource{{plan.tested, plan.sourceUnion, plan.open}}, fitCase.types[0])
		if result != fitResultTest {
			return nil, false
		}
		fitCase.test = test
	}
	return cases, true
}

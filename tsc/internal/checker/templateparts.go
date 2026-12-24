package checker

import (
	"regexp"
	"slices"
	"strings"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
	"github.com/microsoft/TypeScript/tsc/internal/diagnostics"
	"github.com/microsoft/TypeScript/tsc/internal/printer"
)

// TypeScript expands a template literal type with choices to a union, and puts the placeholders of
// an inner template into the outer one. In ts-static, each member of the expanded union also remembers the template that it
// comes from, as `written`: `${double}px` as a member of `${double}${"px" | "%"}` remembers the placeholders `double` and "px".
//
// So there can be several types with the same texts. They are related like one type, except for identity.

type writtenTemplate struct {
	plain *Type    // The type with the same texts that remembers nothing
	texts []string // Always one element longer than types
	types []*Type  // The placeholders: a chosen literal, an inner template, or any other type
	// Whether a placeholder stays one if it becomes a single literal. It doesn't for a `T` that becomes "a".
	isPart []bool
}

func writtenTemplateOf(t *Type) *writtenTemplate {
	switch {
	case t.flags&TypeFlagsStringLiteral != 0:
		return t.AsLiteralType().written
	case t.flags&TypeFlagsTemplateLiteral != 0:
		return t.AsTemplateLiteralType().written
	}
	return nil
}

// withoutParts returns the type that all types with the same texts have in common.
func withoutParts(t *Type) *Type {
	if written := writtenTemplateOf(t); written != nil {
		return written.plain
	}
	return t
}

// findSameText returns a type with the same texts, or nil.
func findSameText(types []*Type, t *Type) *Type {
	if t.flags&(TypeFlagsStringLiteral|TypeFlagsTemplateLiteral) == 0 {
		return nil
	}
	plain := withoutParts(t)
	return core.Find(types, func(other *Type) bool { return withoutParts(other) == plain })
}

// isIdenticalWithoutParts is isTypeIdenticalTo, except that types with the same texts are identical.
func (c *Checker) isIdenticalWithoutParts(source *Type, target *Type) bool {
	if c.identityWithoutPartsRelation == nil {
		c.identityWithoutPartsRelation = &Relation{}
	}
	saved := c.identityRelation
	c.identityRelation = c.identityWithoutPartsRelation
	defer func() { c.identityRelation = saved }()
	return c.isTypeIdenticalTo(source, target)
}

// getTemplateLiteralType returns the type of a template with the given fixed texts and placeholders.
func (c *Checker) getTemplateLiteralType(texts []string, types []*Type) *Type {
	if !c.static {
		return c.getFlatTemplateLiteralType(texts, types)
	}
	return c.getWrittenTemplateLiteralType(texts, types, make([]bool, len(types)))
}

func (c *Checker) getWrittenTemplateLiteralType(texts []string, types []*Type, isPart []bool) *Type {
	unionIndex := core.FindIndex(types, func(t *Type) bool { return t.flags&(TypeFlagsNever|TypeFlagsUnion) != 0 })
	if unionIndex >= 0 {
		if !c.checkCrossProductUnion(types) {
			return c.errorType
		}
		isPart = core.ReplaceElement(isPart, unionIndex, true)
		return c.mapType(types[unionIndex], func(t *Type) *Type {
			return c.getWrittenTemplateLiteralType(texts, core.ReplaceElement(types, unionIndex, t), isPart)
		})
	}
	plain := withoutParts(c.getFlatTemplateLiteralType(texts, types))
	if plain.flags&(TypeFlagsStringLiteral|TypeFlagsTemplateLiteral) == 0 {
		return plain
	}
	written := &writtenTemplate{plain: plain, texts: []string{texts[0]}}
	for i, t := range types {
		t = c.getRegularTypeOfLiteralType(t)
		isInner := t.flags&TypeFlagsTemplateLiteral != 0 || writtenTemplateOf(t) != nil
		if !isPart[i] && !isInner && t.flags&(TypeFlagsLiteral|TypeFlagsNullable) != 0 {
			written.texts[len(written.texts)-1] += c.getTemplateStringForType(t) + texts[i+1]
			continue
		}
		written.types = append(written.types, t)
		written.isPart = append(written.isPart, isPart[i] || isInner)
		written.texts = append(written.texts, texts[i+1])
	}
	if !slices.Contains(written.isPart, true) {
		return plain
	}
	return c.getTypeWithParts(written)
}

func (c *Checker) getTypeWithParts(written *writtenTemplate) *Type {
	var b keyBuilder
	b.writeType(written.plain)
	for _, isPart := range written.isPart {
		b.writeByte(core.IfElse(isPart, byte('!'), byte('?')))
	}
	b.writeTypes(written.types)
	for _, text := range written.texts {
		b.writeInt(len(text))
		b.writeString(text)
	}
	key := b.hash()
	t := c.writtenTemplateTypes[key]
	if t == nil {
		if written.plain.flags&TypeFlagsStringLiteral != 0 {
			t = c.newLiteralType(TypeFlagsStringLiteral, written.plain.AsLiteralType().value, nil)
			t.AsLiteralType().written = written
		} else {
			plain := written.plain.AsTemplateLiteralType()
			t = c.newTemplateLiteralType(plain.texts, plain.types)
			t.AsTemplateLiteralType().written = written
		}
		if c.writtenTemplateTypes == nil {
			c.writtenTemplateTypes = make(map[CacheHashKey]*Type)
		}
		c.writtenTemplateTypes[key] = t
	}
	return t
}

// mapPlaceholders replaces the placeholders of a template literal type. The result is nil if one of the new ones is nil.
func (c *Checker) mapPlaceholders(t *Type, f func(t *Type) *Type) *Type {
	template := t.AsTemplateLiteralType()
	texts, types := template.texts, template.types
	if template.written != nil {
		texts, types = template.written.texts, template.written.types
	}
	mapped := make([]*Type, len(types))
	for i, t := range types {
		if mapped[i] = f(t); mapped[i] == nil {
			return nil
		}
	}
	if template.written != nil {
		return c.getWrittenTemplateLiteralType(texts, mapped, template.written.isPart)
	}
	return c.getTemplateLiteralType(texts, mapped)
}

// withAlias gives the union that a template literal type becomes the name of its type alias.
func (c *Checker) withAlias(t *Type, alias *TypeAlias) *Type {
	if !c.static || alias == nil || t.flags&TypeFlagsUnion == 0 || t.alias != nil {
		return t
	}
	return c.getUnionTypeFromSortedList(t.Types(), t.objectFlags&(ObjectFlagsPrimitiveUnion|ObjectFlagsContainsIntersections), alias, t.AsUnionType().origin)
}

// An array pattern on a text with a template literal type reads its parts: `[size, unit]` reads the `double` and the "px" of
// "5px" as a `${double}${"px" | "%"}`. The checker treats the text like a tuple, and the emitted code splits it with a regular
// expression, whose order of attempts is the rule for texts that can be split in several ways: strings are as short as
// possible, numbers as long as possible, and the choice or member of a union that is written first wins, from left to right.

// getRowOfText returns the placeholders of a member of a union of texts. They are nil for a literal that isn't a template.
func getRowOfText(member *Type) []*Type {
	if written := writtenTemplateOf(member); written != nil {
		return written.types
	}
	if member.flags&TypeFlagsTemplateLiteral != 0 {
		return member.AsTemplateLiteralType().types
	}
	return nil
}

// isText reports whether a type that isn't a union, or its constraint, is a kind of string.
func (c *Checker) isText(t *Type) bool {
	return t.flags&TypeFlagsStringLike != 0 ||
		t.flags&TypeFlagsInstantiable != 0 && someType(c.getBaseConstraintOrType(t), func(t *Type) bool { return t.flags&TypeFlagsStringLike != 0 })
}

// getTextProblem returns the reason why the texts among the members of a type can't be split into parts, or nil.
func (c *Checker) getTextProblem(t *Type) *diagnostics.Message {
	for _, member := range t.Distributed() {
		if !c.isText(member) {
			continue
		}
		if member.flags&TypeFlagsInstantiable != 0 && member.flags&TypeFlagsTemplateLiteral == 0 ||
			!core.Every(getRowOfText(member), func(t *Type) bool { return !c.isGenericIndexType(t) }) {
			return diagnostics.An_array_pattern_on_a_text_whose_type_0_depends_on_a_type_parameter_is_not_supported_yet
		}
		if member.flags&(TypeFlagsStringLiteral|TypeFlagsTemplateLiteral) == 0 || member.flags&TypeFlagsTemplateLiteral != 0 &&
			!core.Every(member.AsTemplateLiteralType().types, func(t *Type) bool { _, ok := c.getPlaceholderPattern(t); return ok }) {
			return diagnostics.An_array_pattern_cannot_read_a_text_of_type_0_because_it_can_be_any_string_Test_the_text_with_match_first_or_write_text_to_read_its_characters
		}
	}
	return nil
}

// getTypeOfParts replaces the texts among the members of a type by one tuple with their parts, for an array pattern. The
// pattern can be nil if the caller doesn't report errors.
func (c *Checker) getTypeOfParts(t *Type, pattern *ast.Node) *Type {
	if !c.static || t.flags&TypeFlagsAny != 0 || !someType(t, c.isText) {
		return t
	}
	if problem := c.getTextProblem(t); problem != nil {
		if pattern != nil {
			c.error(pattern, problem, c.TypeToString(t))
		}
		return c.errorType
	}
	parts := c.getPartsOfTexts(c.filterType(t, c.isText))
	others := c.filterType(t, func(t *Type) bool { return !c.isText(t) })
	if others.flags&TypeFlagsNever == 0 && c.maybeTypeOfKind(others, TypeFlagsPrimitive) {
		// This names the type as it was written, and not the tuple.
		if pattern != nil {
			c.reportTypeNotIterableError(pattern, t, false /*allowAsyncIterables*/)
		}
		return c.errorType
	}
	if pattern != nil && others.flags&TypeFlagsNever != 0 {
		for i, element := range pattern.Elements() {
			if count := parts.TargetTupleType().fixedLength; i >= count && element.Name() != nil && !hasDotDotDotToken(element) {
				c.error(element, diagnostics.This_pattern_reads_part_0_of_a_text_of_type_1_but_the_number_of_its_parts_is_2, i+1, c.TypeToString(t), count)
				return c.errorType
			}
		}
	}
	return c.getUnionType([]*Type{others, parts})
}

// getPartsOfTexts returns a tuple with the types of the parts that a text of a type can have.
func (c *Checker) getPartsOfTexts(t *Type) *Type {
	if result := c.partsOfTexts[t]; result != nil {
		return result
	}
	rows := core.Map(t.Distributed(), getRowOfText)
	count := 0
	for _, row := range rows {
		count = max(count, len(row))
	}
	parts := make([]*Type, count)
	for i := range parts {
		types := make([]*Type, len(rows))
		for j, row := range rows {
			types[j] = c.undefinedType
			if i < len(row) {
				types[j] = row[i]
			}
		}
		parts[i] = c.getUnionType(types)
	}
	result := c.createTupleType(parts)
	if c.partsOfTexts == nil {
		c.partsOfTexts = make(map[*Type]*Type)
	}
	c.partsOfTexts[t] = result
	return result
}

// getSplitTexts returns the type of the texts that an array pattern splits, or nil if it reads something else.
func (c *Checker) getSplitTexts(pattern *ast.Node) *Type {
	if !c.static || !ast.IsArrayBindingPattern(pattern) {
		return nil
	}
	t := c.getTypeForBindingElementParent(pattern.Parent, CheckModeNormal)
	if t == nil || t.flags&TypeFlagsAny != 0 || !someType(t, c.isText) || c.getTextProblem(t) != nil {
		return nil
	}
	return c.filterType(t, c.isText)
}

// A splitWriter writes the regular expression that splits a text. The regular expressions of Go and JavaScript try the
// alternatives in the same order.
type splitWriter struct {
	c      *Checker
	forGo  bool
	slots  []printer.TextSlot
	failed bool
}

// getSplitPattern returns the regular expression of JavaScript that splits the texts of a type, and what its groups are.
func (c *Checker) getSplitPattern(t *Type) (string, []printer.TextSlot, bool) {
	w := &splitWriter{c: c}
	pattern := w.writeTexts(t.Distributed(), true /*isWhole*/)
	return "^" + pattern + "$", w.slots, !w.failed
}

func (w *splitWriter) quote(text string) string {
	var b strings.Builder
	if w.forGo {
		return regexp.QuoteMeta(text)
	}
	writeRegularExpressionText(&b, text)
	return b.String()
}

// writeTexts writes the alternatives for some members of a union. The members with the same fixed texts belong to one template
// with choices, so what comes first in them is decided first. The groups that capture are the parts of the whole text.
func (w *splitWriter) writeTexts(members []*Type, isWhole bool) string {
	type template struct {
		texts      []string
		rows       [][]*Type
		hasChoices bool
	}
	var templates []*template
	for _, member := range members {
		if written := writtenTemplateOf(member); written != nil {
			index := slices.IndexFunc(templates, func(t *template) bool { return t.hasChoices && slices.Equal(t.texts, written.texts) })
			if index >= 0 {
				templates[index].rows = append(templates[index].rows, written.types)
			} else {
				templates = append(templates, &template{texts: written.texts, rows: [][]*Type{written.types}, hasChoices: true})
			}
			continue
		}
		switch {
		case member.flags&TypeFlagsTemplateLiteral != 0:
			t := member.AsTemplateLiteralType()
			templates = append(templates, &template{texts: t.texts, rows: [][]*Type{t.types}})
		case member.flags&(TypeFlagsLiteral|TypeFlagsNullable) != 0:
			templates = append(templates, &template{texts: []string{w.c.getTemplateStringForType(member)}, rows: [][]*Type{nil}})
		default:
			pattern, ok := w.c.getPlaceholderPattern(member)
			if !ok || isWhole {
				w.failed = true
			}
			if pattern == "" {
				pattern = core.IfElse(w.forGo, `(?s:.*?)`, `[^]*?`)
			}
			templates = append(templates, &template{texts: []string{pattern}})
		}
	}
	result := strings.Join(core.Map(templates, func(t *template) string {
		if t.rows == nil {
			return t.texts[0]
		}
		return w.writeRows(t.texts, t.rows, 0, isWhole)
	}), "|")
	if isWhole && len(templates) > 1 {
		return "(?:" + result + ")"
	}
	return result
}

// writeRows writes the rest of a template from one fixed text on, which stands before the part with the given index. Each row has
// the remaining placeholders of one member.
func (w *splitWriter) writeRows(texts []string, rows [][]*Type, index int, isWhole bool) string {
	result := w.quote(texts[0])
	if len(texts) == 1 {
		return result
	}
	type branch struct {
		values []*Type
		rows   [][]*Type
		kind   printer.TextSlotKind
	}
	var branches []*branch
	byValue := make(map[*Type]*branch)
	for _, row := range rows {
		b := byValue[row[0]]
		if b == nil {
			b = &branch{values: []*Type{row[0]}, kind: w.c.getKindOfPart(row[0])}
			byValue[row[0]] = b
			branches = append(branches, b)
		}
		b.rows = append(b.rows, row[1:])
	}
	// Choices that are followed by the same share one group.
	merged := branches[:1]
	for _, b := range branches[1:] {
		if last := merged[len(merged)-1]; last.kind == b.kind && slices.EqualFunc(last.rows, b.rows, slices.Equal[[]*Type]) {
			last.values = append(last.values, b.values...)
		} else {
			merged = append(merged, b)
		}
	}
	alternatives := core.Map(merged, func(b *branch) string {
		if isWhole {
			w.slots = append(w.slots, printer.TextSlot{Index: index, Kind: b.kind})
		}
		part := w.writeTexts(b.values, false /*isWhole*/)
		if isWhole {
			part = "(" + part + ")"
		} else {
			part = "(?:" + part + ")"
		}
		return part + w.writeRows(texts[1:], b.rows, index+1, isWhole)
	})
	if len(alternatives) == 1 {
		return result + alternatives[0]
	}
	return result + "(?:" + strings.Join(alternatives, "|") + ")"
}

// getKindOfPart says how a part is made from its text.
func (c *Checker) getKindOfPart(t *Type) printer.TextSlotKind {
	switch {
	case t.flags&TypeFlagsNumberLike != 0:
		return printer.TextSlotKindDouble
	case t.flags&TypeFlagsBigIntLike != 0:
		return printer.TextSlotKindBigInt
	case t.flags&TypeFlagsBooleanLike != 0:
		return printer.TextSlotKindBoolean
	case t.flags&TypeFlagsUndefined != 0:
		return printer.TextSlotKindUndefined
	case t.flags&TypeFlagsNull != 0:
		return printer.TextSlotKindNull
	case c.isDecimal(t):
		return printer.TextSlotKindDecimal
	}
	return printer.TextSlotKindText
}

// fillReadOfTexts plans to split a text, and to change the parts that are read again, such as by a nested pattern.
func (p *conversionPlanner) fillReadOfTexts(plan *conversionPlan, reader *valueReader) {
	c := p.c
	if others := c.filterType(plan.source, func(t *Type) bool { return !c.isText(t) }); others.flags&TypeFlagsNever == 0 {
		planner := &conversionPlanner{c: c, onlyMethods: p.onlyMethods}
		part := planner.buildRead(others, others, reader)
		planner.finish()
		if isNeeded(part) {
			plan.fail(diagnostics.Converting_type_0_to_type_1_is_not_supported_yet)
			return
		}
		plan.keepsOthers = true
	}
	plan.kind = conversionPlanKindParts
	// The type at the pattern decides how a text is split, even if the value is known to be in only some of its members.
	plan.members = []*Type{reader.texts}
	plan.drops = true
	for i, part := range c.getTypeArguments(c.getPartsOfTexts(reader.texts)) {
		var element *conversionPlan
		if partReader := reader.part(reader.texts, elementKey(i), part); partReader != nil {
			element = p.buildRead(p.normalize(part), part, partReader)
		}
		plan.elements = append(plan.elements, element)
	}
}

// needTextAndParts reports whether one reader splits a text, and another one needs it as it is.
func (p *conversionPlanner) needTextAndParts(t *Type, readers []*valueReader) bool {
	return someType(t, p.c.isText) && core.Some(readers, func(reader *valueReader) bool { return reader != nil && reader.texts != nil }) &&
		core.Some(readers, func(reader *valueReader) bool { return reader != nil && reader.texts == nil })
}

// inferPartsOfText infers the texts of the placeholders from the text of a literal type, if one of them is a number, as in
// `${infer N extends bigint}${infer R}`. The text is then split as `match` and patterns do it. TypeScript would give one
// character to each placeholder that is followed by another one. The result is nil for other templates.
func (c *Checker) inferPartsOfText(n *InferenceState, source *Type, target *TemplateLiteralType) []*Type {
	if !c.static || source.flags&TypeFlagsStringLiteral == 0 {
		return nil
	}
	isNumber := func(t *Type) bool { return t.flags&(TypeFlagsNumber|TypeFlagsBigInt) != 0 || c.isDecimal(t) }
	hasNumber := false
	w := &splitWriter{c: c, forGo: true}
	var pattern strings.Builder
	pattern.WriteString("^" + w.quote(target.texts[0]))
	for i, t := range target.types {
		if info := getInferenceInfoForType(n, t); info != nil {
			t = core.OrElse(c.getBaseConstraintOfType(info.typeParameter), c.stringType)
			if t.flags&TypeFlagsAnyOrUnknown != 0 {
				t = c.stringType
			}
		}
		hasNumber = hasNumber || someType(t, isNumber)
		pattern.WriteString("(" + w.writeTexts(t.Distributed(), false /*isWhole*/) + ")" + w.quote(target.texts[i+1]))
	}
	if !hasNumber || w.failed {
		return nil
	}
	expression, err := regexp.Compile(pattern.String() + "$")
	if err != nil {
		// Go has no regular expressions for a fixed text with one half of a surrogate pair.
		return nil
	}
	groups := expression.FindStringSubmatch(getStringLiteralValue(source))
	if groups == nil {
		return nil
	}
	return core.Map(groups[1:], func(text string) *Type { return c.getStringLiteralType(text) })
}

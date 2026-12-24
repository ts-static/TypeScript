package checker

import (
	"fmt"
	"regexp"
	"strings"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
	"github.com/microsoft/TypeScript/tsc/internal/diagnostics"
	"github.com/microsoft/TypeScript/tsc/internal/stringutil"
)

// In ts-static, a text fits a template literal type such as `${double}px` if there is some way to split it into the fixed
// texts and texts that can be read as a value of each placeholder. TypeScript tries only one way, and leaves out `NaN` and the
// infinities, so it rejects texts that a template string of this type can have.
//
// The compiler decides this for the text of a literal type, and `match` at runtime with a regular expression.

// The texts that can be read as a number, in the syntax that the regular expressions of Go and JavaScript share.
const (
	bigintTextPattern  = `[+-]?\d+`
	decimalTextPattern = `[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?`
	doubleTextPattern  = decimalTextPattern + `|NaN|[+-]?Infinity`
)

var numberTexts = map[string]*regexp.Regexp{
	bigintTextPattern:  regexp.MustCompile(`^(?:` + bigintTextPattern + `)$`),
	decimalTextPattern: regexp.MustCompile(`^(?:` + decimalTextPattern + `)$`),
	doubleTextPattern:  regexp.MustCompile(`^(?:` + doubleTextPattern + `)$`),
}

// getPlaceholderPattern returns the pattern of the texts that a placeholder accepts, which is empty if it accepts every text.
// It fails if the placeholder isn't `string` or a type of numbers.
func (c *Checker) getPlaceholderPattern(t *Type) (string, bool) {
	switch {
	case t.flags&TypeFlagsString != 0:
		return "", true
	case t.flags&TypeFlagsNumber != 0:
		return doubleTextPattern, true
	case t.flags&TypeFlagsBigInt != 0:
		return bigintTextPattern, true
	case c.isDecimal(t):
		return decimalTextPattern, true
	}
	return "", false
}

// matchesStaticTemplate reports whether a text fits a template literal type. The second result is false if ts-static has no
// rule of its own for this template.
func (c *Checker) matchesStaticTemplate(text string, target *TemplateLiteralType) (bool, bool) {
	if !c.static {
		return false, false
	}
	patterns := make([]string, len(target.types))
	for i, t := range target.types {
		pattern, ok := c.getPlaceholderPattern(t)
		if !ok {
			return false, false
		}
		patterns[i] = pattern
	}
	if !strings.HasPrefix(text, target.texts[0]) {
		return false, true
	}
	// The positions up to which some way to split the text fits so far.
	positions := make([]bool, len(text)+1)
	positions[len(target.texts[0])] = true
	for i, pattern := range patterns {
		next := make([]bool, len(text)+1)
		for start, reached := range positions {
			if !reached {
				continue
			}
			if pattern == "" {
				for end := start; end <= len(text); end++ {
					next[end] = true
				}
				break
			}
			for end := start + 1; end <= len(text) && strings.IndexByte("+-.0123456789eENaInfity", text[end-1]) >= 0; end++ {
				if !next[end] && numberTexts[pattern].MatchString(text[start:end]) {
					next[end] = true
				}
			}
		}
		fixed := target.texts[i+1]
		positions = make([]bool, len(text)+1)
		for start, reached := range next {
			if reached && strings.HasPrefix(text[start:], fixed) {
				positions[start+len(fixed)] = true
			}
		}
	}
	return positions[len(text)], true
}

// getTemplatePattern returns the source of a regular expression of JavaScript for the texts that fit a template literal type.
func (c *Checker) getTemplatePattern(t *Type) (string, bool) {
	if !c.static || t.flags&TypeFlagsTemplateLiteral == 0 {
		return "", false
	}
	template := t.AsTemplateLiteralType()
	var b strings.Builder
	b.WriteByte('^')
	writeRegularExpressionText(&b, template.texts[0])
	for i, placeholder := range template.types {
		pattern, ok := c.getPlaceholderPattern(placeholder)
		if !ok {
			return "", false
		}
		if pattern != "" {
			b.WriteString("(?:" + pattern + ")")
		} else if !(i > 0 && template.texts[i] == "" && template.types[i-1].flags&TypeFlagsString != 0) {
			// A second one in a row would only make the search slower.
			b.WriteString("[^]*")
		}
		writeRegularExpressionText(&b, template.texts[i+1])
	}
	b.WriteByte('$')
	return b.String(), true
}

func writeRegularExpressionText(b *strings.Builder, text string) {
	for len(text) > 0 {
		r, size := stringutil.DecodeJSStringRune(text)
		switch {
		case r < 0x20 || r == 0x7f || r == 0x2028 || r == 0x2029 || r == 0xfeff || r >= 0xd800 && r <= 0xdfff:
			fmt.Fprintf(b, `\u%04x`, r)
		case strings.ContainsRune(`\^$.*+?()[]{}|/`, r):
			b.WriteByte('\\')
			b.WriteRune(r)
		default:
			b.WriteRune(r)
		}
		text = text[size:]
	}
}

// getTemplateConstraint returns the type that a placeholder of a template literal type must be assignable to.
func (c *Checker) getTemplateConstraint(t *Type) *Type {
	if c.static {
		if decimal := core.Find(c.getBaseConstraintOrType(t).Distributed(), c.isDecimal); decimal != nil {
			return c.getUnionType([]*Type{c.templateConstraintType, decimal})
		}
	}
	return c.templateConstraintType
}

// checkInsertedValue reports a value that JavaScript would turn into a text that is meaningless, or that hides a mistake.
func (c *Checker) checkInsertedValue(node *ast.Node, t *Type) {
	if !c.static || c.isErrorType(t) || t.flags&TypeFlagsAny != 0 {
		return
	}
	constraint := c.getBaseConstraintOrType(t)
	if !everyType(constraint, func(t *Type) bool {
		return t.flags&(TypeFlagsStringLike|TypeFlagsNumberLike|TypeFlagsBigIntLike|TypeFlagsBooleanLike|TypeFlagsNever) != 0 || c.isDecimal(t)
	}) {
		c.error(node, diagnostics.A_value_of_type_0_cannot_be_inserted_into_a_string_when_option_static_is_enabled_Only_a_string_boolean_bigint_double_or_decimal_can, c.TypeToString(t))
	}
}

package printer

import "github.com/microsoft/TypeScript/tsc/internal/ast"

// A Conversion says how to turn a value of one ts-static type into a value of another that has exactly the
// properties of that type. A nil *Conversion leaves the value as it is. Conversions of recursive types refer
// to themselves.
type Conversion struct {
	Kind ConversionKind

	// ConversionKindRecord: the properties of the result.
	// ConversionKindDictionary: the properties that are converted differently from Rest.
	Properties []ConversionProperty

	// ConversionKindDictionary: properties that are undefined are not copied.
	OmitsUndefined bool

	// ConversionKindRecord: the other properties are copied as they are.
	KeepsOthers bool

	// ConversionKindRecord, ConversionKindDictionary: the result inherits nothing. It is only destructured.
	NoPrototype bool

	// ConversionKindArray: the value can also be a string, whose characters are the elements.
	IsString bool

	// ConversionKindArray: the elements that are converted differently from Rest, from the first one.
	// ConversionKindFunction: the parameters of the result.
	Elements []*Conversion

	// ConversionKindArray: the remaining elements.
	// ConversionKindDictionary: the remaining properties.
	// ConversionKindFunction: the rest parameter, if HasRest is set.
	Rest    *Conversion
	HasRest bool

	// ConversionKindFunction
	Result     *Conversion
	DropResult bool // The result has type void

	// ConversionKindFunction, ConversionKindLabel, ConversionKindBind: the label of the result
	HasLabel bool
	Label    int

	// ConversionKindDecimal: the number, if the value of the literal is rounded
	ExactNumber string

	// ConversionKindParts: splits a text with the groups of a regular expression into Elements, which are converted after that.
	Pattern   string
	Slots     []TextSlot // One for each group
	KeepsRest bool       // The value can also be an array, which stays as it is

	// ConversionKindUnion: the first case whose test passes applies. The last case has no test.
	Cases []ConversionCase
}

type ConversionKind int32

const (
	ConversionKindRecord     ConversionKind = iota // Copies the listed properties
	ConversionKindDictionary                       // Copies all properties
	ConversionKindArray
	ConversionKindFunction
	ConversionKindUnion
	ConversionKindVoid    // Replaces the value by undefined
	ConversionKindLabel   // Gives a function another label
	ConversionKindDouble  // Turns a `bigint` into a plain number, and leaves a plain number as it is
	ConversionKindDecimal // Turns a `bigint` or a plain number into a `decimal`
	ConversionKindBigInt  // Turns a plain number into a `bigint`
	ConversionKindBind    // Binds a method to the value that it is read from. This applies only to a property access.
	ConversionKindGet     // Gives undefined for a property that is only inherited. This applies only to a property access.
	ConversionKindParts   // Splits a text into its parts
	ConversionKindVersion // Stands for a conversion that depends on the version of the function, see FunctionVersion
)

// A TextSlot says which part of a text a group of a regular expression matches, and how the part is made from its text.
type TextSlot struct {
	Index int
	Kind  TextSlotKind
}

type TextSlotKind int32

const (
	TextSlotKindText TextSlotKind = iota
	TextSlotKindDouble
	TextSlotKindBigInt
	TextSlotKindDecimal
	TextSlotKindBoolean
	TextSlotKindUndefined
	TextSlotKindNull
)

type ConversionProperty struct {
	Name           string
	Optional       bool // The property may be missing
	OmitsUndefined bool // The result has no such property if it is undefined
	Conversion     *Conversion
}

type ConversionCase struct {
	Test       *ConversionTest
	Conversion *Conversion
}

// A ConversionTest tells the members of a union apart by a difference that JavaScript can observe.
type ConversionTest struct {
	Kind     ConversionTestKind
	Operands []*ConversionTest // ConversionTestKindAll, ConversionTestKindAny, ConversionTestKindProperty, ConversionTestKindEvery, ConversionTestKindEveryOther, ConversionTestKindKnown, ConversionTestKindFunction
	Text     string            // The name of the property or class, the expected result of typeof, or the source of the regular expression
	Value    any               // ConversionTestKindEquals: string | jsnum.Number | bool | jsnum.PseudoBigInt
	Length   int               // ConversionTestKindLonger, ConversionTestKindNotLonger, ConversionTestKindEvery
	Names    []string          // ConversionTestKindEveryOther
	Label    int               // ConversionTestKindLabel
	Class    *ast.Node         // ConversionTestKindInstance: the declaration of a class of the program, or nil for one of the runtime
}

type ConversionTestKind int32

const (
	ConversionTestKindAll ConversionTestKind = iota
	ConversionTestKindAny
	ConversionTestKindProperty   // Applies the only operand to a property
	ConversionTestKindEvery      // Applies the only operand to all elements from the index Length
	ConversionTestKindEveryOther // Applies the only operand to all properties except Names. Without an operand, there are none.
	ConversionTestKindHas        // The property is present
	ConversionTestKindHasNot
	ConversionTestKindLonger // The array has more than Length elements
	ConversionTestKindNotLonger
	ConversionTestKindTypeof
	ConversionTestKindEquals
	ConversionTestKindMatches // The text matches a regular expression
	ConversionTestKindNull
	ConversionTestKindNotNull
	ConversionTestKindUndefined
	ConversionTestKindArray
	ConversionTestKindNotArray
	ConversionTestKindInstance   // The value belongs to a class
	ConversionTestKindNotNominal // The value belongs to no class
	ConversionTestKindLabel      // The function has this label
	ConversionTestKindKnown      // Applies the only operand to a part that has the kind that it expects, or tests for that first
	ConversionTestKindFunction   // The only operand is the body of a function, which can contain this test
)

// A Match says how to emit a call of `match`. The value is tested by the handlers in their order.
type Match struct {
	Handlers []MatchHandler
}

type MatchHandler struct {
	Function *ast.Node
	Test     *ConversionTest // Nil for the last handler
	Argument *Conversion     // Applies to the value
	Result   *Conversion
}

// A FunctionVersion says how to emit a generic function for some type arguments. A file is also one, without type arguments.
type FunctionVersion struct {
	// The position among the versions of the same function. The first one keeps the name of the function.
	Index int
	// The conversions of kind ConversionKindVersion
	Conversions map[*Conversion]*Conversion
	// The calls of `match` that depend on the version
	Matches map[*ast.Node]*Match
	// The versions that the expressions in this function refer to
	Uses map[*ast.Node]*FunctionVersion
	// The versions of the generic functions that are declared in this one, but not in another generic function inside of it
	Versions map[*ast.Node][]*FunctionVersion
	// The function belongs to another file, and this file has a copy of the version.
	IsCopy bool
	// Only for a file: the versions of functions from other files that it uses
	Copies []FunctionCopy
	// Only for a file: references to what it exports for the copies in other files, see GetExportForCopies
	Exports []*ast.IdentifierNode
}

type FunctionCopy struct {
	Function *ast.Node
	Name     *ast.IdentifierNode
	Version  *FunctionVersion
}

// IsInheritedProperty reports whether every object of JavaScript inherits a property with this name.
func IsInheritedProperty(name string) bool {
	switch name {
	case "constructor", "hasOwnProperty", "isPrototypeOf", "propertyIsEnumerable", "toLocaleString", "toString", "valueOf",
		"__defineGetter__", "__defineSetter__", "__lookupGetter__", "__lookupSetter__", "__proto__":
		return true
	}
	return false
}

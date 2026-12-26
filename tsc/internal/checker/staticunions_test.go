package checker

import (
	goast "go/ast"
	"go/parser"
	"go/token"
	"maps"
	"os"
	"path/filepath"
	"slices"
	"strconv"
	"strings"
	"testing"

	"github.com/microsoft/TypeScript/tsc/internal/testutil"
	"gotest.tools/v3/assert"
)

// unionOrderNames are the names whose uses usesOfUnionOrder lists: the reduction that removes subtypes, and CompareTypes with the
// functions that call it to compare two types. What these functions use themselves isn't listed, because it only defines the order.
var unionOrderNames = []string{"UnionReductionSubtype", "CompareTypes", "compareTypeLists", "compareTypeMappers", "compareTypeNames", "compareTypesAndDepth", "compareUnionMembers"}

type unionOrderUse struct {
	count  int    // How often the function uses one of the names. Another use in the same function has to be checked, too.
	reason string // Why this is right in ts-static, or why it doesn't matter there.
}

const (
	reasonValuesConverted = "The value of each operand, element or result is converted to the union, which removes its other properties."
	reasonOnlyInErrors    = "Only for the message of an error"
)

// usesOfUnionOrder lists the functions that use unionOrderNames, with a reason for each. The agent that merges upstream keeps it
// up to date, see "Updating from upstream" in docs/agents/ts-static.md. The advice of TestUsesOfUnionOrder says how.
var usesOfUnionOrder = map[string]unionOrderUse{
	"Checker.addTypesToUnion":     {2, "Has a branch for ts-static, which sorts with compareUnionMembers."},
	"Checker.assertUnionOrder":    {1, "Checks the order of ts-static."},
	"Checker.isTypeSubsetOfUnion": {1, "Has a branch for ts-static, which doesn't expect an order."},
	"findType":                    {2, "Has a branch for ts-static, which searches only the keywords in sorted order."},

	"Checker.getInferTypeParameters":                          {1, "Sorts type parameters that aren't members of a union."},
	"Checker.inferFromMatchingTypes":                          {1, "Sorts the targets of an inference. Arguments are converted to the inferred type, whatever it is."},
	"Checker.getSuggestedTypeForNonexistentStringLiteralType": {1, reasonOnlyInErrors},

	"Checker.getUnionTypeWorker":         {2, "Carries out the reduction that its caller has chosen."},
	"Checker.getForgetfulUnionReduction": {1, "Chooses this reduction only without the option static."},

	"Checker.checkArrayLiteral":          {1, reasonValuesConverted},
	"Checker.checkBinaryLikeExpression":  {2, reasonValuesConverted},
	"Checker.checkConditionalExpression": {1, reasonValuesConverted},
	"Checker.getReturnTypeFromBody":      {3, reasonValuesConverted + " The other two uses are for generators, which ts-static doesn't have."},
	"Checker.resolveMatchCall":           {1, reasonValuesConverted},
	"Checker.getWidenedTypeWithContext":  {1, "The initializer of a declaration is converted to its widened type."},

	"Checker.getCovariantInference":                {1, "Arguments are converted to the inferred type."},
	"Checker.getTypeFromInference":                 {1, "Arguments are converted to the inferred type."},
	"Checker.unionObjectAndArrayLiteralCandidates": {1, "Arguments are converted to the inferred type."},

	"Checker.createCombinedSymbolFromTypes":             {1, reasonOnlyInErrors},
	"Checker.createUnionOfSignaturesForOverloadFailure": {1, reasonOnlyInErrors},

	"Checker.createFinalArrayType":         {1, "ts-static has no arrays whose type grows with each push, because `[]` has the type `[]`."},
	"Checker.getIteratedTypeOrElementType": {3, "Only without the global type Iterable, which the library of ts-static declares."},
	"Checker.getPromisedTypeOfPromiseEx":   {1, "ts-static has no promises."},

	"Checker.getSpreadType":   {1, "Each value that can become the property is converted to this type, see visitSpreadLiteral and getSpreadReader."},
	"Checker.joinSpreadTypes": {1, "The type that getSpreadType gives the property, to which the values are converted."},
}

const unionOrderUsesAdvice = `The uses of UnionReductionSubtype, or of CompareTypes and the functions that call it, have changed.

ts-static changes two rules that code from upstream relies on. Check each function below:

- CompareTypes: the members of a union aren't sorted in ts-static, but have the order in which they are written, see ADR 0004.
  Code that searches a union, or walks through two unions side by side, needs a branch for c.static, such as the one in
  isTypeSubsetOfUnion, or has to call containsType or findType. Code that sorts the members of a union must not do so in
  ts-static. A new function that only compares two types with CompareTypes also belongs in unionOrderNames.
- UnionReductionSubtype: it removes a type with more properties than another one. In ts-static, that is right only if the
  conversion walker (conversionwalker.go) converts each value to the new union. If it doesn't, call
  getForgetfulUnionReduction() instead. To try it, spread such a value after a property that only the removed type has.

Then update usesOfUnionOrder in staticunions_test.go, with a reason for a new entry. Never change only the number. Ask the user
if a new place changes how ts-static behaves. See "Updating from upstream" in docs/agents/ts-static.md.

`

// TestUsesOfUnionOrder finds new code that relies on rules that ts-static changes, which an update from upstream can bring
// without a conflict. It goes by the names of the functions, so that moved or reformatted code doesn't matter.
func TestUsesOfUnionOrder(t *testing.T) {
	t.Parallel()
	paths, err := filepath.Glob("*.go")
	assert.NilError(t, err)
	fileSet := token.NewFileSet()
	counts := make(map[string]int)
	places := make(map[string][]string)
	for _, path := range paths {
		if strings.HasSuffix(path, "_test.go") {
			continue
		}
		source, err := os.ReadFile(path)
		assert.NilError(t, err)
		file, err := parser.ParseFile(fileSet, path, source, parser.SkipObjectResolution)
		assert.NilError(t, err)
		for _, declaration := range file.Decls {
			name := "outside of functions in " + path
			declared := make(map[*goast.Ident]bool)
			if function, ok := declaration.(*goast.FuncDecl); ok {
				name = nameOfFunction(function)
				if slices.Contains(unionOrderNames, name) {
					continue
				}
			}
			goast.Inspect(declaration, func(node goast.Node) bool {
				switch node := node.(type) {
				case *goast.ValueSpec:
					for _, name := range node.Names {
						declared[name] = true
					}
				case *goast.Ident:
					if slices.Contains(unionOrderNames, node.Name) && !declared[node] {
						counts[name]++
						places[name] = append(places[name], fileSet.Position(node.Pos()).String())
					}
				}
				return true
			})
		}
	}
	var changes []string
	for _, name := range slices.Sorted(maps.Keys(counts)) {
		use, listed := usesOfUnionOrder[name]
		switch {
		case !listed:
			changes = append(changes, "new:     "+name+", at "+strings.Join(places[name], ", "))
		case use.count != counts[name]:
			changes = append(changes, "changed: "+name+", with "+strconv.Itoa(counts[name])+" uses instead of "+strconv.Itoa(use.count)+", at "+strings.Join(places[name], ", "))
		}
	}
	for _, name := range slices.Sorted(maps.Keys(usesOfUnionOrder)) {
		if counts[name] == 0 {
			changes = append(changes, "gone:    "+name+". Remove its entry, or rename it with the function.")
		}
		assert.Assert(t, usesOfUnionOrder[name].reason != "", "%s needs a reason", name)
	}
	if len(changes) != 0 {
		t.Fatal(unionOrderUsesAdvice + strings.Join(changes, "\n"))
	}
}

// nameOfFunction returns a name such as `CompareTypes` or `Checker.getUnionType`.
func nameOfFunction(function *goast.FuncDecl) string {
	if function.Recv == nil {
		return function.Name.Name
	}
	receiver := function.Recv.List[0].Type
	if pointer, ok := receiver.(*goast.StarExpr); ok {
		receiver = pointer.X
	}
	if generic, ok := receiver.(*goast.IndexExpr); ok {
		receiver = generic.X
	}
	if name, ok := receiver.(*goast.Ident); ok {
		return name.Name + "." + function.Name.Name
	}
	return function.Name.Name
}

func TestAssertUnionOrder(t *testing.T) {
	t.Parallel()
	c, types := newCompositeTestChecker()
	text, number, symbol := types[0], types[1], types[2]
	record := c.newObjectType(ObjectFlagsInterface, nil)
	create := func(types ...*Type) {
		clear(c.unionTypes) // Only new unions are checked.
		c.getUnionTypeFromSortedList(types, ObjectFlagsNone, nil, nil)
	}

	// Without the option, nothing is checked.
	create(record, symbol)
	create(symbol, symbol)

	c.static = true
	create(text, symbol, number, record)
	create(text, symbol, record, number)
	for _, wrong := range [][]*Type{
		{record, symbol},         // A keyword after a member with a written order
		{symbol, text},           // Keywords that aren't sorted
		{record, record},         // Twice
		{number, record, number}, // Twice, but not next to each other
	} {
		testutil.AssertPanics(t, func() { create(wrong...) }, "Debug failure. False expression: "+unionOrderAdvice)
	}
}

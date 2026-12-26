package checker

import (
	"fmt"
	"slices"
	"strings"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
	"github.com/microsoft/TypeScript/tsc/internal/diagnostics"
	"github.com/microsoft/TypeScript/tsc/internal/printer"
	"github.com/microsoft/TypeScript/tsc/internal/scanner"
)

// In ts-static, a generic function behaves as if it had been written out for each type that it is used with (ADR 0006). Its
// body is checked once, for every type argument. Where the emitted code depends on them, the function is emitted several
// times, once for each group of type arguments that give the same code.
//
//   - conversionWalker records these places as steps, and every use of a generic function, see below.
//   - A functionVersion is a function together with its type arguments. It evaluates the steps, and finds the versions of the
//     functions that are used in the body.
//   - groupVersions finds out which versions behave in the same way.
//
// A file emits the versions of its own functions, and a copy of each version that it needs of a function from another file. So
// what is emitted for a file never depends on the files that import it. The copies can refer to names that the other file
// doesn't export. It exports them for this purpose, see versionexports.go.
//
// A step fails if it still depends on a type parameter. If no step of a function fails while its type parameters are open, one
// version is right for every type argument. The same goes for a use such as `nest({ inner: v })`, whose type argument
// `{ inner: T }` is only known in part. This is why endlessly many type arguments can share a version.

// A genericFunction is a function with type parameters, or a whole file, which has none.
type genericFunction struct {
	node       *ast.Node
	parameters []*Type
	outer      *genericFunction
	inner      []*genericFunction
	// The function is declared by name, and can be emitted several times. Every other function is a value from the start.
	isNamed bool
	steps   []*versionStep
	uses    []*functionUse
}

// A versionStep is a place in a generic function for which the emitted code depends on the type arguments.
type versionStep struct {
	node  *ast.Node
	types []*Type // Everything that it depends on
	// Stands for the result in the conversions of the node. It is nil for a call of `match` and for `===`.
	placeholder *printer.Conversion
	// If the step fails, this is the result. It is right unless the type arguments create a union whose functions need labels,
	// which the signature of the function shows (findChangedLabels).
	hasDefault bool
	fallback   *printer.Conversion
	fallbackOf *printer.Match
	run        func(env *versionEnv) versionResult
}

type versionResult struct {
	conversion *printer.Conversion
	match      *printer.Match
	comparison *printer.Comparison
	problem    *versionProblem
}

type versionProblem struct {
	message *diagnostics.Message
	args    []any
	// The step still depends on a type parameter.
	isOpen bool
}

// A functionUse is a reference to a generic function.
type functionUse struct {
	node   *ast.Node
	target *genericFunction
	// The type arguments, which can depend on the type parameters around the use. They are nil if the function is used as a
	// value that is still generic.
	arguments []*Type
	// The node is a module that is used as a value, which stores this function of it.
	member   string
	reported bool
}

// A versionEnv says what the type parameters stand for in one version of a function.
type versionEnv struct {
	key        string
	parameters []*Type // Those of the outer functions come first
	arguments  []*Type
	mapper     *TypeMapper
}

type functionVersion struct {
	function *genericFunction
	outer    *versionEnv
	env      *versionEnv
	results  []versionResult
	uses     []*functionVersion // In the order of function.uses. Nil if the function is imported.
	values   []*functionVersion // The generic functions inside of this one that aren't named
	group    int
	output   *printer.FunctionVersion
}

const (
	// A function that needs more versions than this is taken to need ever more.
	maxVersions = 50
	// The same for the types that have to be looked at to find out whether one version is enough.
	maxOpenVersions = 50
	// This is never reached if the limits above work.
	maxVersionsOfFile = 10000
)

func (e *versionEnv) extend(c *Checker, parameters []*Type, arguments []*Type) *versionEnv {
	if len(parameters) == 0 {
		return e
	}
	result := &versionEnv{parameters: slices.Concat(e.parameters, parameters), arguments: slices.Concat(e.arguments, arguments)}
	result.key = fmt.Sprint(core.Map(result.parameters, func(t *Type) TypeId { return t.id }), core.Map(result.arguments, func(t *Type) TypeId { return t.id }))
	if existing := c.versionEnvs[result.key]; existing != nil {
		return existing
	}
	if c.versionEnvs == nil {
		c.versionEnvs = make(map[string]*versionEnv)
	}
	c.versionEnvs[result.key] = result
	result.mapper = newTypeMapper(result.parameters, result.arguments)
	return result
}

func (e *versionEnv) fill(c *Checker, t *Type) *Type {
	if e == nil || e.mapper == nil {
		return t
	}
	return c.getReducedType(c.instantiateType(t, e.mapper))
}

// A versionFinder finds the versions of the functions in a file.
type versionFinder struct {
	c        *Checker
	file     *genericFunction
	versions map[string]*functionVersion
	// All versions of the functions in this file, in the order in which they are found.
	order []*functionVersion
	// Whether one version is enough, by the key of a version and the type parameters that are open.
	settled map[string]bool
	// Functions that need ever more versions. This is not kept for other files, whose errors would depend on it.
	endless map[*genericFunction]bool
	// The type arguments of the versions of a function that are being created inside of each other.
	nesting map[*genericFunction][]*versionEnv
	// Functions of other files for which explore was called
	explored map[*genericFunction]bool
	// The result of canBeCopied
	copied map[*genericFunction]bool
	// There is an error because a function is used while it is still generic, so its open steps need no other error.
	reportedOpen bool
}

func (c *Checker) mentionsAny(t *Type, parameters []*Type) bool {
	if len(parameters) == 0 || !c.couldContainTypeVariables(t) {
		return false
	}
	return c.instantiateType(t, newTypeMapper(parameters, core.Map(parameters, func(*Type) *Type { return c.neverType }))) != t
}

// mentionsOpenParameter reports whether some type still depends on a type parameter after the type arguments are filled in.
func (c *Checker) mentionsOpenParameter(env *versionEnv, types []*Type) bool {
	var parameters []*Type
	for _, function := range c.genericFunctions {
		if function != nil {
			parameters = append(parameters, function.parameters...)
		}
	}
	return core.Some(types, func(t *Type) bool { return c.mentionsAny(env.fill(c, t), parameters) })
}

func versionKey(function *genericFunction, env *versionEnv) string {
	return fmt.Sprintf("%p %s", function, env.key)
}

// runStep evaluates a step of a function for some type arguments.
func (f *versionFinder) runStep(step *versionStep, env *versionEnv) versionResult {
	c := f.c
	key := versionStepKey{step, env}
	if result, ok := c.versionResults[key]; ok {
		return result
	}
	p := &conversionPlanner{c: c}
	fill := func(t *Type) *Type { return env.fill(c, t) }
	var result versionResult
	for _, t := range step.types {
		p.searchParts(t, true /*functions*/, false /*limit*/, func(part *Type) bool {
			if !p.changesWithOmit(part, fill) {
				return false
			}
			result.problem = &versionProblem{message: diagnostics.With_these_type_arguments_type_0_becomes_1_which_this_generic_function_cannot_produce, args: []any{c.TypeToString(part), c.TypeToString(fill(part))}}
			return true
		})
	}
	if result.problem == nil {
		result = step.run(env)
		if result.problem != nil && result.problem.isOpen && step.hasDefault {
			result = versionResult{conversion: step.fallback, match: step.fallbackOf}
		}
	}
	if c.versionResults == nil {
		c.versionResults = make(map[versionStepKey]versionResult)
	}
	c.versionResults[key] = result
	return result
}

type versionStepKey struct {
	step *versionStep
	env  *versionEnv
}

// isSettled reports whether the behaviour of a function doesn't depend on type parameters that are still open.
func (f *versionFinder) isSettled(function *genericFunction, env *versionEnv, open []*Type) bool {
	assumed := make(map[string]bool)
	if !f.checkSettled(function, env, open, assumed) {
		return false
	}
	// Each of these only relied on the others.
	for key := range assumed {
		f.settled[key] = true
	}
	return true
}

// checkSettled is isSettled as long as the versions in assumed are settled, to which it adds those that it relies on.
func (f *versionFinder) checkSettled(function *genericFunction, env *versionEnv, open []*Type, assumed map[string]bool) bool {
	c := f.c
	// This finds the steps if it is a function of another file.
	c.getConversionsOfFile(ast.GetSourceFileOfNode(function.node))
	open = slices.Compact(slices.SortedFunc(slices.Values(open), func(a *Type, b *Type) int { return int(a.id) - int(b.id) }))
	ids := core.Map(open, func(t *Type) TypeId { return t.id })
	key := versionKey(function, env) + fmt.Sprint(ids)
	if settled, ok := f.settled[key]; ok {
		return settled
	}
	if assumed[key] {
		return true
	}
	if len(assumed) >= maxOpenVersions {
		return false
	}
	assumed[key] = true
	result := core.Every(function.steps, func(step *versionStep) bool {
		result := f.runStep(step, env)
		return result.problem == nil || !result.problem.isOpen ||
			!core.Some(step.types, func(t *Type) bool { return c.mentionsAny(env.fill(c, t), open) })
	}) && core.Every(function.inner, func(inner *genericFunction) bool {
		return inner.isNamed || f.checkSettled(inner, env.extend(c, inner.parameters, inner.parameters), slices.Concat(open, inner.parameters), assumed)
	}) && core.Every(function.uses, func(use *functionUse) bool {
		return core.Some(f.getEnvsOfUse(use, function, env), func(target envOfUse) bool {
			// Another choice must not rely on what this one assumed.
			attempt := make(map[string]bool)
			for key := range assumed {
				attempt[key] = true
			}
			if !f.checkSettled(use.target, target.env, slices.Concat(open, target.open), attempt) {
				return false
			}
			for key := range attempt {
				assumed[key] = true
			}
			return true
		})
	})
	if !result {
		// More assumptions would not help.
		f.settled[key] = false
	}
	return result
}

// findOpenComparison returns the first `===` because of which a function isn't settled, also in the functions that it uses, or nil if
// there is none.
func (f *versionFinder) findOpenComparison(function *genericFunction, env *versionEnv, open []*Type, seen map[string]bool) *versionStep {
	c := f.c
	key := versionKey(function, env)
	if seen[key] || len(seen) >= maxOpenVersions {
		return nil
	}
	seen[key] = true
	for _, step := range function.steps {
		if step.placeholder != nil || !ast.IsBinaryExpression(step.node) {
			continue
		}
		if result := f.runStep(step, env); result.problem != nil && result.problem.isOpen && core.Some(step.types, func(t *Type) bool { return c.mentionsAny(env.fill(c, t), open) }) {
			return step
		}
	}
	for _, inner := range function.inner {
		if inner.isNamed {
			continue
		}
		if step := f.findOpenComparison(inner, env.extend(c, inner.parameters, inner.parameters), slices.Concat(open, inner.parameters), seen); step != nil {
			return step
		}
	}
	for _, use := range function.uses {
		envs := f.getEnvsOfUse(use, function, env)
		if core.Some(envs, func(target envOfUse) bool {
			return f.isSettled(use.target, target.env, slices.Concat(open, target.open))
		}) {
			continue
		}
		target := envs[len(envs)-1]
		if step := f.findOpenComparison(use.target, target.env, slices.Concat(open, target.open), seen); step != nil {
			return step
		}
	}
	return nil
}

type envOfUse struct {
	env *versionEnv
	// The type parameters that are left open, although the version knows them.
	open []*Type
}

// getEnvsOfUse returns the type arguments for which the function of a use can be compiled, from the least to the most that is
// known about them. The first one for which the function is settled is right, and otherwise the last one.
func (f *versionFinder) getEnvsOfUse(use *functionUse, function *genericFunction, env *versionEnv) []envOfUse {
	c := f.c
	target := use.target
	outer := f.getOuterEnv(target, env)
	open := envOfUse{outer.extend(c, target.parameters, target.parameters), target.parameters}
	if use.arguments == nil {
		return []envOfUse{open}
	}
	known := envOfUse{env: outer.extend(c, target.parameters, core.Map(use.arguments, func(t *Type) *Type { return env.fill(c, t) }))}
	if f.findChangedLabels(target, known.env) != nil {
		return []envOfUse{known}
	}
	count := len(env.parameters) - len(function.parameters)
	partly := &versionEnv{}
	if count > 0 {
		partly = partly.extend(c, env.parameters[:count], env.arguments[:count])
	}
	partly = partly.extend(c, function.parameters, function.parameters)
	arguments := core.Map(use.arguments, func(t *Type) *Type { return partly.fill(c, t) })
	return []envOfUse{open, {outer.extend(c, target.parameters, arguments), function.parameters}, known}
}

// getOuterEnv returns the part of the type arguments that belongs to the functions around the target.
func (f *versionFinder) getOuterEnv(target *genericFunction, env *versionEnv) *versionEnv {
	count := 0
	for outer := target.outer; outer != nil; outer = outer.outer {
		count += len(outer.parameters)
	}
	if count == 0 {
		return &versionEnv{}
	}
	return (&versionEnv{}).extend(f.c, env.parameters[:count], env.arguments[:count])
}

func (f *versionFinder) findChangedLabels(function *genericFunction, env *versionEnv) *labelChange {
	c := f.c
	arguments := env.arguments[len(env.arguments)-len(function.parameters):]
	if slices.Equal(arguments, function.parameters) {
		return nil
	}
	signature := c.getSignatureInstantiation(c.getSignatureOfGenericFunction(function.node), arguments, false, nil)
	return (&conversionPlanner{c: c}).findChangedLabels(signature)
}

// selectEnv returns the type arguments for which the function of a use is compiled.
func (f *versionFinder) selectEnv(use *functionUse, function *genericFunction, env *versionEnv) *versionEnv {
	envs := f.getEnvsOfUse(use, function, env)
	for _, candidate := range envs[:len(envs)-1] {
		if f.isSettled(use.target, candidate.env, candidate.open) {
			return candidate.env
		}
	}
	return envs[len(envs)-1].env
}

type versionVisit struct {
	function *genericFunction
	env      *versionEnv
	// The last use in this file that led here
	use *functionUse
}

// explore finds the versions that a function needs while its own type parameters are open, and reports a use that needs ever
// more of them.
func (f *versionFinder) explore(function *genericFunction, env *versionEnv) {
	endless := f.findEndless(function, env, func(*genericFunction) {})
	if endless == nil {
		return
	}
	involvesFile := f.isLocal(endless.function)
	if !involvesFile {
		// If only other files are involved, they have the error.
		env := f.getOuterEnv(endless.function, endless.env).extend(f.c, endless.function.parameters, endless.function.parameters)
		f.findEndless(endless.function, env, func(function *genericFunction) { involvesFile = involvesFile || f.isLocal(function) })
	}
	f.endless[endless.function] = true
	if involvesFile && endless.use != nil {
		f.reportEndless(endless.use, endless.function, endless.env)
	}
}

// findEndless returns the first version that exceeds the limit, or nil. It calls visit for every function that is used.
func (f *versionFinder) findEndless(function *genericFunction, env *versionEnv, visit func(function *genericFunction)) *versionVisit {
	seen := make(map[string]bool)
	counts := make(map[*genericFunction]int)
	queue := []versionVisit{{function: function, env: env}}
	for len(queue) != 0 {
		current := queue[0]
		queue = queue[1:]
		key := versionKey(current.function, current.env)
		if seen[key] || f.endless[current.function] {
			continue
		}
		seen[key] = true
		visit(current.function)
		counts[current.function]++
		if counts[current.function] > maxVersions {
			return &current
		}
		for _, use := range current.function.uses {
			if use.arguments != nil && f.isEmittedHere(use.target) {
				queue = append(queue, versionVisit{use.target, f.selectEnv(use, current.function, current.env), core.IfElse(f.isLocal(current.function), use, current.use)})
			}
		}
	}
	return nil
}

func (f *versionFinder) reportEndless(use *functionUse, function *genericFunction, env *versionEnv) {
	arguments := env.arguments[len(env.arguments)-len(function.parameters):]
	f.c.error(use.node, diagnostics.X_0_would_need_versions_for_ever_larger_types_such_as_1, scanner.GetTextOfNode(use.node), strings.Join(core.Map(arguments, f.c.TypeToString), ", "))
}

func (f *versionFinder) isLocal(function *genericFunction) bool {
	return ast.GetSourceFileOfNode(function.node) == f.file.node.AsSourceFile()
}

// isForeign reports whether a function is declared by another file, and not by a function that is copied from there.
func (f *versionFinder) isForeign(function *genericFunction) bool {
	if f.isLocal(function) {
		return false
	}
	// This finds the function around it, and its steps.
	f.c.getConversionsOfFile(ast.GetSourceFileOfNode(function.node))
	return ast.IsSourceFile(function.outer.node)
}

// isEmittedHere reports whether this file emits the versions of a function that it uses. It imports a function of another file
// if one version is right for every type argument.
func (f *versionFinder) isEmittedHere(function *genericFunction) bool {
	return f.isLocal(function) || f.canBeCopied(function)
}

// checkFunction reports the errors that don't depend on the callers of a function.
func (f *versionFinder) checkFunction(function *genericFunction, outer *versionEnv) {
	c := f.c
	env := outer.extend(c, function.parameters, function.parameters)
	getOpenEnv := func(function *genericFunction) *versionEnv {
		return f.getOuterEnv(function, env).extend(c, function.parameters, function.parameters)
	}
	isSettled := func(function *genericFunction) bool {
		return f.isSettled(function, getOpenEnv(function), function.parameters)
	}
	report := func(node *ast.Node, function *genericFunction, message *diagnostics.Message, args ...any) {
		diagnostic := c.error(node, message, args...)
		if step := f.findOpenComparison(function, getOpenEnv(function), function.parameters, make(map[string]bool)); step != nil {
			operator := step.node.AsBinaryExpression().OperatorToken.Kind
			diagnostic.AddRelatedInfo(createDiagnosticForNode(step.node, diagnostics.The_type_arguments_decide_whether_a_literal_in_the_types_0_and_1_can_equal_another_type_of_number_in_this_comparison_with_2,
				c.TypeToString(step.types[0]), c.TypeToString(step.types[1]), scanner.TokenToString(operator)))
		}
	}
	if !function.isNamed && len(function.parameters) != 0 && !isSettled(function) {
		f.reportedOpen = true
		report(function.node, function, diagnostics.A_function_that_is_still_generic_cannot_be_stored_or_passed_if_its_behavior_depends_on_the_type_arguments)
	}
	var reportedModule *ast.Node
	for _, use := range function.uses {
		if use.arguments == nil && !isSettled(use.target) {
			use.reported = true
			f.reportedOpen = true
			if use.member != "" {
				if use.node == reportedModule {
					continue
				}
				reportedModule = use.node
				report(use.node, use.target, diagnostics.X_0_cannot_be_used_as_a_value_because_its_function_1_is_still_generic_and_its_behavior_depends_on_the_type_arguments, scanner.GetTextOfNode(use.node), use.member)
				continue
			}
			report(use.node, use.target, diagnostics.A_function_that_is_still_generic_cannot_be_stored_or_passed_if_its_behavior_depends_on_the_type_arguments)
		}
	}
	if len(function.parameters) != 0 {
		f.explore(function, env)
	}
	for _, inner := range function.inner {
		f.checkFunction(inner, env)
	}
}

// create returns the version of a function for some type arguments. Its problems are reported at the use in the file that
// needed it.
func (f *versionFinder) create(function *genericFunction, outer *versionEnv, env *versionEnv, root *functionUse) *functionVersion {
	c := f.c
	key := versionKey(function, env)
	if version := f.versions[key]; version != nil {
		return version
	}
	version := &functionVersion{function: function, outer: outer, env: env}
	f.versions[key] = version
	f.order = append(f.order, version)
	if len(f.versions) > maxVersionsOfFile && root != nil {
		f.endless[function] = true
		f.reportEndless(root, function, env)
	}
	if f.endless[function] {
		for _, step := range function.steps {
			c.setMatchReported(step.node)
		}
		return version
	}
	for _, step := range function.steps {
		result := f.runStep(step, env)
		isOpen := result.problem != nil && result.problem.isOpen && c.mentionsOpenParameter(env, step.types)
		if result.problem != nil && (!isOpen || f.reportedOpen) {
			c.setMatchReported(step.node)
		}
		if result.problem != nil && !isOpen {
			if root == nil {
				// The function is emitted although nothing in this file calls it.
				c.error(step.node, result.problem.message, result.problem.args...)
			} else if !root.reported {
				root.reported = true
				c.error(root.node, result.problem.message, result.problem.args...)
			}
		}
		version.results = append(version.results, result)
	}
	for _, inner := range function.inner {
		// A named function is always emitted, also if it isn't used.
		if open := env.extend(c, inner.parameters, inner.parameters); !inner.isNamed || f.isSettled(inner, open, inner.parameters) {
			value := f.create(inner, env, open, root)
			if !inner.isNamed {
				version.values = append(version.values, value)
			}
		}
	}
	// The function was explored while its type parameters are open. If their labels change (findChangedLabels), it can still need
	// ever more versions.
	if len(f.nesting[function]) >= maxVersions && root != nil {
		f.endless[function] = true
		if !root.reported {
			root.reported = true
			// The first larger type is the easiest to read.
			f.reportEndless(root, function, f.nesting[function][1])
		}
		return version
	}
	f.nesting[function] = append(f.nesting[function], env)
	defer func() { f.nesting[function] = f.nesting[function][:len(f.nesting[function])-1] }()
	for _, use := range function.uses {
		version.uses = append(version.uses, f.createForUse(use, version, core.IfElse(root == nil || len(env.parameters) == 0, use, root)))
	}
	return version
}

func (f *versionFinder) createForUse(use *functionUse, version *functionVersion, root *functionUse) *functionVersion {
	c := f.c
	target := use.target
	open := f.getOuterEnv(target, version.env).extend(c, target.parameters, target.parameters)
	if f.isForeign(target) && !f.explored[target] {
		f.explored[target] = true
		f.explore(target, open)
	}
	env := f.selectEnv(use, version.function, version.env)
	if use.arguments != nil {
		if change := f.findChangedLabels(target, env); change != nil && change.isError && root != nil && !root.reported {
			root.reported = true
			problem := change.problem(c)
			c.error(root.node, problem.message, problem.args...)
		}
	}
	if f.isForeign(target) && (env == open || !f.canBeCopied(target)) {
		// The function itself is right, and is imported.
		return nil
	}
	return f.create(target, f.getOuterEnv(target, version.env), env, root)
}

// groupVersions gives the same number to all versions that behave in the same way. Two versions differ if one of their steps
// does, or if they use functions whose versions differ.
func (f *versionFinder) groupVersions() {
	number := func(key func(version *functionVersion) string) int {
		groups := make(map[string]int)
		numbers := core.Map(f.order, func(version *functionVersion) int {
			key := key(version)
			if _, ok := groups[key]; !ok {
				groups[key] = len(groups)
			}
			return groups[key]
		})
		for i, version := range f.order {
			version.group = numbers[i]
		}
		return len(groups)
	}
	count := number(func(version *functionVersion) string {
		var w resultWriter
		fmt.Fprintf(&w.text, "%p", version.function)
		for _, result := range version.results {
			w.writeResult(result)
		}
		return w.text.String()
	})
	for {
		next := number(func(version *functionVersion) string {
			group := func(version *functionVersion) int {
				if version == nil {
					return -1
				}
				return version.group
			}
			return fmt.Sprint(version.group, core.Map(version.uses, group), core.Map(version.values, group))
		})
		if next == count {
			return
		}
		count = next
	}
}

// getVersionsOfFile finds the versions of all functions in a file, and reports the errors that this leads to.
func (c *Checker) getVersionsOfFile(file *ast.SourceFile) *printer.FunctionVersion {
	if version, ok := c.versionsOfFile[file]; ok {
		return version
	}
	c.getConversionsOfFile(file)
	function := c.genericFunctions[file.AsNode()]
	f := &versionFinder{c: c, file: function, versions: make(map[string]*functionVersion), settled: make(map[string]bool), endless: make(map[*genericFunction]bool), nesting: make(map[*genericFunction][]*versionEnv), explored: make(map[*genericFunction]bool), copied: make(map[*genericFunction]bool)}
	f.checkFunction(function, &versionEnv{})
	root := f.create(function, &versionEnv{}, &versionEnv{}, nil)
	f.groupVersions()

	// The first version of a group is emitted for all of them. Other files import the one that is right for every type argument,
	// so it has to keep the name.
	slices.SortStableFunc(f.order, func(a *functionVersion, b *functionVersion) int {
		rank := func(version *functionVersion) int {
			return core.IfElse(slices.Equal(version.env.parameters, version.env.arguments), 0, 1)
		}
		return rank(a) - rank(b)
	})
	type functionInEnv struct {
		function *genericFunction
		outer    string
	}
	versions := make(map[functionInEnv][]*functionVersion)
	for _, version := range f.order {
		key := functionInEnv{version.function, version.outer.key}
		index := slices.IndexFunc(versions[key], func(other *functionVersion) bool { return other.group == version.group })
		if index < 0 {
			version.output = &printer.FunctionVersion{Index: len(versions[key])}
			versions[key] = append(versions[key], version)
			if len(version.function.parameters) != 0 && f.isForeign(version.function) {
				version.output.IsCopy = true
				node := version.function.node
				name := node.Name()
				if !ast.IsFunctionDeclaration(node) {
					name = ast.WalkUpParenthesizedExpressions(node.Parent).Name()
				}
				root.output.Copies = append(root.output.Copies, printer.FunctionCopy{Function: node, Name: name, Version: version.output})
			}
		} else {
			version.output = versions[key][index].output
		}
	}
	for _, version := range f.order {
		output := version.output
		if output.Conversions != nil {
			continue
		}
		output.Conversions = make(map[*printer.Conversion]*printer.Conversion)
		output.Matches = make(map[*ast.Node]*printer.Match)
		output.Comparisons = make(map[*ast.Node]*printer.Comparison)
		output.Uses = make(map[*ast.Node]*printer.FunctionVersion)
		output.Versions = make(map[*ast.Node][]*printer.FunctionVersion)
		for i, result := range version.results {
			if step := version.function.steps[i]; step.placeholder != nil {
				output.Conversions[step.placeholder] = result.conversion
			} else if ast.IsBinaryExpression(step.node) {
				output.Comparisons[step.node] = result.comparison
			} else {
				output.Matches[step.node] = result.match
			}
		}
		for i, use := range version.uses {
			if use != nil {
				output.Uses[version.function.uses[i].node] = use.output
			}
		}
		for _, inner := range version.function.inner {
			output.Versions[inner.node] = core.Map(versions[functionInEnv{inner, version.env.key}], func(version *functionVersion) *printer.FunctionVersion { return version.output })
		}
	}
	root.output.Exports = f.getExportsForCopies()
	if c.versionsOfFile == nil {
		c.versionsOfFile = make(map[*ast.SourceFile]*printer.FunctionVersion)
	}
	c.versionsOfFile[file] = root.output
	return root.output
}

// A resultWriter writes the results of steps as text, which is the same for the same emitted code.
type resultWriter struct {
	text  strings.Builder
	known map[any]int
}

// enter writes the number of a node that was written before, or gives it one.
func (w *resultWriter) enter(node any) bool {
	if number, ok := w.known[node]; ok {
		fmt.Fprintf(&w.text, "#%d;", number)
		return false
	}
	if w.known == nil {
		w.known = make(map[any]int)
	}
	w.known[node] = len(w.known)
	return true
}

func (w *resultWriter) writeResult(result versionResult) {
	w.text.WriteString("\n")
	if result.problem != nil {
		w.text.WriteString("!")
		return
	}
	w.writeConversion(result.conversion)
	w.writeComparison(result.comparison)
	if result.match != nil {
		for _, handler := range result.match.Handlers {
			fmt.Fprintf(&w.text, "%p", handler.Function)
			w.writeTest(handler.Test)
			w.writeConversion(handler.Argument)
			w.writeConversion(handler.Result)
		}
	}
}

func (w *resultWriter) writeConversion(conversion *printer.Conversion) {
	if conversion == nil {
		w.text.WriteString("-")
		return
	}
	if !w.enter(conversion) {
		return
	}
	fmt.Fprintf(&w.text, "(%d %t %t %t %t %t %t %t %d %q", conversion.Kind, conversion.OmitsUndefined, conversion.KeepsOthers, conversion.NoPrototype, conversion.IsString, conversion.HasRest, conversion.DropResult, conversion.HasLabel, conversion.Label, conversion.ExactNumber)
	for _, property := range conversion.Properties {
		fmt.Fprintf(&w.text, "%q %t %t", property.Name, property.Optional, property.OmitsUndefined)
		w.writeConversion(property.Conversion)
	}
	w.text.WriteString("|")
	for _, element := range conversion.Elements {
		w.writeConversion(element)
	}
	w.text.WriteString("|")
	w.writeConversion(conversion.Rest)
	w.writeConversion(conversion.Result)
	for _, conversionCase := range conversion.Cases {
		w.writeTest(conversionCase.Test)
		w.writeConversion(conversionCase.Conversion)
	}
	w.text.WriteString(")")
}

func (w *resultWriter) writeComparison(comparison *printer.Comparison) {
	if comparison == nil {
		w.text.WriteString("-")
		return
	}
	if !w.enter(comparison) {
		return
	}
	fmt.Fprintf(&w.text, "<%t %v %q", comparison.IsLoose, comparison.Literals, comparison.Values)
	for _, part := range comparison.Parts {
		fmt.Fprintf(&w.text, "%q", part.Name)
		w.writeComparison(part.Comparison)
	}
	w.text.WriteString("|")
	w.writeComparison(comparison.Rest)
	for _, other := range comparison.Others {
		w.writeComparison(other)
	}
	w.text.WriteString(">")
}

func (w *resultWriter) writeTest(test *printer.ConversionTest) {
	if test == nil {
		w.text.WriteString("-")
		return
	}
	if !w.enter(test) {
		return
	}
	fmt.Fprintf(&w.text, "[%d %q %p %T %v %d %q %d", test.Kind, test.Text, test.Class, test.Value, test.Value, test.Length, test.Names, test.Label)
	for _, operand := range test.Operands {
		w.writeTest(operand)
	}
	w.text.WriteString("]")
}

// GetVersions returns the version of a file, which contains the versions of the functions in it.
func (r *EmitResolver) GetVersions(file *ast.SourceFile) *printer.FunctionVersion {
	r.checkerMu.Lock()
	defer r.checkerMu.Unlock()
	if !r.checker.static || file.IsDeclarationFile {
		return nil
	}
	return r.checker.getVersionsOfFile(file)
}

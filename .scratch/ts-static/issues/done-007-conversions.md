# Conversions drop undeclared properties

Status: resolved
Milestone: 1
Blocked by: 03

Spec: `.scratch/ts-static/spec.md`

## What to build

Using a value at a type with fewer properties yields a new value with exactly the target's properties.

- Add a transform that runs before types are erased (`getScriptTransformers` in `compiler/emitter.go`) and asks the checker for source and target types
- Cover every place a value meets an expected type: declarations, arguments, returns, properties, array elements, spreads, conditional expressions
- Convert inside arrays, and wrap functions so arguments and results are converted
- Emit nothing extra when no property would be dropped
- Handle recursive types without endless expansion
- Converting a function to one that returns `void` drops the result, so `void` is always `undefined`
- Only unions with exclusive members are part of this ticket. Other unions are ticket 13, and conversions that depend on `T` are ticket 14.

This is the riskiest ticket. Start with objects and declarations to prove the approach.

## Done when

- [x] With `o = { x: 1, y: "s" }`, `p: { x } = o` is `{ x: 1 }`, `q: { x; y?: double } = p` is `{ x: 1 }` and `{ y: 5, ...p }` is `{ y: 5, x: 1 }`
- [x] A function result does not leak undeclared properties
- [x] The optional-parameter hole through two function conversions no longer gives a false type
- [x] Calling `e: () => void = () => "s"` gives `undefined`
- [x] Programs without dropped properties emit no conversion code

## Comments

- The checker plans every conversion (`checker/conversions.go`) and finds the places that need one (`checker/conversionwalker.go`). The transform (`tstransforms/conversions.go`) only emits the plans. So an unsupported conversion is an ordinary error, also with `noEmit`.
- Each plan becomes one function at the end of the file. A plan is recorded before it is filled in, so a recursive type becomes a function that calls itself. In files that aren't modules, the names contain a hash, because these functions are global.
- TypeScript also forgets properties without comparing types: in `[o, p]`, `c ? o : p`, `??`, `||`, inferred results, and reads or calls through `T extends …`. These convert too. Where a value can't be converted in place (defaults in destructuring, computed keys, calls on a union of functions, joins in control flow), the union keeps all its members instead.
- A function is wrapped when it has optional or rest parameters that the target doesn't declare. A callback with fewer parameters stays as it is.
- Tickets 07, 13 and 14 stay separate. What 13 and 14 add is an error until then, so no accepted program changes its meaning later.
- Converting between different kinds of values, such as a string to `{ length: … }`, is an error.
- `this` is an error, because a conversion can remove the properties it refers to.
- `number` stands in for `double` in the tests until ticket 04.
- Checked with random programs, about 7,000 of them with two conversions in a row or through a generic function: every result had exactly its declared type. The generator is not part of the repo.
- Not covered: `let`, classes and other features that ticket 02 removes. Plain assignments do convert.

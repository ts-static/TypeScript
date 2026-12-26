# Overloaded functions

Status: ready-for-agent
Kind: feature
Milestone: 1b
Blocked by: 93, 138

Spec: `.scratch/ts-static/spec.md`
Read: ticket 134 "Decided", type theory "Overloaded functions", spec "Type system"

## What to build

A function can have several types at once. It is written as several functions with the same name, each with its own body, or as a function whose type is an intersection of function types. The rules are under "Overloaded functions" in `docs/ts-static/type-theory.md`.

- The signatures are read like the handlers of a `match`: a later one only speaks about the values that the earlier ones don't take. Their parameter types can overlap (ticket 134, which reversed the earlier decision).
- An argument can convert to several signatures, such as `{ x: 1, y: 2 }` to `{ x: 1 }` and `{ y: 2 }`, or `3` to `bigint` and `double`. The three rules for a union decide (ticket 152): a signature whose parameter has exactly the type of the argument, otherwise the first one that takes it, and an error if a later one would keep something of the argument that is lost. **Proposed**, not confirmed by the user: that the first of these rules holds here too. Ticket 152 only says "the same rules". So `{ x: 1, y: 2 }` is an error, and `3` takes the first signature. A signature whose parameter type converts to that of an earlier one is an error, as in a union.
- Functions with the same name directly after each other are one overloaded function: `function area({ radius }: Circle) { … }` and `function area({ side }: Square) { … }`. A call runs the first body whose parameters the arguments fit. TypeScript reports 2393 for them today. Ticket 134 has the details.
- Emit one JavaScript function, which tests the arguments like a `match`. For several parameters, all of them decide together.
- A list of signatures without bodies is an error that suggests a body for each
- Check a single body with an intersection type against every signature: at each `return`, the result must convert to the result type of the signature that takes the value
- A call picks the first signature for each member of the argument's type, and its type is the union of their results. If an earlier signature can take the converted argument for some values, its result is included. TypeScript rejects such a call when the argument is a union.
- Converting to an intersection of functions, and from one
- Infer overloads for functions that return a `boolean`, such as `(x: string | undefined) => x !== undefined`, which gets the type `((x: undefined) => false) & ((x: string) => true)`. Testing the result of a call narrows its argument.

Ticket 02 reports "Overloads are not supported yet" (`checkOverloads`, `checkInterface` and `checkTypeNode` in `checker/staticrules.go`) and switches off the predicates that TypeScript infers (`getTypePredicateFromBody`). This ticket replaces both. Written `x is T` predicates stay errors.

**Decided** in ticket 134: the inference works with any number of `return`s, for comparisons with `null`, `undefined` and literals, and `: boolean` switches it off.

Not part of this ticket: `xs.filter(isDefined)` returning an array of the narrowed type. Its result type has to be computed from the callback's type, which belongs in milestone 4.

Ticket 93 gives conversions and `match` one way to test which member a value belongs to. Overloads should use it, so build 93 first.

## Done when

- [ ] `area` from ticket 134 works with inferred result types, and so do a function with two parameters, one that calls itself, and a method
- [ ] A body that is never reached, a function with the same name further away, and a list of signatures without bodies are errors
- [ ] An exported overloaded function works in another file, also in its `.d.ts` file
- [ ] An arrow function of type `((x: string) => string) & ((x: double) => double)` can't return a `double` for a `string`
- [ ] `f(v)` with `v: string | double` has type `string | double`
- [ ] `letter` from ticket 134 works, `letter(order)` includes both results, and storing it as `(order: Order) => "reminder"` is an error
- [ ] With signatures for `{ x: bigint; y?: double }` and `{ x: bigint }`, a call with a `{ x: bigint; y: string }` includes both results, because the argument has lost its `y` when the body tests it
- [ ] Signatures that differ only in the type of a function parameter are an error
- [ ] With `f(x: double): "d"; f(x: bigint): "b"`, `f(3)` is `"d"`, and `"b"` in the other order
- [ ] A call with `{ x: 1, y: 2 }` is an error for signatures with `{ x: 1 }` and `{ y: 2 }`
- [ ] `{ x: 1 }` before `{ x: 1; y: 2 }` is an error, and allowed in the other order
- [ ] `isDefined(v) ? v : "none"` narrows `v`, and so does `x !== undefined && x !== ""` in the true branch only
- [ ] `(x: string) => x === "a"` narrows: `"a"` gives `true`, and every other `string` gives `false`
- [ ] `isFilled` narrows when it is written with two `return`s, and doesn't with `: boolean`
- [ ] A comparison that finds no end is an error that says so, as `isEndlessComparison` does since ticket 74

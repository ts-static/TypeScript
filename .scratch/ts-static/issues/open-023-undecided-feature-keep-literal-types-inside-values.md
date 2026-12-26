# Rethink the widening of literals inside values

Status: needs-triage
Kind: feature
Milestone: 1b
Blocked by: 22

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Generic code", spec "Numbers"

## Question

`const n = 3` has type `3`, but `const r = { x: 3 }` has type `{ x: bigint }`. So `n` converts to `double`, and `r` doesn't convert to `{ x: double }`. The same holds for arrays, for results of functions, and for strings: `{ kind: "a" }` doesn't convert to `{ kind: "a" | "b" }`.

TypeScript widens because properties can be assigned later. Values in ts-static never change, so that reason is gone. What remains is inference: a type parameter that was inferred as a literal type is often too narrow.

```ts
const reduce = <T>(xs: T[], f: (a: T, b: T) => T, start: T): T => …;
const xs: (1 | 2)[] = [1, 2];
reduce(xs, (a, b) => a + b, 0); // error today: 'bigint' is not assignable to '1 | 2 | 0'
```

If `[1, 2]` kept its literal types, this would also happen without the annotation.

## Options

1. Keep TypeScript's widening. `as const` or an annotation keeps the literal types.
2. Never widen inside values, and widen when a type parameter is inferred, unless its constraint asks for literals. It would fix the example above too, but `first(xs)` with `xs: (1 | 2)[]` would return `bigint`.
3. Never widen inside values. Infer the literal types first, and infer again with widened types only if the call has an error otherwise. `first(xs)` stays precise and `reduce` works. To check: the cost for nested calls, which error is reported if both attempts fail, and that a lambda isn't checked with the types of the first attempt.

Option 3 looks best, if it can be built with a small change. All options are sound, so this is only about convenience.

## To decide

- Which option, and whether it applies to strings and booleans as well as numbers
- How hovers and messages show long literal types, such as that of an array with 100 numbers
- Before ticket 24, because it changes how calls of the library's array functions are inferred

## Done when

- [ ] The decision and its reasons are recorded here and in the spec
- [ ] Tests cover `{ x: 3 }`, `[1, 2, 3]`, a function result, a string, and `reduce` and `first` with each

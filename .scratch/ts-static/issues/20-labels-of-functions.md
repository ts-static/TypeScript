# Labels for functions

Status: ready-for-agent
Milestone: 1
Blocked by: 19
Parent: 13

Spec: `.scratch/ts-static/spec.md`

## What to build

Labels as described in ADR 0007, where a conversion depends on the member that a function belongs to.

- Labels for parameters, results, properties and elements whose type is an ambiguous union (see Design), and for variables where they are used
- Reading `c.f` from `{ k: "a"; f: () => string } | { k: "b"; f: () => double }` creates a label from `k`. The same applies to `o[k]`, to iterating over a tuple, and to destructuring.
- Calling a union of functions converts it to the single function type that TypeScript computes for the call. This replaces error 18201 for unions (`convertArgument` in `checker/conversionwalker.go`). It stays for functions that are known only by a constraint, which is ticket 14.
- A type argument that needs a label is error 18198 until ticket 14, and so is a conversion to `T | F` where the label depends on `T`

Since ticket 19, a conversion that depends on the member a function belongs to is error 18199, because `getMemberTest` in `checker/conversions.go` finds no test for it.

## Done when

- [ ] `{ x: 1; f: () => string } | { x: 1; f: () => double }` converts to `{ x: 1; f: () => double } | { x: 1 }`, and only a value of the first member loses `f`
- [ ] A union of functions receives an argument with exactly the properties that the called function declares
- [ ] Programs without ambiguous unions have no labels

## Design

A union is **ambiguous** if two members hold functions and nothing else tells them apart, so that `getMemberTest` finds no test.

- The label of an ambiguous union is the index of the member. The label of a record, tuple or array holds the labels of its ambiguous parts, and a union member with ambiguous parts has both.
- A variable `f` gets a second variable `f$`, a parameter a second parameter, and a function with such a result returns `[value, label]`.
- Conversions test the label where contents don't decide: `(v, v$) => v$ === 0 ? { x: v.x } : v`. A conversion to an ambiguous type also gives the label of its result.
- Calling a union of functions tests the label too: `f$ === 0 ? f({ x: o.x }) : f(o)`.
- Reading `c.f` computes the label from `k` if contents decide, and otherwise reads it from the label of `c`.

Which places have a label is decided **by type**: every parameter, result, property and element whose type is ambiguous has one, even if nothing uses it. Variables inside a function have a label only where it is used. So each file can be compiled on its own, and a function type alone says how to call a function.

- `(f: (() => string) | (() => double)) => f()` gets a parameter that it doesn't use.
- `[f, g].map(h => h())` works today, but is error 18198 until ticket 14, because its type argument is ambiguous.

Rejected: labels only where some conversion or call in the program needs them. That needs a pass over the whole program before any file is emitted, in every checker, and a change in one file could change the output of others.

## Comments

- Done before the labels: `(kind: …, value: …) => …` converts to `(...args: Pair) => …`, where `Pair` is a union of tuples. The other direction works if no argument has to be converted, and is error 18199 otherwise.

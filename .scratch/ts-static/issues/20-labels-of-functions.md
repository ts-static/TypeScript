# Labels for functions

Status: ready-for-agent
Milestone: 1
Blocked by: 19
Parent: 13

Spec: `.scratch/ts-static/spec.md`

## What to build

Labels as described in ADR 0007, where a conversion depends on the member that a function belongs to.

- Labels for variables, parameters, results, properties and elements, only where they are used
- Reading `c.f` from `{ k: "a"; f: () => string } | { k: "b"; f: () => double }` creates a label from `k`. The same applies to `o[k]`, to iterating over a tuple, and to destructuring.
- Calling a union of functions converts it to the single function type that TypeScript computes for the call. This replaces error 18201 for unions (`convertArgument` in `checker/conversionwalker.go`). It stays for functions that are known only by a constraint, which is ticket 14.
- A type argument that needs a label is error 18198 until ticket 14, and so is a conversion to `T | F` where the label depends on `T`

Also open: converting `(kind: …, value: …) => …` to `(...args: Pair) => …`, where `Pair` is a union of tuples, is error 18198 although no type parameter is involved.

Since ticket 19, a conversion that depends on the member a function belongs to is error 18199, because `getMemberTest` in `checker/conversions.go` finds no test for it.

## Done when

- [ ] `{ x: 1; f: () => string } | { x: 1; f: () => double }` converts to `{ x: 1; f: () => double } | { x: 1 }`, and only a value of the first member loses `f`
- [ ] A union of functions receives an argument with exactly the properties that the called function declares
- [ ] Programs that don't need labels have none

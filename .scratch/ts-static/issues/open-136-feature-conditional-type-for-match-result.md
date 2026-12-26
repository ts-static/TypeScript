# Conditional types as the result of `match` and of comparisons

Status: ready-for-agent
Kind: feature
Milestone: 4
Blocked by: 138

Spec: `.scratch/ts-static/spec.md`
Read: ticket 134 "Decided", tickets 61 and 62, type theory "Matching" and "Generic code", ADR 0006

## Problem

```ts
const orZero = <T>(v: T) => match(v, (_: undefined) => 0.0, rest => rest);
const name: string = orZero<string>("a"); // error 2322: 'string | 0.0' is not assignable to 'string'
```

## What to build

The rules are in ticket 134:

- A condition directly on a type parameter asks whether the values fit, with both results if it depends on the value
- A `match` on a value of type `T` has a conditional type, and so has a comparison of it with a literal, `null` or `undefined`
- With a conditional type as the annotation, each handler or `return` is checked against its branch

Every upstream place that decides a condition needs the same answer. Changes there are hooks, see "Staying close to upstream".

## Combinations

- `T = never`, and unions with members that fit, don't fit, and fit for some values
- `Unmatched<T, Q>`: how it relates to a branch `T extends Q ? never : T`, and the union of labels that it keeps
- Members that `match` reduces, such as `{ kind: "a" | "b" }` after `{ kind: "a" }`
- `Exclude`, `Extract` and `NonNullable`, which are conditional types of the library
- Handlers for functions and for `T` itself, which need versions
- A condition that finds no end counts as false since ticket 62. For a `match`, that could give a false type. **Decided** by the user on 2026-12-26: it is an error where the type is used, see ticket 142.
- Nested matches, and a `match` whose handlers call the function itself
- Long chains: TypeScript reports 2589 from 100 nested conditional types on, see ticket 30
- `infer` in types, which stays as it is until ticket 137
- `[T] extends [Q]` stays a question about the type

## Done when

- [ ] `orZero`, and `letter` and `orNone` from ticket 134, have exact result types, with and without an annotation
- [ ] `Letter<Order>` is `"receipt" | "reminder"`
- [ ] A handler that returns the result of another branch is an error in the function
- [ ] The programs of ticket 61 are still errors
- [ ] Each combination has a test
- [ ] A model compares the type of each call with the value that it returns

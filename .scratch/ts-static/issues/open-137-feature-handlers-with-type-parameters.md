# Handlers with type parameters

Status: ready-for-agent
Kind: feature
Milestone: 4
Blocked by: 136

Spec: `.scratch/ts-static/spec.md`
Read: ticket 134 "Decided", type theory "Matching" and "Generic code", ADR 0006

## Problem

```ts
const size = <T>(v: T) => match(v, <U>(xs: U[]) => xs.length, _ => 1); // error 18228
```

A generic function can't ask whether a value is a list, and no `match` can produce a conditional type with `infer`.

## What to build

A handler can have type parameters, which correspond to `infer`. The rules are in ticket 134.

## Combinations

- Unions of lists, and an empty list
- A type parameter that occurs twice, as in `{ a: U; b: U }`, with the rules of `infer`
- Optional properties, tuples, dictionaries and template literal types
- Constraints that only some contents satisfy
- Functions, which need labels or versions
- Recursive types, and functions that call themselves with `U`
- Values that aren't generic, such as `string[] | double[]`

## Done when

- [ ] `size` works, and `unwrap({ value: 1.5 })` is a `double`
- [ ] The result is the same type as that of the conditional type with `infer`
- [ ] The wrong `toList` of ticket 134 is an error
- [ ] Each combination has a test

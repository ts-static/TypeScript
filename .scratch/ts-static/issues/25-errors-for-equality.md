# Report `===` where it gives a wrong answer

Status: resolved
Milestone: 1
Blocked by: 05

Spec: `.scratch/ts-static/spec.md`

## Problem

Until ticket 08 implements structural `===`, these compile and are silently false:

```ts
const same = (p: { x: double }, q: { x: double }): boolean => p === q; // false for equal records
const three = (v: double | bigint): boolean => v === 3; // false for 3.0
```

## What to build

`===` and `!==` are errors, with a message that this isn't supported yet, when

- both operands can be an object, array or function, or have a type parameter as type that allows one
- one operand can be a `double` and a `bigint`, and the other a `bigint` literal

Comparing with `null` or `undefined`, and with a primitive, still works, because an object never equals one.

## Done when

- [x] Both examples are errors, and so is `===` on an unconstrained `T`
- [x] `v === undefined` with `v: { x: double } | undefined` compiles and narrows, and so do discriminants

## Comments

- Errors 18224 (objects, arrays and functions) and 18225 (literals), from `checkStaticEquality` in `checker/staticrules.go`. Ticket 08 replaces them.
- `v === 3` is only an error if `v` can be `3.0`. With `v: 3 | 1.5`, the answer is right, so discriminants such as `1 | 2.5` work.
- Without a constraint, `T` can be both kinds of number, so `v === 3` with `v: T` is error 18225.
- With `T extends double`, `v === 3` was already error 2367, because the literal isn't converted for a type parameter. `v === 3.0` works.

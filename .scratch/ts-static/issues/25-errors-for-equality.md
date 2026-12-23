# Report `===` where it gives a wrong answer

Status: ready-for-agent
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

- [ ] Both examples are errors, and so is `===` on an unconstrained `T`
- [ ] `v === undefined` with `v: { x: double } | undefined` compiles and narrows, and so do discriminants

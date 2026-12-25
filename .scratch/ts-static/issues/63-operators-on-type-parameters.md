# Operators on a type parameter that can be a `bigint`

Status: ready-for-agent
Priority: high, before new features
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: spec "Numbers", tickets 05 and 35

## Problem

```ts
const f = <T extends double | bigint>(a: T): double => -a;
const g = <T extends double | bigint>(a: T): double => ~a;
const h = <T extends double | bigint>(a: T, b: T): double => a * b;
console.log(f<bigint>(1), g<bigint>(1), h<bigint>(2, 3)); // -1n -2n 6n

const i = <T extends bigint>(a: T): double => -a;
console.log(i(1)); // -1n
```

The result has type `double`, but is a `bigint`. `h<double | bigint>(2, 1.5)` also throws a TypeError, because JavaScript doesn't mix the two. Without a type parameter, `-a` has type `double | bigint`, and `a * b` is an error.

Found by the review of TypeScript's rules (ticket 53) on 2026-12-25 at 45269b19cb. See also `docs/ts-static/unsound-rules.md`.

## Decided

By the user on 2026-12-25:

- An operator on a `T` has the same result and the same errors as on a value of its constraint
- So `-a` is a `bigint` for `T extends bigint`, and `a * b` is an error for `T extends double | bigint`. A function that needs both can use `match`.

## Done when

- [ ] The programs are errors, or have a true type
- [ ] All arithmetic, bitwise and unary operators are covered, for `T extends bigint`, `double`, `double | bigint` and a union of literals

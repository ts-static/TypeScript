# `===` between a `T` and its spread is an error for some numbers

Status: resolved
Priority: low, a right program is an error
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`, ADR 0006
Read: type theory "Equality", tickets 108 and 135, `checker/equality.go`

## Problem

```ts
type Price = { currency: string; amount: decimal };
const written = (v: Price, n: 1 | double): boolean => v === { ...v, amount: n }; // fine
const generic = <T extends Price>(v: T, n: 1 | double): boolean => v === { ...v, amount: n }; // error 2367
```

The error says that `T` and `Omit<T, "amount"> & { amount: 1 | double }` have no overlap. But the literal 1 widens next to a `decimal`, so the two can be equal, and are in the function without a type parameter. Without the literal, both functions are an error, which is right.

Found with model 17 (ticket 51) on 2026-12-26, at 6547f4e2c5.

## Done when

- [x] `generic` gives the same results as `written`
- [x] Tests cover `bigint`, `double` and `decimal`, and constraints with several members
- [x] Model 17 finds no difference without its exclusion for 165, `isLeftOut("165")`, which is then removed

## Result

Fixed on 2026-12-26 by ticket 135, because literals in a constraint now count as literals. `generic` needs the constraint `Data & Price`, because it could be called with a type that has functions. `staticEqualityLiterals` has the tests under "spread". Such a function can't be stored while it is generic, see ticket 150.

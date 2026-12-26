# `type` instead of `interface`

Status: resolved
Blocked by: none

Spec: `.scratch/ts-static/spec.md`

## Problem

`interface` and `type` both declare the type of a record. An interface can do two things that a `type` can't: several declarations merge into one type, and `extends` checks the inherited members. Records are structural, so neither is needed.

## Answer

Decided by the user on 2026-12-24: `interface` is an error, and only `type` is allowed.

- Every declaration is reported with 18203, which suggests `type`. What it contains is still checked, because it stays the same in a `type`.
- `type Dog = Animal & { bark: string }` replaces `extends`
- The library still declares its own types with `interface`
- The rule for overloads that an interface inherits is gone. An intersection with several call signatures is still reported.

`staticInterfaceErrors` has the errors. The other tests and the examples now use `type`, and their emitted code and output didn't change. A few tests keep an interface for what `extends` does with `number`, `Function`, `Array`, `Error` and method parameters.

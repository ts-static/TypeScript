# Storing a function that compares a `T` with its own spread is an error

Status: needs-triage
Kind: false-error
Part of: 149, "`===` gives another result if a type is written twice"
Effect: a right program is an error
Milestone: 1b
Blocked by: 149

Spec: `.scratch/ts-static/spec.md`, ADR 0006
Read: type theory "Which numbers widen", ticket 135

## Problem

```ts
const isReset = <T extends Data & { count: double }>(v: T): boolean => v === { ...v, count: 0.0 };
const tools = { isReset }; // error 18241 since ticket 135
```

Calling `isReset` works, and all type arguments share one version. But `compareRecords` in `checker/equality.go` compares the undeclared properties of `T` with those of `Omit<T, "count">` as if they came from two different type parameters. So the compiler takes their numbers for different types, and thinks that a literal in `T` can widen.

The type arguments decide something only if `T` is a union whose members have a literal and another number at the same place, such as `{ count: double; n: 1 } | { count: double; n: double; k?: string }`. Whether both sides then have the same types depends on the types of the properties that the spread replaces, and on ticket 149.

Found with ticket 135 on 2026-12-26.

## Done when

- [ ] `isReset` can be stored, and also `v === { ...other, count: 0.0 }` with an `other: T`
- [ ] It still compares like the same function written for the type argument, also for the union above, or the type theory names the exception

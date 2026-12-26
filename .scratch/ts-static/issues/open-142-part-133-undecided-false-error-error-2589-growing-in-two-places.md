# Error 2589 for types that grow in two places with functions

Status: needs-triage
Kind: false-error
Part of: 142, which covers all types that grow
Priority: low
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "What the compiler has to do", tickets 73 and 95

## Problem

```ts
type A<S, T> = { v: S; n?: B<(x: (x: S) => bigint) => bigint, (x: string) => T>; m?: B<(x: (x: T) => bigint) => bigint, S> };
type B<S, T> = { v: S; n?: A<(x: (x: S) => bigint) => bigint, (x: string) => T>; m?: B<(x: (x: T) => bigint) => bigint, S> };
type C<X extends B<string[], bigint>> = [X];
export type R = C<A<[], 3>>; // error 2589, after half a second
```

The program is right, but the compiler reports "Type instantiation is excessively deep and possibly infinite". Unlike in ticket 95, the error has a place, and no type is conditional. With `A<bigint[], 3>` and `B<bigint[], bigint>` it compiles. Nothing gets a false type.

Model 14 found this with ticket 73 on 2026-12-26, in about one of 200,000 pairs. It was already there before ticket 94, at 7266f74c78.

## Cause

Not examined yet. It needs both a function in each type argument and an empty list that converts to `string[]`.

The theory decides this program: in model 16, with a base type for `[]`, the exact condition settles after 3 rounds over 4 pairs of declarations. So the types aren't the problem, only the way in which the compiler searches. See ticket 142.

## Done when

- [ ] The program compiles, or is error 18267 if the compiler can't decide
- [ ] The cause is named, and other searches with the same one are tested

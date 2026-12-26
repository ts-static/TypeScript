# A literal in a `T` doesn't become a `double` if the target mentions another type parameter

Status: ready-for-agent
Kind: false-type
Part of: 203, "Conversions of a `T` next to other types"
Effect: a false type
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Which numbers widen", tickets 164 and 166

## Problem

```ts
const next = <T extends 1 | 2, U>(level: T, other: U): 1 | U | double => level;
const level = next<2, string>(2, "none"); // string | 1 | double
console.log(level, match(level, (d: double) => d / 4.0, rest => 0.0)); // 2n 0
```

The 2 has to become the `double` 2.0, because the type has no other 2. Without the `U` in the return type, or with `level: 1 | 2`, the emitted code converts it. A return type of `U | double` is wrong too.

## Cause

Probably the same as in ticket 164: `fillMember` in `checker/conversions.go` treats a target that mentions a type parameter in another way.

Found with model 18 (ticket 52) on 2026-12-26, at f5479906e8.

## Done when

- [ ] `level` is `2.0`, and the program prints 0.5
- [ ] Tests cover `decimal`, template literal types, a `T` in a record or list, and the other type parameter before and after
- [ ] Model 18 finds no false type without its exclusion for 194, `isLeftOut("194")`, which is then removed

# A literal next to a `T` with numbers in its constraint keeps its type

Status: ready-for-agent
Kind: incorrect-result
Part of: 203, "Conversions of a `T` next to other types"
Effect: a number has another type than in the written function
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`, ADR 0006
Read: type theory "Which numbers widen" and "Generic code", tickets 22 and 23

## Problem

**Since ticket 152** (2026-12-26): the program prints `decimal decimal`, because unions keep their literals and the emitted code asks for the literal first. The other points under "Decided" haven't been checked.

```ts
const generic = <T extends string | double>(v: T | 1.5): decimal | string | double => v;
const written = (v: string | 1.5): decimal | string | double => v;
const kind = (v: decimal | string | double): string => match(v, (d: decimal) => "decimal", (s: string) => "text", rest => "double");
console.log(kind(generic<string>(1.5)), kind(written(1.5))); // double decimal
```

The value 1.5 could belong to `T` or to the literal type, so the emitted code takes it for a `T` and keeps the `double`. For `T = string`, only the literal is possible, and it converts to the first member, `decimal`. No type is false, because the result allows both.

Found with model 17 (ticket 51) on 2026-12-26, at 6547f4e2c5.

## Decided

By the user on 2026-12-26: the rule of ticket 134 holds here too. In a union with a literal and its base type, a value with the contents of the literal counts as the literal.

- For `T = string`, the 1.5 becomes a `decimal`, as in the written function
- For `T = double`, a 1.5 becomes a `decimal` and a 2.5 stays a `double`, also if the 1.5 was passed as a `T`. The written function does the same for `double | 1.5`.
- The same holds without type parameters and inside of records: a `{ width: 1 } | { width: bigint }` with the width 1 becomes a `{ width: double }` where that comes first, and one with the width 2 stays a `{ width: bigint }`
- So `===` treats such a 1 as the literal, which can equal `1.0`. Error 18263 for `{ width: 1 } | { width: bigint }` next to `{ width: double }` should go away.
- Accepted: which type of number comes out can depend on the number
- Rejected: such a value counts as the base type, and an error if it is unclear

## Done when

- [ ] The program prints `decimal decimal`, with a version for the type arguments where it matters
- [ ] The type theory says that the contents decide, and tests cover `T = double`, plain numbers, records and `===`
- [ ] Model 17 finds no difference without its exclusion for 166, `isLeftOut("166")`, which is then removed

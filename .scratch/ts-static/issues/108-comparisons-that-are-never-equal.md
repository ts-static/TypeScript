# `===` and values that can never be equal

Status: ready-for-agent
Priority: normal
Milestone: 1b
Blocked by: 94, which changes the same file

Spec: `.scratch/ts-static/spec.md`
Read: spec "Equality", ticket 50

## Problem

```ts
type Point = { x: double; y: double };
const isAt = <T extends Data & Point>(item: T, place: Point): boolean => item === place; // error 2367, "no overlap"
const isSame = (draft: { note?: string }, sent: { note: double }): boolean => draft === sent; // no error, always false
```

An `item` with only `x` and `y` can equal `place`, and with `place: Point | null` the function compiles and gives the right result. The second comparison is always `false`, and so is `{ note: string }` with `{ note: undefined }`. No type is false, and no result is wrong.

Left from ticket 50, checked on 2026-12-25 at 5248ad6dbd.

## Decided

By the user on 2026-12-26:

- `===` is an error exactly if the two values can never be equal, also inside records and with a `T`. So `isAt` compiles, compares all properties, and still needs `Data`. The other two are errors.
- `{ note?: string }` with `{ note?: double }` stays allowed, because both can be missing
- Comparing a whole value directly with `undefined` or `null` stays allowed, as in `name === undefined` for a `string`
- Known disadvantage: a comparison can become an error when a property is made required
- Rejected: to only allow `isAt`

## Done when

- [ ] The programs above behave as decided, also in lists, tuples, dictionaries and unions, and with a `T` whose constraint has optional properties. Model 13 follows.
- [ ] The spec and the type theory describe the rule

# `===` and values that can never be equal

Status: resolved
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

- [x] The programs above behave as decided, also in lists, tuples, dictionaries and unions, and with a `T` whose constraint has optional properties. Model 13 follows.
- [x] The spec and the type theory describe the rule

## Result

Built on 2026-12-26 in `checker/equality.go`. Tests: `staticEqualityNever` with printed output, and `staticEqualityNeverErrors`.

- A `T` is compared through its constraint, whose undeclared properties can have any type (`compareConstraints`). Whether two values can be equal is decided after all parts are compared (`settle`), so it is right for recursive types.
- A literal now widens next to a `T`, also inside of a record. `string | T` with `string | { x: 1 }` gave `false` for `{ x: 1.0 }` and `{ x: 1 }` before.
- After `a === b` with `T extends string` and `U extends string`, `a` keeps its type. TypeScript's rules would give it the type `never`.
- Model 13 searches for two equal values of the types. If it finds some, there must be no error and `===` must give `true`; if not, there must be an error. It does the same for a type parameter with a constraint.
- Also fixes ticket 141.

Follows from "exactly if the two values can never be equal", and could surprise:

- `string[]` can be compared with `double[]`, and `{ [key: string]: string }` with `{ [key: string]: double }`, because both can be empty. Both were an error before, and the type theory said that they don't count.
- `string` with `double | undefined` is an error, because only the types `undefined` and `null` themselves can be compared with everything

Not decided by the compiler, so allowed: a mapped type over the keys of a type parameter next to any other type, and the elements in the middle of lists such as `[string, ...string[], 1]`.

Open: ticket 135, about a type argument with literals.

# `match` judges data by its contents

Status: resolved
Milestone: 1
Blocked by: 15

Spec: `.scratch/ts-static/spec.md`

## What to build

Ticket 15 reports a handler as not supported yet if a member of the value's type fits it only for some contents. This ticket tests the contents, see "Matching" in `docs/ts-static/type-theory.md`.

- Records and arrays fit by their contents, in depth and also for recursive types. The type of a handler doesn't have to be a member of the union, so `Json` can be matched against a record type.
- Missing properties and properties set to `undefined` are the same to a match (changed by ticket 47)
- Fit isn't the same as converting: `{ x: 1, y: 2 }` doesn't fit `{ x: 1; y?: string }`
- A member that fits only for some contents stays for the later handlers: after `{ x: 1 }`, a `{ x: bigint }` is still possible
- An unannotated `({ radius }) => …` selects the members that declare those properties. Ticket 09 extends it to nominal types.
- `[]` and `[T, ...T[]]` together cover `T[]`

Until ticket 09, test with a `Json` type of the program, with `double` numbers. With `decimal`, a handler for `{ port: bigint }` or `{ port: double }` can never be reached, because a `decimal` fits only `decimal`.

`convertsTo` in `checker/conversions.go` says that `{ x: 1 }` doesn't convert to `{ y?: string }`, because TypeScript rejects types without a common property. By the rules it does, so such a member is "not supported yet" since ticket 15.

### Which member of the handler's type

A handler's type can be a union, such as `{ x: double } | { x: string | double; y: double }`. If a member of the value's type converts to it, the types choose the member, as in a conversion. Otherwise the contents have to choose. Decided on 2026-12-23: the first member that the value fits. For `{ x: 1.0, y: 1.0 }` as a `{ x: string | double; y: double }`, the types choose the second member and the contents the first, which drops `y`, so both rules are needed.

## Done when

- [x] Handlers can match data without a discriminant, arrays, and `Json` against a record type
- [x] `{ x: 1, y: 2 }` doesn't match `{ x: 1; y?: string }`
- [x] Both coverage errors have tests with contents

## Comments

- `checker/fits.go` finds out which values fit, what is left of a member, the test, and the conversion. Recursive types get a function for their test, `__fits_1`. Error 18235 is new, and 18234 is now about patterns that name no properties, such as `([first]) => …`.
- Decided on 2026-12-23: records are split like arrays. After `{ kind: "a" }`, a `{ kind: "a" | "b"; … }` is a `{ kind: "b"; … }`. Only one property, element or length may decide, otherwise the member stays whole.
- `match` doesn't ask TypeScript whether data is assignable, because it says yes too often: `string` to `{}` or `string[]`, and `{ y?: true }` to `{ y: true } | { x: null; y?: string }`. **Ordinary conversions still do, and accept the last one without an error**, so the result has a wrong type. This needs a ticket.
- Still "not supported yet": a union in which the values of one member also belong to another one that is converted differently, such as `Tree | Json` against `Tree`. Ordinary conversions have the same limit. Template literal types have no test either.
- Compared with a separate model on about 15,000 random programs and 600,000 values, without functions and `bigint` literals. It found no difference.

# `match` judges data by its contents

Status: ready-for-agent
Milestone: 1
Blocked by: 15

Spec: `.scratch/ts-static/spec.md`

## What to build

Ticket 15 reports a handler as not supported yet if a member of the value's type fits it only for some contents. This ticket tests the contents, see "Matching" in `docs/ts-static/type-theory.md`.

- Records and arrays fit by their contents, in depth and also for recursive types. The type of a handler doesn't have to be a member of the union, so `Json` can be matched against a record type.
- Missing properties and properties set to `undefined` are the same to a match
- Fit isn't the same as converting: `{ x: 1, y: 2 }` doesn't fit `{ x: 1; y?: string }`
- A member that fits only for some contents stays for the later handlers: after `{ x: 1 }`, a `{ x: bigint }` is still possible
- An unannotated `({ radius }) => …` selects the members that declare those properties. Ticket 09 extends it to nominal types.
- `[]` and `[T, ...T[]]` together cover `T[]`

Until ticket 09, test with a `Json` type of the program, with `double` numbers. With `decimal`, a handler for `{ port: bigint }` or `{ port: double }` can never be reached, because a `decimal` fits only `decimal`.

`convertsTo` in `checker/conversions.go` says that `{ x: 1 }` doesn't convert to `{ y?: string }`, because TypeScript rejects types without a common property. By the rules it does, so such a member is "not supported yet" since ticket 15.

### Open: which member of the handler's type

A handler's type can be a union, such as `{ x: double } | { x: string | double; y: double }`. If a member of the value's type converts to it, the types choose the member, as in a conversion. Otherwise the contents have to choose. Proposal: the first member that the value fits. For `{ x: 1.0, y: 1.0 }` as a `{ x: string | double; y: double }`, the types choose the second member and the contents the first, which drops `y`, so both rules are needed.

## Done when

- [ ] Handlers can match data without a discriminant, arrays, and `Json` against a record type
- [ ] `{ x: 1, y: 2 }` doesn't match `{ x: 1; y?: string }`
- [ ] Both coverage errors have tests with contents

# Structural `===`

Status: ready-for-agent
Milestone: 1b
Blocked by: 05, 09, 13, 25

Spec: `.scratch/ts-static/spec.md`

## What to build

- `===` and `!==` compare contents for objects and arrays, and stay plain for primitives where that gives the right result
- A missing optional property equals `undefined`.
- Comparing values that contain functions, or types with different properties, is an error
- Provide the built-in "anything comparable" constraint; `===` on a `T` without it is an error
- Values of a nominal type are equal when their contents are, including private fields but not methods (ADR 0008). This covers `Error`, `decimal` and classes. A type can't define its own equality.
- Union values need nothing extra: they are equal when their contents are
- A `bigint` literal type is compared with each member of the other side as a value of that member's type, see below

### Literals and `double | bigint`

With `v: double | bigint`, `v === 3` is true for both `3` and `3.0`. The literal `3` converts to either type, so it is compared as a `bigint` with a `bigint` and as a `double` with a `double`. Since ticket 05 it is compared only as a `bigint`, which is silently false for `3.0`.

- Narrowing follows: `v` is `3.0 | 3` when true, and both are removed from a union of literals when false
- `9007199254740993` has no `double`, so it equals only the `bigint`
- Emitted as `v == 3n` if both sides can only be a number, `bigint`, `null` or `undefined`: JavaScript's `==` compares these exactly. With other members `==` would be wrong (`"3" == 3n` and `true == 1n` are true), so it needs `v === 3n || v === 3`, with `v` evaluated once.
- The same holds for properties of compared records, and for discriminants
- Two values that aren't literals are different if one is a `bigint` and the other a `double`. A `double` can't be compared with a `bigint` at all, as today.

See `getComparedType` in `checker/staticnumbers.go`, and `narrowTypeByEquality` in `checker/flow.go`.

### Open: `NaN`

`double` includes `NaN` (ticket 06). To decide: is `NaN === NaN` true, also inside objects, or false as in JavaScript? If it is true, comparing two `double` values needs more than a plain `===`. If it is false, a value that contains `NaN` doesn't equal itself.

Ticket 25 makes the cases that this ticket implements errors. This ticket replaces those errors.

## Done when

- [ ] Nested objects and arrays compare correctly in printed output
- [ ] Each error case has a test
- [ ] `v === 3` with `v: double | bigint` is true for `3` and `3.0`, and narrows to both
- [ ] Comparing two strings emits a plain `===`

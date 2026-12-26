# Immutable objects and sound assignability

Status: resolved
Milestone: 1
Blocked by: 01

Spec: `.scratch/ts-static/spec.md`

## What to build

Object and array types are immutable without `readonly`, and assignability is sound for immutable data.

- `T[]` has no mutating methods. `readonly` is accepted and changes nothing.
- Method parameters are compared contravariantly; the exception is in `compareSignaturesRelated` (`relater.go`)
- Converting to a union is allowed when every member of the source matches at least one member of the target. The rules are in `docs/ts-static/type-theory.md`; ticket 07 implements what happens at runtime.

## Done when

- [x] `xs.push(1)` and `p.x = 2` are errors
- [x] `Dog[]` converts to `Animal[]`
- [x] The method bivariance hole is rejected
- [x] `{ x, y }` to `{ x } | { y }` is accepted, and so are the other union conversions in `docs/ts-static/type-theory.md`

## Comments

- Changed while working on it: ambiguous union conversions were going to be an error. They are now allowed, and a union value keeps one view per matching member (ADR 0004, `docs/ts-static/type-theory.md`).
- Until ticket 07 implements views, some accepted union conversions still give false types at runtime. The `b` to `c` example in the type theory is one.
- `readonly T[]` and `ReadonlyArray<T>` are the same type as `T[]`, and messages never print `readonly`. This changed the baselines of `staticImpliesStrictOptions`. No compiler baseline changed.
- Every write to a property, element or index signature is an error, including through a generic key, which TypeScript allows even for `readonly` properties.
- Generic methods had a second hole: their type parameters were erased to `any`, so `handle<U extends T>(value: U)` ignored `T`. They are now compared without erasing.
- `xs.push(1)` only says that `push` doesn't exist. A message suggesting `[...xs, 1]` would help (ticket 10).
- An object literal with a getter can return a different value on each read, so narrowing the property gives a false type. Ticket 02 now removes getters and setters.
- Changed again in ticket 13: a union value now belongs to exactly one member, see ADR 0004.

# Structural `===`

Status: resolved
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

### Decided by the user on 2026-12-25

- `NaN === NaN` is true everywhere, also inside objects. A comparison with a literal, or of two texts or two `bigint`, stays a plain `===`.
- The constraint is called `Data`
- `Data` can only be a constraint, as in `<T extends Data>` or `<T extends Data & { id: bigint }>`. Its use as an ordinary type is left to ticket 44.
- Two unions can be compared if any of their members match, such as `{ x } | string` and `{ x, y } | string`

Ticket 25 makes the cases that this ticket implements errors. This ticket replaces those errors.

## Done when

- [x] Nested objects and arrays compare correctly in printed output
- [x] Each error case has a test
- [x] `v === 3` with `v: double | bigint` is true for `3` and `3.0`, and narrows to both
- [x] Comparing two strings emits a plain `===`

## Answer

Implemented on 2026-12-25. The rules are in `checker/equality.go`, the emitted comparisons in `tstransforms/conversions.go` (`emitComparison`), and `equal` and `equalLiteral` in `compiler/staticruntime.mjs`. The tests are `staticEquality*`, `staticIntroEquality` and `staticIntroGenericContains`. Model 13 compares the compiler with a model of the rules.

| Error | When |
| --- | --- |
| 18224 | Both sides can have a function at the same place |
| 18225 | A type parameter can stand for a type with functions |
| 18262 | The types don't declare the same properties |
| 18263 | Members of a union need different comparisons of a number, and nothing tells them apart |
| 18264 | `Data` is used as something else than a constraint |
| 18265 | The types contain ever larger types, and are different or could contain a function |
| 2367 | The types have no common value, as before |

Decided while building, because the ticket didn't say:

- An object literal can leave out optional properties of the other type, and can be compared with a dictionary
- Arrays of different length are different. Tuples that can't have the same length are an error.
- `f === undefined` is allowed for an optional function
- Literals next to `decimal` follow the rule for `double | bigint`: `v === 1.5` with `v: decimal | double` is true for both
- One runtime function compares contents for every type, so only comparisons with literals next to a type parameter need versions

### Literals widen

Decided by the user after the first version, which reported error 18263 whenever a literal was next to another type of number:

- `bigint`, `double` and `decimal` values are never equal to each other. Rejected: comparing all numbers by their value.
- A literal type widens in `===` as in an assignment, and all other values are compared strictly. The developer can see which by the type: `3` widens, `bigint` doesn't. Rejected: widening only literals that are written in the comparison, because `v === three` would then differ from `v === 3`.
- Generic functions act as if they were written for the type argument, so `T | 1` compared with `T` gets versions
- Members of a union that need different comparisons are told apart by a property such as `kind`

Known limits:

- Error 18263 remains if no property with texts or booleans tells such members apart, as in `{ x: 1.0 } | { x: double; y: string }` compared with `{ x: decimal } | { x: bigint; y: string }`. In model 13, this is one pair of types in 700.
- Two values of the same type that contains ever larger types, such as `type G<T> = { v: T; next?: G<T[]> }`, can be compared if the declarations of these types contain only data whenever their type arguments do. Error 18265 remains in these cases:
  - The types are different, such as `G<double>` and `G<3>`, because each level needs other code.
  - A declaration contains a conditional type, a part `T["x"]` or a mapped type over the keys of a type parameter, because its parts can change with the type argument.
  - A type argument has a function that is never used, as in `type U<T> = { v: double; next?: U<() => T> }`.
  - A literal widens in a union in which another member contains ever larger types.

  As a type argument for `T extends Data`, such a type is reported as not assignable to `Data` in the second and third case.
- A mapped type over unknown keys, such as `{ [K in keyof T]: X }` or `{ [P in K]: X }`, can be compared if `X` is data. So `{ [K in keyof T]: string }` can, and `{ [K in keyof T]: () => T[K] }` can't. `T[K]` isn't data, because `K` can be the name of a method if `T` is a class. That also excludes `{ [K in keyof T]?: T[K] }`, even with `T extends Data`. The library's `Omit` is an exception, because it is the type of a spread.
- A function that compares `T | 1` with `T` can't be stored while it is generic (18241)

Found along the way, and fixed separately: in an array literal, a literal became a `double` or `decimal` if one was before it, so `const list: (bigint | decimal)[] = [1.0, 1]` contained a JavaScript number. See the test `staticArrayLiteralNumbers`.

# `bigint` literals, indexes and `length`

Status: resolved
Milestone: 1
Blocked by: 04

Spec: `.scratch/ts-static/spec.md`

## What to build

- A literal without a decimal point or exponent is a `bigint` and is emitted as one, or as a plain number where it converts to `double`
- `bigint` literal types, and unions of them, convert to `double` if exactly representable
- Array and string indexes and `length` are `bigint`. Emitted code converts at the JavaScript boundary and keeps plain numbers where possible.
- `xs[i]` is `T | undefined`; tuples with a literal index give the element type

## Done when

- [x] `const n = 3; const d: double = n` works and prints `3`
- [x] `9007199254740993` does not convert to `double`
- [x] A non-literal `bigint` does not convert to `double`
- [x] `xs[0]`, `xs[xs.length - 1]` and negative indexes print the right results

## Comments

Decided on 2026-12-23:

- The type of `3` is the literal type `3`, which converts to `bigint` and, if it is exactly representable, to `double`. JavaScript has a different value for each, so this is a real conversion (`Number(n)`), also inside records, arrays, unions and functions. Literals that are written where a `double` is expected are emitted as plain numbers.
- Unions keep the written order of `double` and `bigint`. `3` becomes the first member that it converts to, and `double | 3` is an error.
- `xs[-1]` is `undefined`. The name of a property is a string, so `{ 1: "a" }`, `{ 1.5: "a" }`, `record[0]` and `dictionary[0]` are errors.
- Arithmetic follows from the rule for literals: `x * 2` and `1.5 + n` with `const n = 3` work, and `1 / 2` is `0.5`. `/` with an operand of type `bigint` is an error.

Consequences:

- Without an expected type, a literal inside a value widens as in TypeScript: `const r = { x: 3 }` is `{ x: bigint }`, which doesn't convert to `{ x: double }`. If it kept the type `3`, `T` would be `1 | 2 | 3` in `reduce([1, 2, 3], (a, b) => a + b)`, and the sum would be an error. `as const` keeps the literal types. Ticket 23 reconsiders this.
- A type argument can't rely on a conversion, see "Generic code" in `type-theory.md`. For `T extends { x: double }`, the argument `{ x: 3 }` gives `T` the type of the constraint, so `{ x: 3, y: 4 }` is an error about `y`. `{ x: 3.0, y: 4 }` works. Ticket 22 fixes this.
- `===` between a `double | bigint` and `3` compares with the `bigint`, so it is false for `3.0`. Ticket 08 changes this.
- The `length` of an array or string can't be destructured, or read from a union with a record that has its own `length` (error 18223).
- The library still declares `[index: double]` for arrays and strings, because the checker looks up elements by it. `getIndexOfAccess` in `checker/staticnumbers.go` allows only `bigint` in a program.
- TypeScript's identity of types ignored the rest element of a tuple if the index signature hid it, as in `[bigint, double, ...2[]]` and `[bigint, double, ...double[]]`. With `static`, it is compared (`tuplesIdenticalTo` in `checker/relater.go`). Model 6 found this.

`/` returns a plain `double`, also for a zero divisor. `%` by zero and `**` with a negative exponent throw on `bigint`. Both stay that way, see ticket 06.

For ticket 15: whether a `bigint` whose value is `3` fits a handler for `double` is open.

Fixed later: `{ ...xs }` with an array had a `length` in its type, but not at runtime. It is an error now (18226).

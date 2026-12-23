# `Error`, `Json`, `decimal` and the remaining kind tests

Status: ready-for-agent
Milestone: 1
Blocked by: 02, 05, 13

Spec: `.scratch/ts-static/spec.md`

## What to build

- `Error(message)` creates an immutable value. The optional typed `cause` is in ticket 24, and comparing errors in ticket 08.
- `Error.isError` and `Array.isArray` narrow both branches. `Array.isArray` must also rule out immutable arrays.
- `JSON.parse` returns `Json | Error`, which is an `Error` only for invalid JSON. All numbers in `Json` are `decimal`.
- `decimal` is a built-in primitive type that holds every number that JSON can contain, exactly, see below

## Done when

- [ ] The text `{"kind":"error"}` parses to `Json`, not an error
- [ ] Every member of `Json` can be reached with kind tests alone
- [ ] `1e999`, `9007199254740993` and `0.10000000000000000001` are parsed and printed without losing a digit
- [ ] `1`, `1.0` and `10e-1` parse to equal values

## `decimal`

Decided on 2026-12-23: numbers in `Json` are `decimal` instead of `double`, so that parsing never rounds and never fails because of a number's size.

- A value is a whole number times a power of ten, both of any size. `NaN` and the infinities aren't included, because JSON doesn't have them.
- Two values are equal if they are the same number: `1`, `1.0` and `10e-1` are. The way in which a number was written isn't kept, and `-0` is `0`.
- `JSON.parse` in JavaScript gives a reviver the text of each number as `context.source`, so no parser is needed. Checked with Node 26.15: `1e999`, `-0` and `1E+2` arrive as written.
- A `decimal` never becomes a `double` or `bigint` by itself, neither implicitly nor in `match`. A program calls a function to convert it (ticket 10).
- Arithmetic and `decimal` literals aren't needed for milestone 1

Proposed, not decided:

- `typeof v === "decimal"` is the kind test
- `===` on two `decimal` values compares the numbers. If they are objects at runtime, that is an error like 18224 until ticket 08.
- A `bigint` converts to `decimal` implicitly, because no value is lost. A `double` doesn't, because it can be `NaN` or infinite.
- A very large exponent must not use up the memory: `1e999999999` stays small as a `decimal`, but not as a `bigint`

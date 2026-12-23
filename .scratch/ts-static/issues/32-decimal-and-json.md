# `decimal` and `Json`

Status: ready-for-agent
Milestone: 1
Blocked by: 09

Spec: `.scratch/ts-static/spec.md`

## What to build

- `decimal`, a built-in nominal type (ADR 0008) that holds every number that JSON can contain, exactly, see below
- `match` handlers for `decimal`
- `Json`, in which all numbers are `decimal`
- `JSON.parse`, which returns `Json | Error`. It is an `Error` only for invalid JSON.

Ticket 09 built what both need: nominal types in the checker, and the runtime file.

## Done when

- [ ] The text `{"kind":"error"}` parses to `Json`, not an error, and so does `{"message":"x"}`
- [ ] Converting a `decimal` to a record, `{}` or a dictionary is an error, and so is spreading it
- [ ] Every member of `Json` can be reached with `match`
- [ ] `1e999`, `9007199254740993` and `0.10000000000000000001` are parsed and printed without losing a digit
- [ ] `1`, `1.0` and `10e-1` parse to equal values
- [ ] Whole-number literals convert to `decimal`, and other `bigint` values don't
- [ ] `npx hereby test`, `lint` and `check:format` pass

## `decimal`

Decided on 2026-12-23: numbers in `Json` are `decimal` instead of `double`, so that parsing never rounds and never fails because of a number's size.

- A value is a whole number times a power of ten, both of any size. `NaN` and the infinities aren't included, because JSON doesn't have them.
- Two values are equal if they are the same number: `1`, `1.0` and `10e-1` are. The way in which a number was written isn't kept, and `-0` is `0`.
- `JSON.parse` in JavaScript gives a reviver the text of each number as `context.source`, so no parser is needed. Checked with Node 26.15: `1e999`, `-0` and `1E+2` arrive as written.
- A `decimal` never becomes a `double` or `bigint` by itself, neither implicitly nor in `match`. A program calls a function to convert it (ticket 10).
- Arithmetic and a literal syntax of its own aren't needed for milestone 1

Also decided on 2026-12-23:

- Literals follow the same rule as for `double`: `3` converts to `decimal`, as in `const j: Json = { port: 8080 }`, but a `bigint` whose value isn't known doesn't. Every whole-number literal is exact as a `decimal`, also one that a `double` would round.
- `===` on two `decimal` values will compare the numbers. They are objects at runtime, so it is error 18224 until ticket 08.
- `console.log` prints a `decimal` as JavaScript prints a number, but with every digit: `1.5`, `9007199254740993`, `1e+999`. In Node, a method named `Symbol.for("nodejs.util.inspect.custom")` does this, and `stylize(text, "number")` colours it.
- A very large exponent must not use up the memory. `1e999999999` is stored as digits and an exponent.
- JSON that is nested too deeply is a panic, because it is valid. With a reviver, `JSON.parse` in Node 26.15 threw a `RangeError` for 4,000 nested arrays, but not for 2,000.

Open:

- Do literals such as `1.5` convert to `decimal` too? They are `double` elsewhere, and `0.10000000000000000001` would have to keep the digits of its text.
- Which member does `3` become in `double | decimal`, and is `decimal | 3` an error like `double | 3`?

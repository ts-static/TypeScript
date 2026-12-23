# `decimal` and `Json`

Status: resolved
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

- [x] The text `{"kind":"error"}` parses to `Json`, not an error, and so does `{"message":"x"}`
- [x] Converting a `decimal` to a record, `{}` or a dictionary is an error, and so is spreading it
- [x] Every member of `Json` can be reached with `match`
- [x] `1e999`, `9007199254740993` and `0.10000000000000000001` are parsed and printed without losing a digit
- [x] `1`, `1.0` and `10e-1` parse to equal values
- [x] Whole-number literals convert to `decimal`, and other `bigint` values don't
- [x] `npx hereby test`, `lint` and `check:format` pass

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

Settled on 2026-12-23, before the code was written:

- A literal such as `1.5` has a literal type that remembers the exact number, so it converts to `decimal` with every digit. The literal converts to `double` where one is needed, but a `decimal` never does.
- Without an expected type, it widens to `double`, as before: `{ x: 1.5 }` is a `{ x: double }`, and doesn't convert to `{ x: decimal }`
- In a union, a literal becomes the first member that it converts to: `3` is a `double` in `double | decimal`, and a `decimal` in `decimal | bigint`. `decimal | 3` and `decimal | 1.5` are errors like `double | 3`.

## Comments

- The value of a variable with the type `0.10000000000000000001` is the rounded `double`. The conversion to `decimal` takes the number from the type. A type of its own exists only for a literal whose number JavaScript would print differently, see `getExactNumberLiteralType` in `checker/staticnumbers.go`.
- Two literal types with the same `double`, such as `0.1` and `0.10000000000000000001`, have the same value, so they convert to each other and compare as equal. In a union of the two, the first one decides which `decimal` it becomes: `const x = b ? 0.1 : 0.10000000000000000001` always converts to `0.1`. Written directly where a `decimal` is expected, both keep their digits.
- `1e999` converts to `decimal` exactly, and is still `Infinity` as a `double`
- `JSON` is an object of the runtime, so `JSON.parse` needs no code for functions that are properties: `GetRuntimeName` covers the identifier `JSON`, as it does for classes
- `toDecimal` in the runtime converts a `bigint`, a plain number or a text. The reviver of `JSON.parse` calls it with `context.source`.
- `-d`, `+d`, `~d` and `d < d` are errors, because JavaScript would round the number or compare its text. `${d}` and `"a" + d` give the text with every digit.
- `===` between a `decimal` and a literal is error 18224 too, and so is `v === 1.5` for a `v` of a type `T` without a constraint, which can be a `decimal`
- The private fields of a nominal type don't count for a pattern without a type, as in `match(v, ({ digits }) => …)`
- The test for a record in generic code now also has `&& !(v instanceof __decimal)`
- Reading a nominal value through a constraint, such as `v.price` for `T extends { price: decimal }`, was an error, also for `Error`. It works now.
- Model 6 covers `decimal` now and found no difference in 17,693 conversions, nor in 1,479 with functions. Model 7 has no `decimal` in it, and found none either.

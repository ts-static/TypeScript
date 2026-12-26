# Library for the config program

Status: resolved
Milestone: 1
Blocked by: 26, 32

Spec: `.scratch/ts-static/spec.md`

## What to build

Only what the program of ticket 12 uses. The rest is ticket 24.

- `readTextFile` returning `string | Error`, and the command-line arguments
- `map` and `filter` for arrays, and a few string functions such as `join`
- Functions that convert a `decimal` to a `double` and to a `bigint`, because `match` doesn't. To settle: their names, and their results for a fraction as a `bigint`, a number too large for a `double`, and an exponent so large that the `bigint` would use up the memory.
- Anything else that turns out to be needed while writing the program

Every declaration must be true for all inputs. JavaScript functions that throw or take `number` indexes need wrappers. Callbacks may not see arguments their type doesn't mention.

Reading a method without calling it, as in `const { map } = xs`, binds it (ticket 26). Test this for `map`, which is generic.

Labels are stored with functions (ADR 0007), so built-in JavaScript functions such as `map` keep them and can be used.

## Done when

- [x] Every function has a test with printed output, including its failure cases

## Decisions

Made by the user on 2026-12-24:

- `toDouble(d)` returns a `double`. A number that is too large becomes `Infinity`.
- `toBigint(d)` rounds, and returns `bigint | Error`. It is an `Error` if the result would be too large.
- Ticket 36 comes before 12

- `toBigint` stays as it was built (confirmed after ticket 12): halves round away from zero, so `-2.5` becomes `-3`, and the limit is a million digits, which takes about 10 ms. `round` of ticket 24 should round in the same way.

## Answer

- Arrays have `map`, `filter` and `join`. Calls are emitted as plain JavaScript. They need no wrappers of their own: a function that accepts more arguments than its type mentions already gets one when it is converted to that type.
- One kind of function didn't: `<A extends double[]>(...a: A) => A` used as `(v: double) => [double]` saw every argument, also without `map`. It now gets a wrapper too (`hidesArguments` in `checker/conversions.go`).
- `join` is declared with `this: string[]`, so that it exists only on arrays of strings. After `const { join } = xs`, calling `join` is an error, and so is calling it on a union of an array and a record. As a value of type `(separator: string) => string`, it works.
- `v.map(f)` and `v.filter(f)` on `string[] | double[]` are errors, because `f` would need the type of an overload (ticket 17)
- `commandLineArguments` and `readTextFile` need Node.js. A file that isn't valid UTF-8 is an `Error`.
- The case that ticket 26 left untested is right, and covered by `staticArrayFunctions`
- Tests can have `@programArguments` and data files, which the program finds next to it
- A draft of the program of ticket 12 needed nothing else
- `staticArrayFunctions`, `staticHiddenArguments`, `staticDecimalConversions`, `staticReadTextFile` and the tests of their errors cover this

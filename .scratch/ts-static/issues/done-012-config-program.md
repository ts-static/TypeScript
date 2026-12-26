# The config program and the known holes

Status: resolved
Milestone: 1
Blocked by: 02, 03, 10, 25, 30, 36

Spec: `.scratch/ts-static/spec.md`

## What to build

Write the milestone program: read a JSON config from a path given on the command line, decode it with `match`, transform it and print the result. It should handle a missing file, bad syntax and wrong types.

Add every hole listed under Testing in the spec that isn't in the suite yet.

## Done when

- [x] The program and its failure cases have baselines. Ticket 11 later adds the runtime type checks.
- [x] Every listed hole is rejected or gives a true type
- [x] Awkward spots found while writing it are noted under Comments

## Answer

`staticConfigProgram` is the program. One run reads twelve configs: two valid ones, a missing file, bad syntax, an empty file, wrong types and numbers out of range. It needed no change of the compiler or library.

Ordinary TypeScript accepts every program with a hole. These tests cover them:

| Hole | Result | Test |
| --- | --- | --- |
| Writing through a wider array, object or `readonly` type | error | `staticHoles`, `staticImmutable` |
| Regaining a forgotten property, by conversion or by spread | true type | `staticConversionDeclarations`, `staticConversionFunctions` |
| Narrowing invalidated by a function call | error for the write | `staticHoles` |
| A false `x is T` predicate | error | `staticRemovedTypes` |
| Method parameter bivariance | error | `staticMethodParameters` |
| An overload whose implementation returns the wrong type | error, as for all overloads until ticket 17 | `staticRemovedDeclarations` |
| An optional parameter's type changed by two function conversions | true type | `staticConversionFunctions` |
| Undeclared properties leaking from a function result | true type | `staticConversionFunctions` |

Only the first and third needed a new test.

## Comments

Awkward spots found while writing the program:

- Without early returns, steps that can fail nest. The program defines `andThen(v, next)`, which continues only with a success, and `all(results)`, which gives the first failure or every success. It uses `andThen` eight times, so both are candidates for ticket 24. A module shouldn't export the name `then`: JavaScript would treat the module as a promise in `import()`.
- `match` says only that data doesn't fit, not where or why. "A server needs a host, and its port, weight and tags must have the right types" is the best message that one pattern allows. To report the server and not the whole config, `servers` is decoded as `Json[]` first, and each server in its own `match`.
- Nothing tests whether a `decimal` is a whole number, because `toBigint` rounds. The program compares `` `${n}` `` with `` `${port}` ``, which is right only below `1e21`, where `decimal` starts to print an exponent. So the range must be checked first.
- A `decimal` can't be compared, neither with `<` nor with `===`. It must be converted first.
- There is no name for `Infinity`, so the program tests for a weight that is too large with `w < 1e300`
- There is no `reduce`, so a sum is a recursive function. Ticket 24 has it.
- `import "./result"` without `.js` compiles with `module: esnext`, but Node.js can't load the output. TypeScript does the same. `module: nodenext` reports it.

Decided with the user on 2026-12-24:

- `toBigint` stays as it is, and rounds
- `?.` will pass on an `Error` (ticket 37). `andThen` and `all` stay open in ticket 24.
- Decoding with a path is not built in. Ticket 39 reviews what the language needs to express it, as milestone 5. The optional milestone for `NaN` and `Infinity` is now the sixth.
- `isFinite` is in ticket 24, and `<` for `decimal` is ticket 38

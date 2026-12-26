# `match`

Status: resolved
Milestone: 1
Blocked by: 13

Spec: `.scratch/ts-static/spec.md`

## What to build

`match(value, ...handlers)`, see ADR 0005 and "Matching" in `docs/ts-static/type-theory.md`. On 2026-12-23 it was split into three tickets. This one is the whole path for handlers for which the types alone decide which members fit. Tickets 29 (data judged by its contents) and 30 (functions with labels, and generic code) extend it.

- The first handler whose parameter type the value fits is called with the value converted to that type. `match` returns its result.
- A last handler with an unannotated plain name receives whatever is left
- `match` is the only way to test the kind of a value, so a handler for `string`, `double`, `bigint`, `boolean`, an array or a function must emit a plain test such as `typeof v === "string"`
- Literals, `null` and `undefined`, also as a pattern for a `string`, `double` or `bigint`
- Records, arrays and functions, if each member of the value's type either converts to the handler's type or can't fit it
- Errors: a member that no handler covers, naming it, and a handler that can never be reached
- Emit plain tests instead of calls where possible
- Everything else is an error that says that it isn't supported yet

## Design

Decided on 2026-12-23:

- `lib.static.d.ts` declares `match`, so that editors know it. The checker recognises a call by the library's symbol and builds a signature for this one call. A module can declare its own `match`.
- Only a direct call `match(v, …)` is allowed. Storing or passing `match`, `match?.(…)` and type arguments are errors.
- Every handler is an arrow function or a function expression written in the call, with exactly one parameter. A function with a name has to be wrapped: `(s: string) => showText(s)`. So no handler has to be evaluated before the match.
- The tests are emitted as a conditional expression in place, and the handlers are called there: `typeof v === "string" ? (s => s.length)(v) : (rest => 0)(v)`. A value that isn't a variable becomes the argument of an arrow function, so that it is evaluated once.

## Done when

- [x] Handlers can match primitives, literals, `null`, `undefined`, and records, arrays and functions that the types tell apart
- [x] The value is evaluated once
- [x] Both coverage errors have tests, and so does every wrong use of `match`
- [x] A handler that needs ticket 29 or 30 is an error

## Comments

- `checker/match.go` decides which members reach a handler, and `emitMatch` in `transformers/tstransforms/conversions.go` emits the call. The errors are 18227 to 18234.
- A `bigint` never fits `double`, also if its value is `3` (left open in ticket 05). A member that is the literal type `3` does, because it converts to `double`.
- `mayFit` has a stricter mode for `match`, because "never fits" is an error there: an empty `string[]` fits `double[]`, and a missing property fits `x: string | undefined`. Both are "not supported yet" until ticket 29.
- Labels work already where the tests of conversions find them, see `staticMatchLabels.ts`. Ticket 30 has to check what is left.
- Fixed on the way: a conversion that tests for the literal `0` as a `bigint` emitted `n` instead of `0n`
- An unannotated value that was narrowed in generic code, such as `v === null ? "none" : match(v, rest => rest)`, gives error 18198, as it does without `match` (ticket 14)

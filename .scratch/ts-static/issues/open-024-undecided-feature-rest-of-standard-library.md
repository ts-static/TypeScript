# Rest of the first standard library

Status: needs-triage
Kind: feature
Milestone: 1b
Blocked by: 10, 23

Spec: `.scratch/ts-static/spec.md`
Read: spec "Standard library" and "Failures", ADR 0005 and 0008

## What to build

What ticket 10 leaves out. The user has to decide the two sections marked "Open" before they are built.

- The remaining functions for strings, maths and immutable arrays, including `reduce` and `includes`
- `divide`, `parseDouble`, `parseBigint`, `toDouble` for a `bigint`; `round`, `floor`, `ceil` to `bigint`
- `isFinite(x)` for a `double`. The names `Infinity` and `NaN` are ticket 06.
- `range`, `indices`; `keys`, `values`, `entries` for string-keyed objects
- `new Error(message, { cause })` with an optional typed `cause`, see below
- `Omit`, and better messages for missing names such as `document` and `xs.push`, see the comments of tickets 01 to 03

The rules for declarations in ticket 10 apply. `NaN` is a `double`, but a function whose failure JavaScript reports as `NaN`, such as `parseDouble`, says so in its result type.

A method that strings and arrays both have, such as `indexOf` or `includes`, needs labels when it is read from `string | double[]`. The code for this exists, but is only tested for a string and a record (ticket 26).

### Open: `is` and chaining

Both replace the early returns that `match` doesn't have (ADR 0005), and are written with `match`, so they need ticket 14.

- `is<string>(v)`, returning a `boolean`. `match(v, (_: T) => true, _ => false)` is enough for that, but two points are open:
  - `v` needs a type parameter of its own, because there is no `unknown`. TypeScript can't infer it when `T` is written out.
  - Should it narrow `v`? That is sound if it only removes members, as for the overloads of ticket 17: if false, those that convert to `T`, and if true, those that can't fit it. `v` then loses no properties. But the inferred overload would have to depend on `T`.
- A function that continues only with a success, so that several steps that can fail don't nest:
  `const andThen = <T, R>(v: T | Error, next: (v: T) => R): R | Error => match(v, (e: Error) => e, rest => next(rest));`
  The program of ticket 12 defines it itself, and also needs `all` for a list of results, see the comments there. Since `?.` will pass on an `Error` (ticket 37), it is only needed for functions that aren't methods, as in `andThen(readTextFile(path), JSON.parse)`. Whether the library should have it, and `all`, is open.

### Open: specific errors

To explore with the user before building `cause`: how a program declares a specific error, returns it, and matches it by its details.

- `Error<Cause>`, matched with `({ cause }: Error<NotFound>) => …`. `Error<NotFound> | Error` would be allowed and the reverse order an error, like `Dog | Animal`. This was the recommendation on 2026-12-23. `Error` hides nothing, so it can convert member by member although it is nominal.
- A class for each error, as in `Config | NotFound | Denied`. There would be no common type for "any error", unless classes have traits (ticket 44).
- Subtypes of `Error`. This would reopen `extends` and the rules for `this` in ADR 0008.

## Done when

- [ ] Every function has a test with printed output, including its failure cases
- [ ] `mapValues` is not included; it belongs to milestone 4

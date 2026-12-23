# Rest of the first standard library

Status: ready-for-agent
Milestone: 1b
Blocked by: 10, 23

Spec: `.scratch/ts-static/spec.md`

## What to build

What ticket 10 leaves out:

- The remaining functions for strings, maths and immutable arrays, including `reduce` and `includes`
- `divide`, `parseDouble`, `parseBigint`, `toDouble`; `round`, `floor`, `ceil` to `bigint`
- `range`, `indices`; `keys`, `values`, `entries` for string-keyed objects
- `Error(message, { cause })` with an optional typed `cause`, see below
- `Omit`, and better messages for missing names such as `document` and `xs.push`, see the comments of tickets 01 to 03

The rules for declarations in ticket 10 apply. `NaN` is a `double`, but a function whose failure JavaScript reports as `NaN`, such as `parseDouble`, says so in its result type.

### Open: specific errors

To explore with the user before building `cause`: how a program declares a specific error, returns it, and matches it by its details.

- `Error<Cause>`, matched with `({ cause }: Error<NotFound>) => …`. `Error<NotFound> | Error` would be allowed and the reverse order an error, like `Dog | Animal`. This was the recommendation on 2026-12-23. `Error` hides nothing, so it can convert member by member although it is nominal.
- A class for each error, as in `Config | NotFound | Denied`. There would be no common type for "any error".
- Subtypes of `Error`. This would reopen `extends` and the rules for `this` in ADR 0008.

## Done when

- [ ] Every function has a test with printed output, including its failure cases
- [ ] `mapValues` is not included; it belongs to milestone 4

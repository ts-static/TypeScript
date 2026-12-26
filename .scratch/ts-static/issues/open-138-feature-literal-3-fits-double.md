# Literals fit `double` and `decimal`

Status: ready-for-agent
Kind: feature
Milestone: 1b, before tickets 136 and 17
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: ticket 134 "Decided", type theory "Fit", "Matching" and "Generic code", ADR 0005 and 0006

## Problem

```ts
const toPixels = (margin: 0 | "auto"): double => match(margin, (d: double) => d, _ => 16.0); // error 18230
```

`0` converts to `double`, but doesn't fit it.

## What to build

Decided in ticket 134: whatever converts to a type also fits it. For numbers, the type decides and not the value, so a `bigint` with the value 3 doesn't fit `double`. The handler receives the converted value.

`withoutConvertedNumbers` and the two exceptions in `checker/fits.go` implement the old rule.

## Combinations

- Generic code: `<T>(v: T) => match(v, (_: double) => …, …)` needs versions for `T = 3` and `T = bigint`. `T extends string | double` needs none, because `3` is no type argument for it.
- `Unmatched<T, double>` removes a literal `3`, and not `bigint`
- Unions: `3 | 3.0`, `3 | double`, and `{ x: 3 } | { x: bigint }`, where the contents `3` count as the literal
- Records, optional properties, arrays, tuples, dictionaries and recursive types that contain literals
- Literals that `double` can't hold exactly, which don't convert and so don't fit
- A handler for `decimal`, for `3` and for `0.1`
- Functions: `() => 3` already fits `() => double`, because its type converts

## Done when

- [ ] `toPixels(0)` is `0.0`
- [ ] For `3`, a handler for `double` after one for `bigint` is an error, and so is the other order
- [ ] `match` on a `bigint` with the value 3 doesn't take a handler for `double`
- [ ] Storing the generic function above is an error that explains why
- [ ] Each combination has a test
- [ ] Models 4, 7 and 8 use the new rule and find no difference
- [ ] The documents that ticket 134 lists for "Fit" are updated

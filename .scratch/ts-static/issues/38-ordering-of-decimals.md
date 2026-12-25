# `<` and `>` for `decimal`

Status: ready-for-agent
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: spec "Numbers" and "Nominal types"

## What to build

Agreed with the user on 2026-12-24, after ticket 12 found that `d > 1` is an error for a `decimal`.

- `<`, `>`, `<=` and `>=` compare two `decimal` values exactly
- A literal next to a `decimal` converts to it, as it does next to a `double`: `d > 1`, `d < 0.1`
- A `decimal` next to a `bigint` or `double` that isn't a literal stays an error, because it never converts by itself
- A `decimal` is an object at runtime, so the comparison is a function of the runtime. It must not write out the digits: `1e999999999 > 1` has to be fast.

`===` is ticket 08.

## Done when

- [ ] A test with printed output covers signs, zeros, equal numbers from different texts, different numbers with the same `double`, and huge and tiny exponents
- [ ] The mixed comparisons have error cases

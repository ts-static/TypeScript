# `NaN` and `Infinity` as union members

Status: needs-triage
Kind: feature
Milestone: 6 (optional)
Blocked by: 05

Spec: `.scratch/ts-static/spec.md`
Read: spec "Numbers" and "Comparisons", ADR 0003

## What to build

- `NaN` and `Infinity` are types; `Infinity` covers both signs
- `+`, `-`, `*`, `/`, `%` and `**` on doubles accept and return `double | NaN | Infinity`. Operations that can't fail return `double`: negation, and dividing by a literal of 1 or more.
- `/` is always `double` division
- `<`, `>`, `<=` and `>=` need plain `double` or `bigint` operands
- `Number.isFinite(x)`, `x === NaN` and `x === Infinity` narrow. `x === NaN` can't be emitted unchanged, and `x === Infinity` must match both signs.

## Done when

- [x] `1 / 2` prints `0.5` (since ticket 05)
- [ ] `a * b + c` needs one test before use as a `double`

## Comments

Decided on 2026-12-23:

- Postponed to an optional milestone, because it isn't important now. Until then, `double` includes `NaN` and `Infinity`. Types stay true, but don't show that an operation can fail.
- `%` by zero and `**` with a negative exponent keep throwing on `bigint`, instead of returning `undefined`. Without range proofs, every `i % size` would need a test. This can be reconsidered after milestone 2.

Proposals from the analysis, not decided:

- Represent both as number literal types with special values, because all 32 type flags are taken. `-Infinity` has the type `Infinity`.
- A `match` handler for `double` takes the finite `double`, and its test is emitted as `Number.isFinite(x)` if `x` can be `NaN` or `Infinity`
- Also return a plain `double` from: division by a literal of -1 or less, multiplication by a literal from -1 to 1, `%` by a non-zero literal, and operations on two literals with a finite result
- `x === y` needs a helper only if both sides can be `NaN`, or both can be `Infinity`
- A literal that overflows, such as `1e400`, is an error
- `NaN` and `Infinity` can't be declared, neither as types nor as values

The bugs found on the way, shadowed globals and `+s`, are now ticket 35.

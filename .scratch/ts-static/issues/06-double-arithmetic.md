# `NaN` and `Infinity` as union members

Status: ready-for-agent
Milestone: 1
Blocked by: 05

Spec: `.scratch/ts-static/spec.md`

## What to build

- `NaN` and `Infinity` are types; `Infinity` covers both signs
- `+`, `-`, `*`, `/`, `%` and `**` on doubles accept and return `double | NaN | Infinity`. Operations that can't fail return `double`: negation, and dividing by a literal of 1 or more.
- `/` is always `double` division
- `<`, `>`, `<=` and `>=` need plain `double` or `bigint` operands
- `Number.isFinite(x)`, `x === NaN` and `x === Infinity` narrow. `x === NaN` can't be emitted unchanged, and `x === Infinity` must match both signs.
- `bigint` `%` returns `bigint | undefined`, unless the divisor is a non-zero literal. `bigint` `**` can fail in JavaScript for negative exponents, so it needs the same treatment.

## Done when

- [ ] `1 / 2` prints `0.5`
- [ ] `a * b + c` needs one test before use as a `double`
- [ ] `10 % n` with `n` zero gives `undefined` and does not throw

# `bigint` literals, indexes and `length`

Status: ready-for-agent
Milestone: 1
Blocked by: 04

Spec: `.scratch/ts-static/spec.md`

## What to build

- A literal without a decimal point or exponent is a `bigint` and is emitted as one, or as a plain number where it converts to `double`
- `bigint` literal types, and unions of them, convert to `double` if exactly representable
- Array and string indexes and `length` are `bigint`. Emitted code converts at the JavaScript boundary and keeps plain numbers where possible.
- `xs[i]` is `T | undefined`; tuples with a literal index give the element type

## Done when

- [ ] `const n = 3; const d: double = n` works and prints `3`
- [ ] `9007199254740993` does not convert to `double`
- [ ] A non-literal `bigint` does not convert to `double`
- [ ] `xs[0]`, `xs[xs.length - 1]` and negative indexes print the right results

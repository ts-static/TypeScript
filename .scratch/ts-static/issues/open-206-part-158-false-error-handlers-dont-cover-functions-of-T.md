# Handlers for all functions of a constraint don't cover a `T`

Status: ready-for-agent
Kind: false-error
Part of: 206, "`match` and tests misjudge which values a `T` can have"
Effect: right programs are errors
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`, ADR 0006
Read: type theory "Matching" and "Generic code", ADR 0007

## Problem

```ts
type Text = () => string;
type Count = () => bigint;
const call = <T extends Text | Count>(v: T): string => match(v, (t: Text) => t(), (c: Count) => `${c()}`);
const written = (v: Text | Count): string => match(v, (t: Text) => t(), (c: Count) => `${c()}`);
const data = <T extends string | bigint>(v: T): string => match(v, (t: string) => t, (c: bigint) => `${c}`);
```

`call` is error 18229, "no handler covers type `T`". `written` and `data` are right. It is the same with `null` in the constraint, and with a `T | string`. A `rest` handler avoids the error.

Found with model 17 (ticket 51) on 2026-12-26, with the compiler at a617b3311f.

## Done when

- [ ] `call` compiles, and its versions call the right function
- [ ] Tests cover `null`, `T | string`, one function type as the constraint, and handlers in both orders
- [ ] Model 17 counts no error 18229 for such handlers under `rejected`

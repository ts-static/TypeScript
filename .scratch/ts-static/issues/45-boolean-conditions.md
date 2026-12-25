# Only `boolean` in conditions

Status: ready-for-agent
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: spec "Conditions" and "Comparisons"

## Problem

TypeScript accepts any type as a condition. JavaScript then treats `0n`, `0.0`, `NaN`, `""`, `null` and `undefined` as false and everything else as true, also an `Error`:

```ts
const show = (result: string | Error): string => result ? "ok" : "failed"; // "ok" for an Error, "failed" for ""
const port = (n: bigint | undefined): bigint => n || 8080;                 // replaces 0 too
```

## Decided

By the user on 2026-12-25:

- The condition of `if` and `?:`, and the operand of `!`, must be `boolean`
- Both operands of `&&` and `||` must be `boolean`, so `name || "default"` and `c && value` are errors
- Everything else is an error that suggests an explicit comparison, such as `v !== undefined`

Also by the user on 2026-12-25, about the details:

- `??` stays as it is, because it tests for `null` and `undefined`
- The literal types `true` and `false` are allowed, and so is a `T extends boolean`. `boolean | undefined` is an error, and so is a `T` without such a constraint.
- For the right operand of `||` and `&&`, the message suggests `??` and `?:`
- Library functions that take a predicate require it to return `boolean`. `filter`, the only one so far, already does. This is for ticket 24.

```ts
const a = (v: string | undefined) => v ? 1 : 2;               // error
const b = (v: string | undefined) => v !== undefined ? 1 : 2; // fine
const c = (v: string | undefined) => v ?? "default";          // fine
const d = (x: bigint, y: bigint) => x > 0 && !(y > 0);        // fine
```

A simpler alternative was to check only the left operand of `&&` and `||`. It would keep `c && value`, but its result is `false | T`, which can't be used as a `T`.

## Notes

- Existing tests use other operands and have to change: `staticLabelParameters`, `staticBigintPlaces`, `staticConversionPlaces` and `staticSpreadErrors`. This list comes from a text search and may be incomplete.
- Ticket 07 converts the operands of `||` to the type of the result. With only `boolean` operands, that has no use any more. Check whether the code can go.

## Done when

- [ ] Error cases cover `if`, `?:`, `!` and each side of `&&` and `||`, for a `string`, `bigint`, `double`, record, `Error`, `boolean | undefined` and an unconstrained `T`
- [ ] `const r: 0.0 | "x" = (0.0 / 0.0) && "x"` is an error. Until then it compiles and gives `NaN`, a false type that the review on 2026-12-24 found.
- [ ] A test with printed output covers `boolean` operands, and that `&&` and `||` still narrow and skip the right operand
- [ ] The existing tests and the playground's examples use only `boolean` conditions

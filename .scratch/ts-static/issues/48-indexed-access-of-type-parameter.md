# Values of type `T["a"]` in generic code

Status: ready-for-agent
Priority: high, before new features
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Generic code" and "Why types stay true"

## Problem

```ts
const g = <T extends { a: string }>(t: T): T["a"] => "y";
const r: "x" = g<{ a: "x" }>({ a: "x" }); // no error, and r is "y"

const h = <T extends { a: string }, K extends "a">(t: T, k: K): T[K] => "y"; // the same
```

TypeScript accepts a value for `T["a"]` if it fits the constraint's `a`. With `static`, `T["a"]` can be any smaller type, so the value has a false type. Found by the review on 2026-12-24, still there at 15673808b3.

## What to build

- Only a value that has type `T["a"]` for every `T` is accepted, such as `t.a`. Everything else is an error.
- The rule is probably in `structuredTypeRelatedToWorker` in `checker/relater.go`, in the case for a target with `TypeFlagsIndexedAccess`

## Done when

- [ ] Both programs are errors, and so is the same with `T extends string[]` and `T[0]`
- [ ] Returning `t.a`, `t[k]` or a value of another variable of type `T["a"]` still works, with printed output
- [ ] Conversions, arguments and results of `match` with such a target are covered

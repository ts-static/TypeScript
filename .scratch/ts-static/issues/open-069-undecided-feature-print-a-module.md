# Printing the object of a module

Status: needs-triage
Kind: feature
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: ticket 16

## Problem

```ts
// main.ts, where b.ts has `export const a = 1;`
import * as ns from "./b.js";
console.log(ns);        // [Module: null prototype] { a: 1n }
console.log({ ...ns }); // { a: 1n }
```

Both values have the type `{ a: 1 }` and are equal with `===`, but print differently. No type is false. Found by ticket 53 on 2026-12-25 at 45269b19cb.

## Proposed

Nothing here is decided.

- `console.log` prints a module like any other record
- Simpler alternative: `ns` can only be used as `ns.name`. It gives up passing a module as a record.

## Done when

- [ ] Both lines print the same, or the first is an error, also for a module inside a record or an array

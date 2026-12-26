# The spread of an optional record keeps a property that is `undefined`

Status: ready-for-agent
Kind: false-type
Part of: 205, "`undefined` is confused with a missing value"
Effect: a false type
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Types and values", tickets 47 and 144, `checker/staticspread.go`

## Problem

```ts
type Change = { note?: { text: string | undefined } };
const noteOf = (change: Change) => ({ ...change.note }); // { text?: string }
console.log(noteOf({ note: { text: undefined } })); // { text: undefined }

type Reply = { text: string | undefined; id: bigint } | { id: bigint };
const copy = (reply: Reply) => ({ ...reply, id: 1 });
```

The property is optional in the result, because `note` can be missing. An optional property is never present with the value `undefined`, but the spread copies it. It is the same if only some members of a union have the property, also for the `rest` of a pattern.

Found with model 18 (ticket 52) on 2026-12-26, at f5479906e8.

## Done when

- [ ] Both functions leave the property out
- [ ] Tests cover `v?.x`, `v | undefined`, unions, two spreads in one literal and generic code
- [ ] Model 18 finds no false type without its exclusion for 178, `isLeftOut("178")`, which is then removed

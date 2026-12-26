# A `.d.ts` file says that an inferred dictionary inside of a record is a record

Status: ready-for-agent
Kind: false-type
Part of: 201, "Small independent bugs"
Effect: the type in the `.d.ts` file is false, but not the one in the program
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: ticket 70

## Problem

```ts
type Notes = { title: string; [key: string]: string };
const either = <T extends { notes: Notes }>(v: T, w: T) => v;
const v = either({ notes: { title: "a", more: "b" } }, { notes: { title: "c" } });
export const found = "a" < "b" ? v : null; // { notes: { title: 'a', more: 'b' } }
```

The inferred `T` has a dictionary under `notes`, `{ title: string; [key: string]: string }`. The `.d.ts` file has `{ notes: { title: string } } | null`, so the value has an undeclared property. For `T extends Notes`, the file is right, and an error message in the program shows the index signature too.

## Cause

Probably the `.d.ts` file describes the property by its initializer, the literal in the call, instead of its type, see `checker/pseudotypenodebuilder.go`.

Found with model 18 (ticket 52) on 2026-12-26, at f5479906e8.

## Done when

- [ ] The file has the index signature
- [ ] Tests cover records in records, lists and results of functions
- [ ] Model 18 finds no false type without its exclusion for 189, `isLeftOut("189")`, which is then removed

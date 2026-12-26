# An entry that is `undefined` gets lost in a dictionary of `T`

Status: ready-for-agent
Priority: normal, a key disappears
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`, ADR 0006
Read: type theory "Known keys are sound", ticket 70

## Problem

```ts
type Table<T> = { [key: string]: T };
const table = <T>(v: { x: T }): Table<T> => v;
const make = <T>(v: T): Table<T> => ({ x: v });
const widen = <T>(v: Table<T>): Table<T | null> => v;
const written = (v: { x: string | undefined }): Table<string | undefined> => v;
type Maybe = string | undefined;
console.log(table<Maybe>({ x: undefined }), make<Maybe>(undefined), widen<Maybe>({ x: undefined }), written({ x: undefined }));
```

The three generic functions give `{}`, and the written one `{ x: undefined }`. The type of the entries mentions `undefined` once `T` is filled in, so the entry has to stay. The conversion is planned before `T` is known, when `T` doesn't mention `undefined`.

Found with model 17 (ticket 51) on 2026-12-26, with the compiler at a617b3311f.

## Done when

- [ ] All four give `{ x: undefined }`
- [ ] `T = string` still gives the same code for a function that isn't affected
- [ ] Tests cover known keys, nested dictionaries and calls across files
- [ ] Model 17 finds no difference without its exclusion for 159, `isLeftOut("159")`, which is then removed

# An entry that is `undefined` gets lost in a dictionary of `T`

Status: ready-for-agent
Kind: data-loss
Part of: 205, "`undefined` is confused with a missing value"
Effect: a key disappears, and a known key has a false type
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`, ADR 0006
Read: type theory "Known keys are sound", ticket 70

## Problem

**Since ticket 152** (2026-12-26): all programs here give the right result. An entry whose type is part of the target's type is no longer left out (`splitUndefinedEntry` in `checker/staticoptional.go`). What is left are the tests and the exclusions in the models. Finding F5 is about the same code.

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

If the lost entry is a known key, the type is false, because a known key is always present (model 18, ticket 52, at f5479906e8):

```ts
const add = <T extends string | undefined>(name: T, key: string, more: { x: T }) => ({ name, [key]: more });
console.log(add<undefined>(undefined, "a", { x: undefined })); // { a: { x: undefined } }, without `name`
```

## Done when

- [ ] `add` keeps the `name`
- [ ] Model 18 finds no false type without its exclusion for 159, `isLeftOut("159")`, which is then removed
- [ ] All four give `{ x: undefined }`
- [ ] `T = string` still gives the same code for a function that isn't affected
- [ ] Tests cover known keys, nested dictionaries and calls across files
- [ ] Model 17 finds no difference without its exclusion for 159, `isLeftOut("159")`, which is then removed

# Reads with a generic key that find nothing

Status: done
Priority: high, before new features
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Generic code", spec "Range proofs", ticket 48

## Problem

```ts
const get = <T, K extends keyof T>(t: T, k: K): T[K] => t[k];
const d: { [key: string]: string } = { a: "x" };
const r: string = get(d, "b");
console.log(r); // undefined
const s: string = get(["a"], 5);
console.log(s); // undefined

const count = <T, K extends keyof T>(m: { [P in keyof T]: bigint }, k: K): bigint => m[k];
const n: bigint = count<{ a?: string }, "a">({}, "a");
console.log(n); // undefined

type Required<T> = { [P in keyof T]-?: T[P] };
const require = <T, K extends keyof T>(t: T, k: K): Required<T>[K] => t[k];
const q: string = require<{ a?: string }, "a">({}, "a");
console.log(q); // undefined
```

There are three causes:

1. `d["b"]` has type `string | undefined`, but the type `T[K]` is `string` for a dictionary or an array
2. A mapped type over `keyof T` keeps the `?` of the properties of `T`, but `m[k]` ignores that `T` can have such properties
3. `T[K]` converts to `Required<T>[K]`, although only the second has no `undefined`

For a `T` that isn't a record, `count<string, "length">("abc", "length")` also gives a number instead of a `bigint`, because a mapped type over `string` is `string`.

Found on 2026-12-25 at 15f69460ff, with the same cause. All programs above still fail there, also with known keys:

```ts
const known: { a: bigint; [key: string]: bigint } = { a: 1 };
const u: bigint = get(known, "b");
console.log(u); // undefined

const required = <T, K extends keyof T>(m: { [P in keyof T]-?: bigint }, k: K): bigint => m[k];
const v: bigint = required<{ [key: string]: string }, string>({}, "b");
console.log(v); // undefined: `-?` can't make the entries of a dictionary present

const record = <K extends string>(m: { [P in K]: bigint }, k: K): bigint => m[k];
const w: bigint = record<string>({}, "b");
console.log(w); // undefined: a mapped type over `K` is a dictionary if `K` is `string`
```

Found by the review of TypeScript's rules (ticket 53) on 2026-12-25 at 45269b19cb. See also `docs/ts-static/unsound-rules.md`.

## Decided

With the user on 2026-12-25. The user asked that `keyof` supports dictionaries.

- For 1, dictionaries: an entry is like an optional property, so `T[K]` includes `undefined` if `T` is a dictionary. The same goes for a written `D[string]`. `keyof D` stays `string`, so `get(d, "b")` compiles and is a `string | undefined`. An experiment did this in three lines at the end of `getPropertyTypeForIndexType` in `checker/checker.go`, for accesses in types. `{ [P in keyof D]: D[P] }` and `Omit` kept their types, and one test changed the position of an error (`staticJsonErrors`).
- For 1, arrays: `keyof T` is `never` if `T` is a string, a number, an array, a tuple, a function or a class. So `get(["a"], 5)` is an error, and generic code needs no constraint. This also solves ticket 60.
- For 2: `m[k]` has type `bigint | undefined`, unless the mapped type removes the `?` or the constraint of `T` rules it out. See `substituteIndexedMappedType` in `checker/checker.go`.
- For 3: `T[K]` doesn't convert to an access of a mapped type that removes the `?`
- Rejected: `t[k]` is an error unless the constraint of `T` proves that it is a record. Then `<T, K extends keyof T>(t: T, k: K) => t[k]` would be an error.

By the user on the same day, after an experiment:

- For 2: `m[k]` includes `undefined` unless every key that `K` can be is a literal that is certainly there: a required property of the constraint of `T`, or any literal for a mapped type over `K`. `-?` doesn't rule it out, which replaces the exception above, because `T` can be a dictionary.
- `{ [P in keyof T]: T[P] }[K]` stays `T[K]`, which already includes `undefined` where it is needed
- For 3: the same condition decides whether `T[K]` converts to `Required<T>[K]`
- A property that is named by a literal stays readable where `keyof` is `never`: `T["length"]` for `T extends string[]`, `C["v"]`, and `"abc"[k]` with `K extends "length"`
- `string[][bigint]` stays `string`, because no generic key reaches an array

- Rejected: `m[k]` always includes `undefined`, and `T[K]` never converts to `Required<T>[K]`. It is simpler, but gives up functions whose constraint proves that the key is there.

## Result

- `staticgenerickeys.go` has the rules, and the tests are `staticGenericKeys` and `staticGenericKeysErrors`
- `keyof D` was `string | double`, so `D[keyof D]` was an error. It is `string` now.
- An entry of `{ [P in keyof D]: D[P] }` has no added `undefined`, but `{ [P in keyof D]: { v: D[P] } }` has `{ v: string | undefined }`, as for an optional property. Otherwise `({ v: t[k] })` would have a false type. As a cost, a `T extends D` doesn't convert to `{ [P in keyof T]: string }` any more, although that would be true.
- An array or class converted to `{ [P in K]?: bigint }` as soon as its `keyof` was `never`, so `convertsToMapped` excludes them
- Reads from a union with a dictionary are ticket 66

## Done when

- [x] None of the programs gives a false type
- [x] A record with required properties still gives exactly `T[K]`, with printed output
- [x] Tests cover dictionaries, arrays, tuples and optional properties, for each of the three causes

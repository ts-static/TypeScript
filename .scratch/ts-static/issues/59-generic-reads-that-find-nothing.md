# Reads with a generic key that find nothing

Status: needs-triage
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

Found by the review of TypeScript's rules (ticket 53) on 2026-12-25 at 45269b19cb. See also `docs/ts-static/unsound-rules.md`.

## Proposed

Nothing here is decided.

- For 1: when `T[K]` gets a dictionary or an array and a key that isn't known to be present, its type includes `undefined`. So `get(d, "b")` is a `string | undefined`.
- Alternative for 1: `t[k]` is an error unless the constraint of `T` proves that it is a record without an index signature. It is simpler, and also solves ticket 60, but gives up generic reads from dictionaries.
- For 2: `m[k]` has type `bigint | undefined`, unless the mapped type removes the `?` or the constraint of `T` rules it out. See `substituteIndexedMappedType` in `checker/checker.go`.
- For 3: `T[K]` doesn't convert to an access of a mapped type that removes the `?`

## Done when

- [ ] None of the programs gives a false type
- [ ] A record with required properties still gives exactly `T[K]`, with printed output
- [ ] Tests cover dictionaries, arrays, tuples and optional properties, for each of the three causes

# `?.` passes on an `Error`

Status: needs-triage
Kind: feature
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: spec "Failures" and "Comparisons"

## What to build

Decided by the user on 2026-12-24: optional chaining supports `Error`, so that steps that can fail don't need a `match` each.

```ts
const upper = (v: string | Error) => v?.toUpperCase();                   // string | Error
const cert = (v: Config | Error | undefined) => v?.tls.cert;             // string | Error | undefined
const first = (v: string[] | Error) => v?.[0];                           // string | undefined | Error
```

Today, each of these is an error, because the property doesn't exist on `Error`.

- `v?.x`, `v?.[i]` and `f?.(…)` continue only if the value is neither `undefined`, `null` nor an `Error`. An `Error` ends the whole chain, like `undefined`, and is its result, unchanged. `null` still gives `undefined`.
- The type of the result includes `Error` only if a value before a `?.` can be one
- JavaScript's `?.` doesn't stop at an `Error`, so the emitted code needs a test. The value may be evaluated only once. Without an `Error` in the type, the output stays as it is.

## Watch out

The user hasn't confirmed what is proposed here.

- **Narrowing:** `v?.x !== undefined` proves that `v` is not `undefined`, but it can still be an `Error`. `v?.x === 1.0` rules out both. TypeScript's rule for the first would give a false type.
- **`v?.message`** compiles today for a `v: { message: bigint } | Error` and reads the property of either. It will read only that of the record, and pass on the `Error`.
- **A plain `Error`:** nothing is left to read in `e?.message`. Proposed: an error that suggests `e.message`.
- **Generic code:** `v: T` can be an `Error` only if the constraint of `T` allows it, because an `Error` never converts to a record

## Not covered

- **`??`** keeps an `Error`: `v ?? "default"` is a `string | Error` for `v: string | Error`. Whether it should replace an `Error` too is open. It would drop the message silently.
- **A function that isn't a method**, such as `JSON.parse(text)` with a `text: string | Error`, can't be reached with `?.`. See chaining in ticket 24.

## Done when

- [ ] A test with printed output covers properties, indexes, calls, long chains, and values that can be `undefined` and an `Error`
- [ ] Narrowing by a chain never gives a false type, with a case for each example above

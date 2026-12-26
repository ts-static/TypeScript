# `{}` as a mapped type with optional properties

Status: resolved
Priority: high, before new features
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Generic code"

## Problem

```ts
type Optional<T> = { [P in keyof T]?: T[P] };
const f = <T>(): Optional<T> => ({});
const s: string = f<string>();
console.log(s); // {}
const xs: (string | undefined)[] = f<string[]>();
console.log(xs); // {}
const c: null = f<null>();
console.log(c); // {}
```

TypeScript accepts `{}` for every mapped type whose properties are optional. But a mapped type over `keyof T` gives the type itself for a primitive `T`, and an array for an array.

Found by the review of TypeScript's rules (ticket 53) on 2026-12-25 at 45269b19cb. See also `docs/ts-static/unsound-rules.md`.

## Decided

By the user on 2026-12-25:

- `{}` is only accepted if the constraint of `T` proves that it is a record, as for spreads (ticket 33, `isAlwaysRecord` in `checker/staticspread.go`), or if the mapped type isn't over `keyof T`
- Rejected: never accept `{}` for a mapped type that depends on a type parameter

Where to build it:

- The rule is at the start of the `default` case for sources in `structuredTypeRelatedToWorker` in `checker/relater.go` (`isPartialMappedType`)

## Done when

- [x] The programs are errors, and so is the same with a class
- [x] `T extends { a: string }` still accepts `{}`, with printed output
- [x] Other conversions to a mapped type over `keyof T` are checked for a `T` that isn't a record

## Comments

Done on 2026-12-25, see `convertsToMapped` in `checker/staticproofs.go`. The same place had another false type: a value of type `{ a?: bigint }` converted to `{ [P in keyof T]?: bigint }`, also if `T` has no `a`, and kept it. Now the keys of the source have to be keys of the mapped type. Ticket 57 decides what counts as a key of `T`, so an optional key of the constraint is still accepted here.

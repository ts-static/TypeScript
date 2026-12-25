# `{}` as a mapped type with optional properties

Status: needs-triage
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

## Proposed

Nothing here is decided.

- `{}` is only accepted if the constraint of `T` proves that it is a record, as for spreads (ticket 33), or if the mapped type isn't over `keyof T`
- Simpler alternative: never accept `{}` for a mapped type that depends on a type parameter
- The rule is at the start of the `default` case for sources in `structuredTypeRelatedToWorker` in `checker/relater.go` (`isPartialMappedType`)

## Done when

- [ ] The programs are errors, and so is the same with a class
- [ ] `T extends { a: string }` still accepts `{}`, with printed output
- [ ] Other conversions to a mapped type over `keyof T` are checked for a `T` that isn't a record

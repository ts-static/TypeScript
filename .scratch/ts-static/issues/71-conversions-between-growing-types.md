# Conversions between types that grow

Status: needs-triage
Priority: low
Blocked by: 62

Spec: `.scratch/ts-static/spec.md`
Read: type theory "What the compiler has to do", ticket 62

## Problem

```ts
type N<T> = { v: T; n?: N<T[]> };
const a = (x: N<"a">): N<string> => x; // error 18200, although no value would change
const b = (x: N<{ p: string; q: string }>): N<{ p: string }> => x; // error 18200, and every level needs another conversion
```

Both are too strict, but not unsound. Ticket 62 compares such types by their declarations for constraints.

## Proposed

Nothing here is decided.

- Accept a conversion like `a`, if the comparison of ticket 62 also proves that no value changes: no property is dropped, no literal becomes another number and no function gets another label
- `b` stays an error. It would need emitted functions that take the conversion of `T` as an argument.

## Done when

- [ ] `a` compiles, with printed output
- [ ] `b`, and `N<3>` to `N<double>`, are still errors

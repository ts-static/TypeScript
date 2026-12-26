# Rest patterns after a computed key

Status: done
Priority: high, before new features
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Types and values"

## Problem

```ts
const f = (k: "a" | "b") => { const { [k]: _, ...r } = { a: 1, b: 2, c: 3 }; return r; };
const r: { c: bigint } = f("a");
console.log(r, r === { c: 3 }); // { b: 2n, c: 3n } false

const g = <T extends { a: bigint }, K extends keyof T>(t: T, k: K): Omit<T, K> => { const { [k]: _, ...r } = t; return r; };
const s = g<{ a: bigint; b: bigint }, "a" | "b">({ a: 1, b: 2 }, "a");
console.log(s, s === {}); // { b: 2n } false
```

The type of `r` has neither `a` nor `b`, but only one of them is missing in the value. The other can come back with another type.

Found by the review of TypeScript's rules (ticket 53) on 2026-12-25 at 45269b19cb. See also `docs/ts-static/unsound-rules.md`.

## Decided

By the user on 2026-12-25:

- A rest element next to a computed key is an error, unless the type of the key is a single literal
- Rejected: `r` has a type for each key, `{ b: bigint; c: bigint } | { a: bigint; c: bigint }`. This doesn't work for `K extends keyof T`.

## Result

- Error 18273 in `checkKeysNextToRest` in `checker/staticrules.go`, tested in `staticRestKeysErrors` and `staticRestKeys`
- A key with a type parameter such as `K extends "a"` is an error too, and so is one of type `never`, because neither is a single literal
- The rule also bans a rest that had a true type: `const { [k]: _, ...rest } = d` for a dictionary without known keys, where `rest` is a dictionary of the same type. This is how a program leaves out one entry.
- Other places with the same cause, a key with several possible names, were checked: `Omit<T, K>` as the target of a conversion drops every key of `K`, and computed keys in literals are ticket 49.

## Done when

- [x] Both programs are errors, or have a true type. That includes a key of type `string`.
- [x] A computed key with a literal type still works, and so does one without a rest element, with printed output

# Conversions between types that grow

Status: ready-for-agent
Priority: high, right after ticket 74
Milestone: 1b
Blocked by: 74

Spec: `.scratch/ts-static/spec.md`
Read: type theory "What the compiler has to do", ticket 62

## Problem

```ts
type N<T> = { v: T; n?: N<T[]> };
const a = (x: N<"a">): N<string> => x; // error 18200, although no value would change
const b = (x: N<{ p: string; q: string }>): N<{ p: string }> => x; // error 18200, and every level needs another conversion
```

Both are too strict, but not unsound. Ticket 62 compares such types by their declarations for constraints.

## Decided

By the user on 2026-12-25:

- Such a conversion compiles if no value changes: no property is dropped, no literal becomes another number and no function gets another label
- It also compiles if every level needs the same code, which becomes one function that calls itself
- `b` stays an error, because every level needs other code. Rejected for now: emitted functions that take the conversion of `T` as an argument.

## Done when

- [ ] `a` compiles, with printed output
- [ ] The programs in the comments compile, with printed output, also in `match` handlers and for `console.log`
- [ ] `b`, and `N<3>` to `N<double>`, are still errors

## Comments

Found on 2026-12-25 at aad98187b8. With `type P<T> = { v: T; n?: P<T> }` and `type A<S> = { v: S; w: string; n?: A<S> }`, these are error 18200 too:

- No value changes, so a proof like that of ticket 74 would be enough: `P<[]>` to `N<string[]>`, also in a `match` handler, and `console.log` of an `N<string[]>`, which converts to `Printable`
- Every level loses `w` and needs the same code: `A<[]>` to `N<string[]>`. The user expects this one to work.

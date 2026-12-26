# Conversions between types that grow

Status: resolved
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

- [x] `a` compiles, with printed output
- [x] The programs in the comments compile, with printed output, also in `match` handlers and for `console.log`
- [x] `b`, and `N<3>` to `N<double>`, are still errors

## Comments

Found on 2026-12-25 at aad98187b8. With `type P<T> = { v: T; n?: P<T> }` and `type A<S> = { v: S; w: string; n?: A<S> }`, these are error 18200 too:

- No value changes, so a proof like that of ticket 74 would be enough: `P<[]>` to `N<string[]>`, also in a `match` handler, and `console.log` of an `N<string[]>`, which converts to `Printable`
- Every level loses `w` and needs the same code: `A<[]>` to `N<string[]>`. The user expects this one to work.

Done on 2026-12-25, see `checker/staticgrowing.go`, and "What the compiler has to do" in the type theory:

- `buildGrowing` plans the conversion of the two declarations once, with type parameters of its own. The plan is used if every place where the declarations occur again needs the same conversions of the type arguments. It is tried for all type arguments, and with those of the source or the target kept.
- A type argument that is the same on every level keeps its type, and one that both sides share is one type parameter. So `null | T` and `{ v?: T }` work.
- If the member of a union that takes a value depends on the level, the conversion compiles if no member would change the value (`keepsValue`). With `type M<T> = { v: { i: "a" } | T; n?: M<{ i: T }> }`, this is so for `{ v: T; n?: … }` to `M<string>`.
- `match` uses the same plan (`fitsByConversion`)

Tests: `staticGrowingConversions`, `staticGrowingConversionsErrors`, and the new model 15. It found no difference in 22,000 conversions with 250,000 values.

Still error 18200, although it could work:

- A function that needs a label, as in ADR 0007, anywhere in a type that also has a union with several members that aren't primitive
- In generic code, a dictionary with a type parameter in a type that swaps its type parameters, because the value could be `undefined`

Changes for the comparison of ticket 74, which model 15 found:

- TypeScript drops `null` from the target if the source can't be `null`. The proof didn't notice that a type parameter was left, so `string` to `null | T` stayed undecided.
- For a source `{ i: S }`, a proof tries `{ i: T }` before `{ i: "a" }`

Whether a growing type contains a function is now found out from its declarations, instead of up to 5,000 of its parts. A program with `n?: null | A<S[]>` took 3 seconds and now takes milliseconds. This also makes the program of ticket 73 compile.

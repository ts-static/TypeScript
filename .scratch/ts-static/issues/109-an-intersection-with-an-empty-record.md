# `T & {}` accepts only records and dictionaries

Status: done
Priority: normal
Milestone: 1b
Blocked by: 91, which moves code in the same files

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Generic code", there `Unmatched<T, Q>`, ticket 106

## Problem

As a type and as a constraint, `{}` accepts only records and dictionaries (ticket 106). In `T & {}`, it still means any value except `undefined` and `null`, as in TypeScript:

```ts
const present = <T>(v: T | undefined, other: T & {}): T & {} => v ?? other;
present<string>(undefined, "none"); // "none"
```

The compiler uses this type itself. After `v !== undefined`, a `v: T` has the type `T & ({} | null)`, after `v !== undefined && v !== null` the type `T & {}`, and `??` gives it too. These types are also written into `.d.ts` files.

## Decided

By the user on 2026-12-26:

- `{}` means the same everywhere, so `T & {}` accepts only records and dictionaries. `present<string>` above is an error.
- Rejected: `T & {}` keeps TypeScript's meaning as an exception

After a comparison with `undefined` or `null`, and after `??`, the type is the one that `match` gives: `Unmatched<T, undefined>`, `Unmatched<T, null>` or `Unmatched<T, undefined | null>`. It exists, can be written, and `.d.ts` files already contain it for `match`:

```ts
const present = <T>(v: T | undefined, other: Unmatched<T, undefined>): Unmatched<T, undefined> => v ?? other;
const list = <T>(v: T | undefined) => v !== undefined ? [v] : []; // Unmatched<T, undefined>[]
```

Rejected: `v` keeps the type `T`. Then `list<string | undefined>("a")` would be a `(string | undefined)[]`. Known disadvantage: the name is longer than `T & {}`, and new to people who know TypeScript. For a fixed type, the result stays a simple type such as `string`.

The first one is an error today, because `v ?? other` has the type `(T & {}) | Unmatched<T, undefined>`.

`isAnyPresentType` in `staticconstraints.go` and its uses then aren't needed any more.

## Done when

- [x] `present<string>` is an error with `T & {}`, and compiles with `Unmatched<T, undefined>`
- [x] A test with `!==`, `??` and a `match` give the same type
- [x] No type of the compiler contains a `{}` that accepts a text, also not in errors and in `.d.ts` files
- [x] `{ ...v, y: 2.0 }` compiles for a `v: T & {}`
- [x] The type theory and the spec describe it

## Comments

Done on 2026-12-26, see `checker/staticpresent.go`. Covered by `staticPresent`, `staticPresentErrors` and `staticPresentDeclaration`. Follows from the decision:

- `Unmatched<T, undefined>` and `Unmatched<T, null>` join: after two tests or handlers, in either order, the type is `Unmatched<T, undefined | null>`. That changes the type of `rest` after `(u: undefined) => …, (n: null) => …`, which was `Unmatched<Unmatched<T, undefined>, null>`. A handler for another type between them keeps them apart.
- The compiler prints it as `Unmatched<T, null | undefined>`, because it prints `null` and `undefined` last and in this order in every union. Both spellings are the same type.
- What `T` can't be is left out: `Unmatched<T, undefined>` after `v ?? other` with `T extends string | undefined`
- `Unmatched<T, undefined | null>` converts to `Unmatched<T, undefined>`, because it rules out more. `present` needs that, as `??` also tests for `null`.
- `T & {}` is `never` for a text, a number, an array, a function and a class, and the union of the members that are records for a union. So the error for `present<string>(undefined, "none")` names the type `never`. A written `string & {}` stays an error of its own, 18210.
- `v ?? other` doesn't convert to `T & {}` any more, unless `T` is always a record. `(v: T): T & {} => v` is an error for a `T extends string | {}`.
- `v?.[key]` has the type `Unmatched<T, undefined | null>[K] | undefined`, which converts to `T[K] | undefined`
- In `T extends {} ? Box<T> : 0`, `T` still doesn't satisfy `Box<T extends {}>`, because the condition goes by assignability until ticket 136

The error `'a' is possibly 'null'` next to "Operator '-' cannot be applied" is gone for `a !== undefined && -a`. It was a second error for the same place.

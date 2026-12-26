# `T & {}` accepts only records and dictionaries

Status: ready-for-agent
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

- [ ] `present<string>` is an error with `T & {}`, and compiles with `Unmatched<T, undefined>`
- [ ] A test with `!==`, `??` and a `match` give the same type
- [ ] No type of the compiler contains a `{}` that accepts a text, also not in errors and in `.d.ts` files
- [ ] `{ ...v, y: 2.0 }` compiles for a `v: T & {}`
- [ ] The type theory and the spec describe it

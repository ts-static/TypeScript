# The type of `[]`

Status: ready-for-agent
Priority: normal, together with ticket 96
Milestone: 1b
Blocked by: 92

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Types and values" and "Generic code", there also "`never` is an ordinary type argument", ticket 96

## Problem

```ts
const empty = []; // error 7034, "implicitly has type 'any[]'", as soon as it is used
const names: string[] = empty;
const text = match(empty, (_: []) => "empty"); // error 18229, "[any, ...any[]]" isn't covered

const state = { items: [] }; // { items: never[] }
const other: { items: [] } = state; // error 2322, `never[]` isn't assignable to `[]`
```

TypeScript gives the variable a type that grows with later calls of `push`, which immutable arrays don't have. Everywhere else, `[]` is a `never[]`, and the compiler doesn't know that such a list is empty.

## Decided

By the user on 2026-12-25, who proposed it:

- `[]` has the type `[]`, as `3` has the type `3`. It converts to every list and to every tuple without required elements.
- **A type parameter isn't widened to its constraint.** For `sorted([])` with `T extends { id: bigint }`, `T` is `never` as today, and `const list: Named[] = sorted([])` works. Unlike a number, a list of `never` is useful without widening, because it converts to every list.
- Rejected: to widen `T` to its constraint, or else to an error. `sorted([])` would be a `{ id: bigint }[]`, which has no `name`.
- Stays as it is: `fold([1, 2], [], (list, n) => [...list, n])` is an error and needs `fold<bigint, bigint[]>`

## Experiment

On 2026-12-25, not in the repository. Two changes were enough: in ts-static, `checkArrayLiteral` in `checker.go` returns the empty tuple type for a literal without elements, and a variable with `[]` as its initializer doesn't get `autoArrayType`. Of 215 static tests, two changed, only in the text of an error (`[]` instead of `never[]`).

## Done when

- [ ] The programs above compile, with printed output
- [ ] Tests cover `[]` in records, nested lists, `?:`, `??`, spreads, `===`, results of functions, declaration files, type arguments with and without a constraint, and `match`, also where a handler becomes unreachable
- [ ] `Named[]` from `sorted([])` works, directly, through a variable, and with a variable that holds `[]`
- [ ] The spec and the type theory describe the type of `[]`

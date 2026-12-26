# `===` with a property of a `T` whose type argument has a literal

Status: ready-for-agent
Kind: docs
Part of: 149, "`===` gives another result if a type is written twice"
Effect: documentation and a test
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Which numbers widen", tickets 135 and 156

## Problem

```ts
type Cell = { row: 1 | "header" };
const isAt = <T extends { row: bigint | string }>(item: T, row: double | string): boolean => item.row === row;
const isAtCell = (item: Cell, row: double | string): boolean => item.row === row;
const cell: Cell = { row: 1 };
console.log(isAtCell(cell, 1.0)); // true
console.log(isAt<Cell>(cell, 1.0)); // false
```

Since ticket 135, a generic function compares like the same function written for the type argument, except here. `item.row` has the type that the constraint gives it, `bigint | string`, and not `T["row"]`, so nothing shows that the value can be a literal. No type is false. It was the same before ticket 135.

For `T extends { row: bigint }` and a `double`, the comparison is error 2367, so only unions give a wrong result without an error. A parameter `row: T["row"]` compares as decided.

Found with ticket 135 on 2026-12-26.

## Decided

By the user on 2026-12-26: **it stays as it is.** Reading from a `T` goes through the constraint, as decided in ticket 48, so `item.row` is a `bigint | string`, and its literal is forgotten. A function whose parameter has the type `{ row: bigint | string }` gives `false` too.

- The same holds for patterns and for a constant with the value of `item.row`
- To keep the literal, name the type of the property: `<R extends bigint | string>(item: { row: R }, …) => item.row === row` gives `true`
- Accepted: `item === { row }` is `true`, because a `T` keeps its literals, and `item.row === row` is `false`
- Rejected: looking at the type argument in `===`, because moving `item.row` into a constant would change the result. Giving every read the type `T["row"]`, which reverses ticket 48 and needs more versions. An error in `isAt`, which also hits calls where it makes no difference.

## Done when

- [ ] The type theory says under "Which numbers widen" that a read from a `T` forgets literals, and why
- [ ] A test covers a read, a pattern, a named type and the whole value

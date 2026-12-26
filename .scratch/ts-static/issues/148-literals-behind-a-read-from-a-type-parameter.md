# `===` with a property of a `T` whose type argument has a literal

Status: needs-triage
Priority: normal
Milestone: 1b
Blocked by: 156, which may change what a read from a `T` gives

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

## Proposed

Two possible rules:

- The value counts as a `bigint`, as today, because this is the type that the editor shows for `item.row`. The type theory then says that a read from a `T` forgets literals.
- The comparison looks at the type that the value has for the type argument, and gets versions. This covers `item.row === row`, but not `const { row } = item` or `items.map(item => item.row)`, whose types don't mention `T` either.

## Done when

- [ ] The user has decided the rule, and the type theory describes it

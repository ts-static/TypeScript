# `===` gives another result if a type is written twice

Status: ready-for-agent
Kind: incorrect-result
Effect: wrong results
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Which numbers widen" and "Members of a union"

## Problem

```ts
type One = { x: 1 };
type Wide = { x: double; k?: string };
const written = (a: { x: 1 } | Wide, b: { x: 1 } | Wide): boolean => a === b;
const named = (a: One | Wide, b: One | Wide): boolean => a === b;
console.log(written({ x: 1 }, { x: 1.0 })); // true
console.log(named({ x: 1 }, { x: 1.0 })); // false
```

Both functions have the same types. By the rule "If both sides have the same types of numbers, nothing widens", both results should be `false`.

`compare` in `checker/equality.go` finds out with `slices.Contains` whether both sides have a member (`isShared`), so two members that are written the same are different ones. It also compares `left == right` for whole types. Both should use `isTypeIdenticalTo`. Model 13 doesn't find it, because it leaves out values that fit several members of a union.

Found with ticket 135 on 2026-12-26, and already there at c5d3b5e4cc.

## Parts

These tickets are also about which types `===` takes for the same, and are done together with this one, see "Bugs" in `docs/agents/ts-static.md`.

| Ticket | Problem | Cause |
| --- | --- | --- |
| 150 | Storing a function that compares a `T` with its own spread is an error | related, and depends on this ticket |
| 148 | `===` with a property of a `T` whose type argument has a literal | decided: stays as it is, needs only documentation and a test |

## Done when

- [ ] Every ticket under "Parts" is resolved, or moved if it has another cause
- [ ] Both functions give `false`, also inside of records, lists and generic code
- [ ] Model 13 covers it, or its description says why it doesn't

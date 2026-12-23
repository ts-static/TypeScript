# A union value belongs to one member

Status: ready-for-agent
Milestone: 1
Blocked by: 07

Spec: `.scratch/ts-static/spec.md`

## What to build

Union values as defined in `docs/ts-static/type-theory.md` and ADR 0004: a value becomes the first member that its type converts to, and a union in which a later member converts to an earlier one is an error.

This ticket is the parent of these tickets, and is resolved when they are:

| Ticket | Content |
| --- | --- |
| 18 | The error for such unions, and conversions where the order makes no difference |
| 19 | Keep the written order of unions |
| 20 | Labels for functions, and calling a union of functions |
| 21 | Source members that overlap and are tuples or dictionaries |

The rules are modelled in `.scratch/ts-static/models/5-one-member.mjs`.

## Done when

- [x] `b: { x: 1 } | { y: 2 }` made from `{ x: 1, y: 2 }` is `{ x: 1 }`, and `{ y: 2 } | { x: 1 }` gives `{ y: 2 }`
- [x] `Animal | Dog` is an error and `Dog | Animal` is not
- [x] Error 18197 no longer exists
- [x] Programs whose unions are all exclusive emit no additional code

## Comments

- The first version of this ticket kept several views of a value. It was dropped, because `const { x, y } = c` could then give a combination of values that no member allows. ADR 0004 has the reasons.

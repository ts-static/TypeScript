# Keep the written order of unions

Status: ready-for-agent
Milestone: 1
Blocked by: 18
Parent: 13

Spec: `.scratch/ts-static/spec.md`

## What to build

TypeScript sorts the members of a union, partly by name, so `B | A` and `A | B` are the same type. With `static`, they are different types that convert to each other.

- Keep the order through aliases, type arguments, narrowing and `Exclude`
- An inferred union has the order in which its parts appear in the source
- Convert to the first member that fits. This replaces error 18197.
- If a value belongs to several members of the source, the first one decides

This changes a central part of the checker (`insertType` and `CompareTypes`), which finds members by binary search and uses the list of members as the identity of a union. Without the option, nothing may change. Look for the smallest change first, such as storing the order next to the sorted list.

## Done when

- [ ] `{ x, y }` to `{ x } | { y }` gives `{ x }`, and to `{ y } | { x }` gives `{ y }`
- [ ] Renaming a type doesn't change a result
- [ ] The order is the same in every file and with several checkers
- [ ] `A | B` and `B | A` convert to each other without a copy

## Comments

- A type argument can create a union that would be an error if it was written, such as `OrDog<Animal>` with `type OrDog<T> = T | Dog`. It is not reported and not collapsed (ticket 18). Today a `Dog` converted to it stays whole, but the first member that fits would be `Animal`, so this ticket has to decide which applies.

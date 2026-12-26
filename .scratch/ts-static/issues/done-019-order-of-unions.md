# Keep the written order of unions

Status: resolved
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

- [x] `{ x, y }` to `{ x } | { y }` gives `{ x }`, and to `{ y } | { x }` gives `{ y }`
- [x] Renaming a type doesn't change a result
- [x] The order is the same in every file and with several checkers
- [x] `A | B` and `B | A` convert to each other without a copy

## Comments

- A type argument can create a union that would be an error if it was written, such as `OrDog<Animal>` with `type OrDog<T> = T | Dog`. It is not reported and not collapsed (ticket 18). Today a `Dog` converted to it stays whole, but the first member that fits would be `Animal`, so this ticket has to decide which applies.
- Decided: a conversion takes the first member that the source converts to where it is written, before any type argument is filled in. A `Dog` becomes an `Animal` in `OrDog<Animal>`, but stays a `Dog` when a generic function returns it as `T | Dog`, also with `T extends Animal`. This also allows conversions such as `{ name; bark; age }` to `T | Dog`, which were error 18198.
- With `static`, the list of members itself is in the written order, instead of a second list next to the sorted one. Everything that maps or filters a union then keeps the order without a change, and `A | B` and `B | A` get different identities. `undefined`, `string`, `boolean` and other keywords are still sorted and come first, because the checker relies on it. Literals keep their order, because distributing over them creates unions.
- Where branches meet, `keepDeclaredOrder` in `checker/flow.go` restores the order of the declared type.
- Members of the source that aren't exclusive are tested in order (`getMemberTest`). Overlapping functions, tuples and dictionaries are error 18199.
- Checked with 22,500 random conversions between unions of records and arrays: all 270,000 values were the ones that a separate model of the rules gives. The generator is `.scratch/ts-static/models/6-emitted-conversions.mjs`. `TS_CHECK_ORDER_FUZZ` finds no difference that involves unions, with up to four checkers.
- Ticket 20 adds an exception: `A | B` to `B | A` emits code if functions in them need labels, because a label is an index (ADR 0007).

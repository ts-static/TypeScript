# Spreads that would have to be converted by the value of another part, or have a method

Status: done
Part of: 152, "`?:`, `??` and `match` drop properties although all types are the same"
Effect: an error for a right program
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: ticket 144, type theory "Members that lose their own values"

## Problem

```ts
type Address = { street: string };
type Full = { street: string; note: string };
type Event = { type: "in"; at?: Address } | { type: "out"; at?: { zip: string } };
const full: Full = { street: "Main St", note: "ring twice" };
const add = (event: Event) => ({ at: full, ...event }); // error 18199

const none: { get?: () => Address } = {};
const method = { get() { return full; }, ...none }; // error 18199
```

**First:** a remaining `at` becomes an `Address` if `event` is the first member, and stays a `Full` if it is the second. Ticket 144 converts each part before it is spread, when the other parts aren't known yet. Before ticket 144, the result had a false type.

It could be solved by converting the finished object, from the type with the unreduced unions to the type of the literal. That finds the member by `type`, but functions would need labels for the unreduced union.

**Second:** the walker converts expressions, and a method isn't one. `get: () => full` works. `visitDictionaryLiteral` has the same gap for methods that need a label.

## Done when

- [x] `add` returns `{ at: { street }, type: "in" }` and `{ at: { street, note }, type: "out" }`, or the error says what to write instead
- [x] The same for the method
- [x] `staticSpreadConversionsErrors.ts` has the new results

## Result

Done with ticket 152. A spread no longer converts the property, so `at` is a union and the first program compiles (`staticSpreadConversions`).

The method stays an error, if its value would need a label. The new error 18304 says to write it as a property with a function (`staticSpreadConversionsErrors`).

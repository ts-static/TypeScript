# Spreads that would have to be converted by the value of another part, or have a method

Status: needs-triage
Part of: 152, "`?:`, `??` and `match` drop properties although all types are the same"
Effect: an error for a right program
Blocked by: 152, after which a spread no longer converts the property, so the first error should go away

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

- [ ] `add` returns `{ at: { street }, type: "in" }` and `{ at: { street, note }, type: "out" }`, or the error says what to write instead
- [ ] The same for the method
- [ ] `staticSpreadConversionsErrors.ts` has the new results

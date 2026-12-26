# A `T` in a list converts to a dictionary with entries of another type

Status: ready-for-agent
Kind: false-type
Part of: 203, "Conversions of a `T` next to other types"
Effect: a false type
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Conversion" and "Generic code", ticket 70

## Problem

```ts
type Prices = { [item: string]: double };
type Shop = { tea?: double; owner: string };
const list = <T extends { tea?: double }>(prices: T): Prices[] => [prices];
const shop: Shop = { owner: "Ann" };
const [first] = list<Shop>([shop][0] ?? shop);
console.log((first?.owner ?? 0.0) * 2.0); // NaN, because it is "Ann"
```

`T` can have properties that the constraint doesn't declare, and the dictionary gets them as entries. Without the list, a call with such a `T` is error 18199, "Converting type `Shop` to type `Prices` is not supported yet". In a list, there is no error, also for `(prices: T[]): Prices[] => prices`.

Found with model 18 (ticket 52) on 2026-12-26, at f5479906e8.

## Done when

- [ ] The call is an error, as without the list, or the entries of the dictionary have the right type
- [ ] Tests cover lists, tuples, records, unions and the results of `map` with a `T` inside
- [ ] Model 18 finds no false type without its exclusion for 186, `isLeftOut("186")`, which is then removed

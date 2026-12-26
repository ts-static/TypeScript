# A generic key of a union of dictionaries can find nothing

Status: ready-for-agent
Kind: false-type
Part of: 205, "`undefined` is confused with a missing value"
Effect: a false type
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Generic code", tickets 59, 66 and 79, `checker/staticgenerickeys.go`

## Problem

```ts
type Price = { amount: double };
type Prices = { tea: Price; [item: string]: Price } | { milk: Price; [item: string]: Price };
const get = <T extends { [item: string]: Price }, K extends keyof T>(prices: T, item: K): T[K] => prices[item];
const prices: Prices = { tea: { amount: 2.5 } };
console.log(get<Prices, "bread">(prices, "bread").amount); // TypeError: Cannot read properties of undefined
```

`T[K]` has no `undefined` if `T` is a union of dictionaries, and no member knows the key. For one dictionary, for the key `"milk"`, and for the same read without type parameters, the `undefined` is there.

`T` is also such a union if it is inferred from two literals with different keys, as in `get({ tea: … }, {}, "bread")` for a function with two parameters of type `T`.

A pattern has the same gap for a union that is written, where `prices[item]` is error 2536. `n` has the type `1.5 | Text`, but is `undefined`:

```ts
type Text = () => string;
const read = <T extends { y: bigint }, K extends keyof T>(v: T, k: K, d: { [key: string]: 1.5 } | { a: Text; [key: string]: Text }) => (({ [k]: n }) => n)(d);
console.log(read({ y: 1 }, "y", {}));
```

Found with model 18 (ticket 52) on 2026-12-26, at f5479906e8.

## Done when

- [ ] The program is an error, because the result can be `undefined`
- [ ] Tests cover keys that no, one and every member knows, inferred unions, and mapped types over `keyof T`
- [ ] Model 18 finds no false type without its exclusion for 181, `isLeftOut("181")`, which is then removed

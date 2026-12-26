# A read from a `T` converts the value to an earlier member of the constraint

Status: ready-for-agent
Kind: data-loss
Part of: 202, "A `T` is treated as its constraint"
Effect: data gets lost and numbers change without an error
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`, ADR 0006
Read: type theory "Generic code" and "Which numbers widen", ticket 48, `buildRead` in `checker/`

## Problem

**Since ticket 152** (2026-12-26): the first program prints `bigint bigint`, because the literal `1` stays next to `decimal`. The second one still loses the `note`.

```ts
type Price = { kind: "exact"; amount: decimal } | { kind: "rounded"; amount: 1 };
const amount = <T extends Price>(price: T) => price.amount;
const written = (price: Price) => price.amount;
const kind = (amount: 1 | decimal): string => match(amount, (d: decimal) => "decimal", rest => "bigint");
const one: { kind: "rounded"; amount: 1 } = { kind: "rounded", amount: 1 };
console.log(kind(amount(one)), kind(written(one)));
```

This prints `decimal bigint`. The type argument is the second member of `Price`, so its amount is the `bigint` 1. `price.amount` first converts it to `decimal | 1`, and takes the `decimal` because it comes first. In the function without a type parameter, the value belongs to the second member, so its amount stays as it is.

A record loses a property in the same way:

```ts
type Item = { kind: "a"; info: { id: bigint } } | { kind: "b"; info: { id?: bigint; note: string } };
const info = <T extends Item>(v: T) => v.info;
type Own = { kind: "b"; info: { id: bigint; note: string } };
const own: Own = { kind: "b", info: { id: 1, note: "n" } };
console.log(info<Own>(own)); // { id: 1n }, without the note
```

It also happens for `{ h: 1.5 }` next to `{ h?: decimal }`, and for `{ h: undefined }` next to a dictionary.

Found with model 17 (ticket 51) on 2026-12-26, with the compiler at a617b3311f.

## Done when

- [ ] The program prints `bigint bigint`
- [ ] Tests cover reads by name, text, key and pattern, optional properties, and dictionaries
- [ ] Model 17 finds no difference without its exclusion for 156, `isLeftOut("156")`, which is then removed

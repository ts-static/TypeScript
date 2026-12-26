# A conversion of a `T` that isn't supported has no error inside of a record or list

Status: ready-for-agent
Kind: false-type
Part of: 203, "Conversions of a `T` next to other types"
Effect: a false type
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Generic code", errors 18199 and 18245, ticket 191

## Problem

**Since ticket 152** (2026-12-26): the result of `rest` has the type `{ id: bigint } | Omit<Item, "id">`, so `{ id: 1n }` is right, and only the first program is wrong.

```ts
type Item = { size: bigint; note?: string } | { width: double };
type Short = { note?: string } | { width: double };
type Secret = { size: bigint; password: string };
const shorten = <T extends Item>(item: T): { item: Short } => { const box = { item }; return box; };
console.log(shorten<Secret>({ size: 1, password: "1234" })); // { item: { size: 1n, password: '1234' } }
```

The value keeps `size` and `password`, which `Short` doesn't declare. If `shorten` returns the `item` itself as a `Short`, the call is error 18199, "not supported yet". Here, the value stays whole without an error. It is the same for `[item]`. With `({ item })` as the result, without the constant, the value is converted.

The result of a `match` can stay whole in the same way. This gives `{ id: 1n }` for the type `Omit<Item, "id">`:

```ts
type Text = () => string;
type Item = { texts?: { title: Text; [key: string]: Text }; id: bigint };
const rest = <T extends Item>(item: T) => {
    const parts = (({ id, ...r }) => ({ id, r }))(item);
    const some = match(item.texts, (t: undefined) => t, texts => parts);
    return match(some, (n: undefined) => item, (p: { id: bigint; r: Omit<Item, "id"> }) => p.r);
};
console.log(rest<{ id: bigint }>({ id: 1 }));
```

Found with model 18 (ticket 52) on 2026-12-26, at f5479906e8.

## Done when

- [ ] `shorten` gives `{ item: {} }`, or is an error in the function or at the call
- [ ] Tests cover records, lists, tuples, dictionaries and functions around the `T`
- [ ] Model 18 finds no false type without its exclusion for 196, `isLeftOut("196")`, which is then removed

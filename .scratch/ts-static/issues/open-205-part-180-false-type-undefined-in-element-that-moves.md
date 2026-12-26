# An element that can be `undefined` gets a place that doesn't allow it

Status: ready-for-agent
Kind: false-type
Part of: 205, "`undefined` is confused with a missing value"
Effect: a false type and an exception
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Elements that move", ticket 68

## Problem

```ts
const withCount = (names: [string?], order: { count?: bigint }) => [...names, order.count] as const;
const next = (row: [string | bigint | undefined, bigint?]): string =>
    match(row, ([name, count]: [string, bigint]) => `${name} ${count + 1}`, rest => "no count");
console.log(next(withCount(["Ann"], {})));
```

This throws "Cannot mix BigInt and other types". `order.count` is `undefined` and moves to the second place, whose type is `bigint?`. An optional element is never present with the value `undefined`, so the type has to be `(bigint | undefined)?`, as it is for an argument of the type `bigint | undefined`. Only the `undefined` of an optional property gets lost, also in a union and in the elements of a later spread.

The same `undefined` gets lost in an inferred type argument. The result of this call has the type `[string?]`, but is `[undefined]`. With `wrap<string | undefined>(undefined)`, the type is `[(string | undefined)?]`:

```ts
const wrap = <T extends string | undefined>(v: T): [T?] => [v];
const options: { name?: string } = {};
console.log(wrap(options.name));
```

## Cause

Probably `checker/staticmoves.go`: the type of an optional property contains the special `undefined` of a missing value, which is removed when the place becomes optional.

Found with model 18 (ticket 52) on 2026-12-26, at f5479906e8.

## Done when

- [ ] The program is an error, or prints `no count`
- [ ] Tests cover reads with `?.`, indexes, unions, several places, spreads of arrays, and generic code
- [ ] Model 18 finds no false type without its exclusion for 180, `isLeftOut("180")`, which is then removed

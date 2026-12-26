# `v ?? w` has the type `{}` for a text

Status: done
Part of: 152, "`?:`, `??` and `match` drop properties although all types are the same"
Effect: a false type, also outside of generic code
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: tickets 106 and 146

## Problem

```ts
const orEmpty = (name: string | undefined, none: {}) => name ?? none; // has the type {}
console.log({ size: 1.5, ...orEmpty("Ann", {}) }); // { '0': 'A', '1': 'n', '2': 'n', size: 1.5 }
const text = (n: bigint | undefined, { id, ...rest }: { id: bigint }) => n ?? rest;
console.log(text(2, { id: 1 })); // 2n
```

TypeScript finds a text assignable to `{}` and removes it from the type of the result. For `b ? name : none` and `[name, none]`, the conversion of the text to `{}` is error 18196 then, see ticket 146. For `??`, there is no error, and the value has a false type. It is the same for every primitive. An array on the left is an error, and a record is converted.

## Cause

`visitBinary` in `checker/conversionwalker.go` adds all primitive members of the left side to the target of the left side, so that `null` and `undefined` don't have to convert. So no other primitive is checked either.

Ticket 152 decides that an inferred union drops nothing, which probably fixes this too.

Found with model 18 (ticket 52) on 2026-12-26, at f5479906e8.

## Done when

- [x] Both functions have the type `string | {}` and `bigint | {}`, or are errors as for `?:`, depending on ticket 146
- [x] Tests cover each primitive, literals, and a `{}` that comes from a parameter, a rest element and a generic function
- [x] Model 18 finds no false type without its exclusion for 183, `isLeftOut("183")`, which is then removed

## Result

Done with ticket 152: the types are `string | {}` and `bigint | {}`. Tests: `staticJoinedUnions`.

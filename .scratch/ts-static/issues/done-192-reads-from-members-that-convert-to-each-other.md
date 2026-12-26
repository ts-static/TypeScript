# A read from a `T` keeps an undeclared property that another member declares

Status: done
Part of: 202, "A `T` is treated as its constraint"
Effect: a false type
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Generic code", tickets 48 and 156, error 18220

## Problem

```ts
type Post = { kind: "image"; info: { width?: double } } | { kind: "text"; info: {} };
type Draft = { kind: "text"; info: { width: string } };
const infoOf = <T extends Post>(post: T) => post.info; // { width?: double } | {}
const draft: Draft = { kind: "text", info: { width: "wide" } };
const info: { width?: double } = infoOf<Draft>(draft);
console.log(info, (info.width ?? 0.0) * 2.0); // { width: 'wide' } NaN
```

`post.info` converts the value to the union of what the members of the constraint declare. The emitted code copies `width` without looking at its type, although it is a `string` here and belongs to the `{}`. In the function without a type parameter, the call converts the value to `Post`, which removes `width`.

The two members of the union convert to each other. Written by hand, `{ width?: double } | {}` is error 18220, but nothing reports it for the type of a read. It is the same for `{ size?: double; note?: string }` next to `{ note?: string }`. Ticket 156 is about the same place, but loses data there, and no type is false.

Ticket 152 doesn't fix this: it allows such unions as inferred types, so they become more common. The value has to be converted by the member that it belongs to.

Found with model 18 (ticket 52) on 2026-12-26, at f5479906e8.

## Done when

- [x] `infoOf<Draft>(draft)` has no `width` that is a `string`
- [x] Tests cover reads by name, text, key and pattern, and optional properties with functions and classes
- [x] Model 18 finds no false type without its exclusion for 192, `isLeftOut("192")`, which is then removed

## Result

Done with ticket 152: the read has the type `{ width?: double } | {}`, and its value is converted to it. Tests: `staticJoinedPlaces`.

# The compiler crashes for the spread of a value with an error into a tuple

Status: ready-for-agent
Kind: crash
Part of: 201, "Small independent bugs"
Effect: a crash while a program is written
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: ticket 78

## Problem

```ts
const v: { a: string } = { a: "" };
export const list = [...v.b, 1] as const;
export const pair: [string] = [...v.b, v.a];
```

`v` has no `b`, which should be error 2339. Instead, the compiler panics with "invalid memory address or nil pointer dereference" in `mayHoldFunction`, called by `visitJoinedTuple` in `checker/staticjoins.go`. Each of the two lines is enough. The type of an error has no elements there.

With an optional element after it, as in `[...v.b, ...w] as const` for a `w` of the type `[F?]` with a function type `F`, the panic comes from `TupleNormalizer.normalize`, which calls `getUnionTypeEx`.

Found with model 18 (ticket 52) on 2026-12-26, at f5479906e8.

## Done when

- [ ] Both lines are error 2339
- [ ] The other places that read the elements of a spread are checked
- [ ] Model 18 finds no false type without its exclusion for 188, `isLeftOut("188")`, which is then removed

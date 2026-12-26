# A spread with an optional property gives the property a false type

Status: needs-triage
Priority: high
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: `docs/adr/0004-union-values-belong-to-one-member.md`, ticket 7 "Conversions drop undeclared properties"

## Problem

```ts
type Point = { x: double };
type Named = { x: double; y: string };
const named: Named = { x: 2, y: "a" };
const change: { value?: Point } = {};
const changed = { ...{ value: named }, ...change };
const moved: { x: double; y: double } = { y: 5, ...changed.value };
console.log(moved.y); // NaN, although it has to be 5
```

`change` may not have a `value`, so `changed.value` can come from either side. TypeScript gives it the type `Named | Point`, and then removes `Named`, because it is a subtype of `Point`. But the value is still the whole `named`, and nothing removes its `y`. So the second spread overwrites 5 with a text, and the program computes with a `double` that is a text.

The other way round, with a `Point` on the left and an optional `Named` on the right, gives `NaN` as well.

**Cause:** `getSpreadType` in `checker/checker.go` calls `getUnionTypeEx` with `UnionReductionSubtype`, but `conversionwalker.go` doesn't convert the properties of a spread. Ticket 91 checked all other uses of this reduction, see `usesOfUnionOrder` in `checker/staticunions_test.go`.

## To decide

In an experiment, `getForgetfulUnionReduction()` in this place made both programs errors, because `y` can be a `string`. That is the smallest fix. But then the other way round gives `Point | Named`, an order that a written union must not have, because a `Named` would become a `Point`. It has to be decided whether such a type is fine for a value that already exists, or whether the value is converted.

## Done when

- [ ] Both programs are errors or print 5
- [ ] Tests cover both directions, a spread of a union, several spreads in one literal, and a value that is a function
- [ ] The entry for `Checker.getSpreadType` in `usesOfUnionOrder` is removed, or has a reason why it is right

## Comments

Found with ticket 91 on 2026-12-26, and already there at a617b3311f.

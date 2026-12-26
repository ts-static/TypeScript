# A spread with an optional property gives the property a false type

Status: done
Priority: high
Blocked by: 109, which may change the same files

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

## Decided

By the user on 2026-12-26:

- **A spread converts the value to the type that the property gets.** `changed.value` keeps the type `Point`, and `y` is dropped, as `?:`, `??` and lists do already:

```ts
type Address = { street: string };
type Full = { street: string; note: string };
type Order = { address: Full; total: double };
const update = (order: Order, change: { address?: Address }) => ({ ...order, ...change });
const updated = update({ address: { street: "Main St", note: "ring twice" }, total: 5 }, {}); // no `note`, as with `change.address ?? order.address`
const label = { note: 1.5, ...updated.address }; // note is 1.5, today "ring twice"
```

- This holds for both sides, the remaining value and the one that replaces it
- If both have the same type, or neither converts to the other, nothing changes and nothing is emitted
- Rejected: `getForgetfulUnionReduction()` in this place, so that the type is `Full | Address`. `updated.address` would keep its `note`, unlike with `??`, and the other way round the union has an order that can't be written.

The type theory says that spreads need no emitted code; that changes for this case.

## Done when

- [x] Both programs print 5, and `update` gives no `note`
- [x] Tests cover both directions, a spread of a union, several spreads in one literal, a value that is a function, numbers that widen, nested and generic types, and dictionaries
- [x] Each part is evaluated once and in the written order
- [x] The type theory and the spec describe it
- [x] The entry for `Checker.getSpreadType` in `usesOfUnionOrder` is removed, or has a reason why it is right

## Comments

Found with ticket 91 on 2026-12-26, and already there at a617b3311f.

**Done on 2026-12-26**, in `staticspread.go`. Each part is converted before it is spread, so nothing has to be found out about the finished object, and functions need no additional labels. The tests are `staticSpreadConversions.ts` and `staticSpreadConversionsErrors.ts`.

- With three or more parts, a value is converted once, to the final type of the property, not through the types in between
- A number that is written keeps its declared type, as for `??`
- Two cases are an error instead of a false type, see ticket 147: the target depends on another part that is a union, and a method would have to be converted
- `{ v: "x", ...change }` with `change: { v?: {} }` is an error, as `change.v ?? "x"` is, see ticket 146
- 1,600 random spreads gave the same values as the same program with `!== undefined`, apart from ones that ticket 146 covers and one where the operands of `? :` give the union another order

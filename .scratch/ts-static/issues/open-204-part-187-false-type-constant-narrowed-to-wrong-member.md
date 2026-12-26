# A constant with a union type is narrowed to another member than the value has

Status: ready-for-agent
Kind: false-type
Part of: 204, "The type and the emitted code choose different members of a union"
Effect: a false type and an exception, also outside of generic code
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Conversion", ADR 0004, ticket 154

## Problem

**Since ticket 152** (2026-12-26): the first program is error 18299, because `Item` would keep the `owner`. So nothing is lost there without an error. The cause is still there: the narrowed type follows TypeScript's rules. The second program hasn't changed.

```ts
type Draft = { title?: string; price?: decimal };
type Item = { price?: double; owner: { name: string } };
const item: Draft | Item = { owner: { name: "Ann" }, price: 1.5 };
console.log(item.owner.name); // TypeError: Cannot read properties of undefined
```

The literal converts to `Draft`, the first member that it converts to, and loses its `owner`. But the compiler narrows the type of `item` to `Item`. So `item.owner` is no error, although it is one for a parameter of the type `Draft | Item`.

A literal can be wrong too. For `s = { ...v, y: k }` with a `T extends { y: "x"; x?: { [key: string]: bigint } }` and a key `k` of `T`, and `p = (({ x, ...r }) => ({ r }))(s)`, the constant `const key: "x" | "y" = p.r["y"]` has the type `"x"` afterwards, but is `"y"`.

## Cause

The type after the assignment is found by the rules of TypeScript for assignments, and the member of the value by the conversion. Ticket 154 has the same general cause for the labels of functions, and ticket 190 a similar one in versions.

Found with model 18 (ticket 52) on 2026-12-26, at f5479906e8.

## Done when

- [ ] `item.owner` is an error, or the literal becomes an `Item`
- [ ] The type after an assignment is always the member that the value was converted to, which a test covers for literals, variables, a `T`, spreads and default values
- [ ] Model 18 finds no false type without its exclusion for 187, `isLeftOut("187")`, which is then removed

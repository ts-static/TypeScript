# `v ?? w` loses properties of a `T` whose constraint is a union

Status: ready-for-agent
Kind: data-loss
Part of: 202, "A `T` is treated as its constraint"
Effect: data gets lost without an error
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`, ADR 0006
Read: type theory "Generic code", tickets 48 and 78, `getNarrowableTypeForReference` in `checker/checker.go`

## Problem

```ts
type Item = { kind: "a" } | { kind: "b" };
type Note = { kind: "b"; note: string };
const orElse = <T extends Item>(v: string | undefined, w: T) => v ?? w;
const first = <T extends Item>(w: T) => { const [x] = [w]; return x; };
const note: Note = { kind: "b", note: "call back" };
console.log(orElse<Note>(undefined, note), first<Note>(note)); // both are { kind: "b" }
```

Both results have the type `Item` instead of `T`, so the value is converted and loses its `note`. The same functions for `Note` keep it. They also do with one member in the constraint, with the result type `string | T`, and with `b ? w : "none"`, `[w]` and `match`.

## Cause

`getNarrowableTypeForReference` replaces a `T` with a union as its constraint by that constraint if the type that the context expects isn't generic. TypeScript does this so that comparisons can narrow the value. For the right side of `??`, the context is the type of the left side, and for `[w]` it is the pattern. In TypeScript that only makes the type less exact. In ts-static it converts the value.

Found with model 17 (ticket 51) on 2026-12-26, at 6547f4e2c5, and already there before 0520e88a40.

## Done when

- [ ] Both keep the `note`, and their results have the types `string | T` and `T`
- [ ] The other places where the context replaces a `T` by its constraint are checked, such as arguments and operands
- [ ] Model 17 finds no difference without its exclusion for 163, `isLeftOut("163")`, which is then removed

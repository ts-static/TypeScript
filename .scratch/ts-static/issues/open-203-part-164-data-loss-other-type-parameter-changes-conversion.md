# A type parameter in the target changes how a `T` is converted

Status: ready-for-agent
Kind: data-loss
Part of: 203, "Conversions of a `T` next to other types"
Effect: data gets lost without an error
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`, ADR 0006
Read: type theory "Conversion" and "Generic code", ADR 0004

## Problem

```ts
type Item = { kind: "a"; id: bigint } | { kind: "b" };
type A = { kind: "a"; id: bigint };
const one = <T extends Item>(v: T): A | {} => v;
const two = <T extends Item, U>(v: T, u: U): A | U | {} => v;
const written = (v: A, u: string): A | string | {} => v;
const a: A = { kind: "a", id: 1 };
console.log(one<A>(a), two<A, string>(a, "u"), written(a, "u")); // the second is {}, the others keep `kind` and `id`
```

`two` only differs from `one` by the `U` in its result, which has nothing to do with the value.

## Cause

`fillMember` in `checker/conversions.go` replaces a target that mentions a type parameter by the first member that the whole `T` converts to. That is `{}`, because the member `{ kind: "b" }` of the constraint doesn't convert to `A`. Without the `U`, each member of the constraint is converted on its own.

Found with model 17 (ticket 51) on 2026-12-26, at 6547f4e2c5.

## Done when

- [ ] All three give the whole value
- [ ] Tests cover other type parameters before and after the members, inside of a member, and functions in the constraint
- [ ] Model 17 finds no difference without its exclusion for 164, `isLeftOut("164")`, which is then removed

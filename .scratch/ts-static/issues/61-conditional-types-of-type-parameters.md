# Values of conditional types that depend on a type parameter

Status: resolved
Priority: high, before new features
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Generic code", spec "Milestones", number 4

## Problem

```ts
const f = <T>(): T extends string ? 1 : 1 => 1;
const r: { v: never } = { v: f<never>() };
console.log(r); // { v: 1n }

type IsText<T> = [T] extends [string] ? 1 : 2;
const g = <T, U extends T>(x: IsText<T>): IsText<U> => x;
const s: 1 = g<string | bigint, string>(2);
console.log(s); // 2n

const h = <T, U extends T>(x: IsText<U>): IsText<T> => x;
const t: 2 = h<string | bigint, string>(1);
console.log(t); // 1n
```

There are two causes, both in `structuredTypeRelatedToWorker` in `checker/relater.go`:

1. A value converts to a conditional type if it converts to both results. But if the type is distributive, it is `never` for `T = never`.
2. `A extends X ? … : …` converts to `B extends X ? … : …` if `A` converts to `B`, or `B` to `A`. The two can still choose different results.

Found by the review of TypeScript's rules (ticket 53) on 2026-12-25 at 45269b19cb. See also `docs/ts-static/unsound-rules.md`.

## Decided

By the user on 2026-12-25:

- For 2: `A` and `B` have to be the same type
- For 1: a value converts to a distributive conditional type only if the constraint rules out `never`, which no constraint can do today. So this gives up all such conversions. `[T] extends [string] ? 1 : 1` still works.
- Rejected for 1: `never` can't be a type argument for a type parameter that a conditional type in the signature distributes over
- Milestone 4 needs a design for such functions anyway. Until then, being strict costs little.

## Done when

- [x] The three programs are errors
- [x] A conditional type converts to the same one, and its results convert to other types as before
- [x] The rule of milestone 4 for functions that return conditional types mentions `never`

## Comments

Done on 2026-12-25, see `convertsToConditional` and `haveSameCondition` in `checker/staticproofs.go`. One conditional type can be distributed over the members of `T` while another one with the same condition isn't, so they don't convert to each other either.

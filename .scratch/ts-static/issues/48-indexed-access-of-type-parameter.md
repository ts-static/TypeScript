# Values of type `T["a"]` in generic code

Status: ready-for-agent
Priority: high, after ticket 11 and before tickets 51 and 52
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Generic code" and "Why types stay true"

## Problem

```ts
const g = <T extends { a: string }>(t: T): T["a"] => "y";
const r: "x" = g<{ a: "x" }>({ a: "x" }); // no error, and r is "y"

const h = <T extends { a: string }, K extends "a">(t: T, k: K): T[K] => "y"; // the same
```

TypeScript accepts a value for `T["a"]` if it fits the constraint's `a`. With `static`, `T["a"]` can be any smaller type, so the value has a false type. Found by the review on 2026-12-24, still there at 15673808b3.

## Decided

By the user on 2026-12-25, for tickets 48 and 57 together, which replaces the decision to postpone them:

- A value is accepted for a type that depends on `T`, such as `T["a"]` or `keyof T`, only if it fits for every possible `T`
- Reading `t.a` always has the exact type `T["a"]`, not `string`, and can be used like a `string`. So `const x = t.a; return x` works without an annotation. The same holds for `t[k]`, for patterns such as `{ a }: T`, for `t.p.q` and for elements such as `T[0]`.
- An optional property keeps the type of the constraint: `t.nick` is a `string | undefined`, because `T` may not have `nick` at all
- For a fixed type with a generic key, such as `Sizes[K]` where every property is a `double`, `0.0` is still accepted, because it fits for every key. Check a `K` that is `never`, as in `<K extends keyof Sizes>(): Sizes[K] => 0.0`.
- A function that computes a new value uses its own type: `{ ...v, price: v.price * 2.0 }` has the type `Omit<T, "price"> & { price: double }`, which is inferred
- Rejected: `t.a` is a `T["a"]` only where the expected type depends on a type parameter
- In an earlier experiment, 14 tests changed, 3 of them in their errors. If a sensible program breaks, ask the user.

The rule is probably in `structuredTypeRelatedToWorker` in `checker/relater.go`, in the case for a target with `TypeFlagsIndexedAccess`.

## Done when

- [ ] Both programs are errors, and so is the same with `T extends string[]` and `T[0]`
- [ ] Returning `t.a`, `t[k]` or a value of another variable of type `T["a"]` still works, with printed output
- [ ] `const x = t.a; return x`, patterns, `t.p.q`, `t.nick` and `Sizes[K]` are covered
- [ ] Changing one property and keeping the others of `T` works, with printed output
- [ ] Conversions, arguments and results of `match` with such a target are covered

## Comments

Postponed by the user on 2026-12-25, and decided later on the same day.

An experiment on 2026-12-25, which was reverted, showed that `t.a` has the type `string`, so `=> t.a` only compiles because of the unsound rule. Therefore the type of `t.a` has to change too.

# Values of type `T["a"]` in generic code

Status: resolved
Priority: high, before tickets 51 and 52
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Generic code", there also "A constraint is an upper bound"

## Problem

```ts
const g = <T extends { a: string }>(t: T): T["a"] => "y";
const r: "x" = g<{ a: "x" }>({ a: "x" }); // no error, and r is "y"

const h = <T extends { a: string }, K extends "a">(t: T, k: K): T[K] => "y"; // the same
```

TypeScript accepts a value for `T["a"]` if it fits the constraint's `a`. With `static`, `T["a"]` can be any smaller type, so the value has a false type. Found by the review on 2026-12-24, still there at 15673808b3.

## Decided

By the user on 2026-12-25. It replaces the decision from earlier on the same day that `t.a` always has the exact type `T["a"]`:

- A value is accepted for a type that depends on `T`, such as `T["a"]` or `keyof T`, only if it fits for every possible `T` (together with ticket 57)
- **`t.a` has the type that the constraint declares**, `string` in the example, as it does today. Properties that the declared type doesn't have are dropped. The same holds for patterns such as `{ a }: T`, for `t.p.q`, `t["a"]`, and for elements such as `t[0]`.
- So `=> t.a` is an error for the result type `T["a"]`. A function that returns the exact type names it: `<S extends Size>(product: { size: S }): S => product.size`, which works today.
- `t[k]` with a `K extends keyof T` keeps the exact type `T[K]`
- An optional property stays as it is: `t.nick` is a `string | undefined`
- Replaced by ticket 96: for a fixed type with a generic key, such as `Sizes[K]` where every property is a `double`, `0.0` is still accepted, because it fits for every key. Check a `K` that is `never`, as in `<K extends keyof Sizes>(): Sizes[K] => 0.0`.
- A function that computes a new value uses its own type: `{ ...v, price: v.price * 2.0 }` has the type `Omit<T, "price"> & { price: double }`, which is inferred
- Rejected: `t.a` always has the type `T["a"]`. Then `{ unit: "cm", ...product.size }`, `a.size === b.size`, and `fold(rest, first.price, (sum, item) => sum + item.price)` are errors, and a spread or `===` can change its result.
- Rejected: `t.a` is a `T["a"]` only where the expected type depends on a type parameter

The theory is in "Generic code" of the type theory, "A constraint is an upper bound".

The rule is probably in `structuredTypeRelatedToWorker` in `checker/relater.go`, in the case for a target with `TypeFlagsIndexedAccess`. An experiment on 2026-12-25 didn't use the constraint there if the type of the object is generic, which made the programs above errors.

The error should suggest to name the type, if the value was read from a `T`.

## Done when

- [x] Both programs are errors, and so is the same with `T extends string[]` and `T[0]`
- [x] `return t.a` for the result type `T["a"]` is an error that suggests to name the type. Existing tests that do this are changed, such as `length`, `field`, `tuple` and `index` in `staticGenericKeys`, and `staticJoinedLabels`.
- [x] Returning `t[k]` as `T[K]`, a value of another variable of type `T["a"]`, and a property with a named type still work, with printed output
- [x] Reads by name, patterns, `t.p.q`, `t["a"]`, `t[0]`, `t.nick` and `Sizes[K]` are covered, with printed output that shows that undeclared properties are dropped
- [x] A spread of `t.a` before and after other properties, `===` and the `fold` above still work
- [x] Changing one property and keeping the others of `T` works, with printed output
- [x] Conversions, arguments and results of `match` with such a target are covered

## Comments

Postponed by the user on 2026-12-25, and decided later on the same day.

An experiment on 2026-12-25, which was reverted, showed that `t.a` has the type `string`, so `=> t.a` only compiles because of the unsound rule. The decision above makes such functions errors instead.

Done on 2026-12-25, see `dependsOnTypeArgument` in `checker/staticgenerickeys.go`. Found and decided by the rule "only if it fits for every `T`" on the way:

- `U["a"]` for `U extends T` no longer converts to `T["a"]` if `a` is optional in the constraint of `U`, because `U` may not declare it. This gave a false type too.
- A whole `t` still converts to `{ a: T["a"] }`, `[T[0], T[1]]` or `T[bigint][]`, because its parts have these types. It only worked because of the unsound rule. See `getConstraintWithOwnTypes`.
- `[...t]` has the type `T[bigint][]` instead of `T[double][]`, which no program can write. So `T[bigint][] => [...t]` in `staticJoinedLabels` isn't an error.
- A `T["a"][]` converts to `(T["a"] | bigint)[]`, which was an error for texts and numbers
- `Sizes[K]` with a `K` that is `never` still gives a false type: ticket 96. An `0` for `Sizes[K]` stays a `bigint`: ticket 97.

Covered by `staticExactParts` and `staticExactPartsErrors`.

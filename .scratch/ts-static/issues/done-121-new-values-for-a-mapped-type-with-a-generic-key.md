# New values for a mapped type with a generic key

Status: done
Priority: high
Blocked by: 106, which may change the same files

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Generic code", there also "Generic keys", tickets 59 and 96

## Problem

```ts
const zero = <K extends "a" | "b">(keys: K[]): { [P in K]: double }[K] => 0.0;
const nothing: never = zero([]); // no error, and nothing is 0
```

A value converts to `{ [P in K]: E }[K]` if it converts to `E`, because the compiler replaces the access by `E` (`getSimplifiedIndexedAccessTypeWorker` in `checker.go`). But for `K = never`, the type is `never`. Ticket 96 decided for `Sizes[K]` that no new value is accepted, for the same reason. It didn't mention mapped types.

Found with ticket 96 on 2026-12-26, and already there before it.

## Decided

By the user on 2026-12-26:

- **Only a value that already has the type converts to it**, as for `Sizes[K]` (ticket 96). A new value must fit whatever the type parameters stand for, including `never`.
- The error suggests the type to write, as 18293 does for `Sizes[K]`.
- Known disadvantage: a function that the type theory shows under "Generic code", and that ticket 59 accepted, becomes an error. It names the type of the value instead, `{ v: T[K] }`, which compiles today:

```ts
const box = <T, K extends keyof T>(t: T, k: K): { [P in keyof T]: { v: T[P] } }[K] => ({ v: t[k] });
```

- `T[K]` no longer converts to `Required<T>[K]`, also if the property is certainly there
- Reading `form[key]` as `Form<T>[K]` still compiles, and so do mapped types with known keys
- Rejected: accepting a new value if `E` depends on the key, as in `box`. With a list of keys, `{ [P in keyof T]: T[P][] }[K] => keys.map(k => t[k])` gives a `[]` of type `never`.

For a list of keys, the check of a version sometimes reports 18196 inside of the function today, such as "`never[]` cannot be converted to `never`". That is no replacement for the rule: `widest([])` and some inferred calls get no error.

## Notes

An experiment on 2026-12-26, which was reverted, let `promisesMissingKey` always be true in ts-static. That gave the strict rule. Of the static tests, `staticGenericKeys` (`box` and `Required<T>[K]`) and the error for `Optional<T>["a"]` in `staticExactPartsErrors` changed.

A small related gap: some values that fit are errors today, such as `0.0` for `{ [P in K]?: double }[K]`, and `0` for `{ [P in K]: bigint | double }[K]` ("because they are different kinds of values", 18196). The compiler looks at the access instead of `E` there.

## Done when

- [x] `zero`, `box` and the function with a list of keys are errors, also with an alias such as `Form<T>[K]`, and with `Required<T>[K]`
- [x] The type theory shows `box` with the result `{ v: T[K] }`, and says why
- [x] The programs of the related gap compile, or are errors by the rule

## Comments

Done on 2026-12-26, see `acceptsNewEntry` and `getNormalizedSource` in `checker/staticgenerickeys.go`. Covered by `staticMappedNeverKeys` and `staticMappedNeverKeysErrors`. Follows from the rule:

- `undefined` doesn't convert to `{ [P in K]?: E }[K]` either, and a value with a `-?` or `as` is treated the same
- `form[key] ?? other` has the type `Form<T>[K]` if `other` has it. With a new default, the function needs the type `Field<T[K]>`.
- `{ [P in K]: Sizes[P] }[K]` is another way to write `Sizes[K]`, and `Same<T>[K]` one for `T[K]`. So `sizes[key]` and `value[key]` convert to them.
- `T[K]` still converts to `Optional<T>[K]` and to `{ [P in keyof T]: T[P] | null }[K]`, because `T` converts to these mapped types. `undefined` and `null` don't. In the same way, `Wide<T>[K]` converts to `Form<T>[K]`, and loses what `Form` doesn't declare.
- `{ [P in K | "c"]: double }[K | "c"]` accepts no new value, although it can't be `never`. It is the same for `Sizes[K | "small"]`.
- The error suggests a type only if the value converts to it. For `Form<Form<T>>[K]` and for a `Record<K, double>[K] | string` that gets a number, there is no suggestion.
- The related gap: with a generic key, its programs are errors with the message 18293. With a known key, as in `{ [P in K | "a"]?: double }["a"]`, they compile.
- `staticMappedKeyNumbers` tested how a number converts to `Record<K, double>[K]`. It uses `Record<K | "a", double>["a"]` now.
- A known key of a mapped type over `keyof T` has the same problem if `T` is `never`: ticket 143

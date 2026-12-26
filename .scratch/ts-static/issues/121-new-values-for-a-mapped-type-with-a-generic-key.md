# New values for a mapped type with a generic key

Status: ready-for-agent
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

- [ ] `zero`, `box` and the function with a list of keys are errors, also with an alias such as `Form<T>[K]`, and with `Required<T>[K]`
- [ ] The type theory shows `box` with the result `{ v: T[K] }`, and says why
- [ ] The programs of the related gap compile, or are errors by the rule

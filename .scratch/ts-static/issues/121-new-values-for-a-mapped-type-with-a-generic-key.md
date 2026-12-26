# New values for a mapped type with a generic key

Status: needs-info
Priority: high
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Generic code", there also "Generic keys", tickets 59 and 96

## Problem

```ts
const zero = <K extends "a" | "b">(keys: K[]): { [P in K]: double }[K] => 0.0;
const nothing: never = zero([]); // no error, and nothing is 0
```

A value converts to `{ [P in K]: E }[K]` if it converts to `E`, because the compiler replaces the access by `E` (`getSimplifiedIndexedAccessTypeWorker` in `checker.go`). But for `K = never`, the type is `never`. Ticket 96 decided for `Sizes[K]` that no new value is accepted, for the same reason. It didn't mention mapped types.

Found with ticket 96 on 2026-12-26, and already there before it.

## To decide

The strict rule also rejects a function that the type theory shows as an example, under "Generic code", and that ticket 59 decided to accept:

```ts
const box = <T, K extends keyof T>(t: T, k: K): { [P in keyof T]: { v: T[P] } }[K] => ({ v: t[k] });
```

It can't go wrong with a `key: K`, because no argument has the type `never`. With the result type `{ v: T[K] }`, it is right for `never` too, and always compiles.

- **Strict**: only a value that already has the type converts to it, as for `Sizes[K]`. `box` and `T[K]` to `Required<T>[K]` for a required key become errors.
- **By the template**: a new value converts if `E` depends on the key, as in `box`, and not for a fixed `E`, as in `zero`. `box([])` could still give a false type if it takes a list of keys.
- **As today**

An experiment on 2026-12-26, which was reverted, let `promisesMissingKey` always be true in ts-static. That gave the strict rule. Of the static tests, `staticGenericKeys` (`box` and `Required<T>[K]`) and the error for `Optional<T>["a"]` in `staticExactPartsErrors` changed.

A small related gap: some values that fit are errors today, such as `0.0` for `{ [P in K]?: double }[K]`, and `0` for `{ [P in K]: bigint | double }[K]` ("because they are different kinds of values", 18196). The compiler looks at the access instead of `E` there.

## Done when

- [ ] The rule is decided
- [ ] `zero` gives no false type
- [ ] The programs of the related gap compile, or are errors by the rule

# `{ note: undefined }` satisfies `T extends { note?: undefined }`

Status: ready-for-agent
Kind: false-type
Part of: 205, "`undefined` is confused with a missing value"
Effect: a false type and an unreachable handler that isn't one
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`, ADR 0006
Read: type theory "Generic code", `checker/staticoptional.go`, `checker/staticconstraints.go`

## Problem

```ts
type Done = { error: undefined; code: bigint };
const any = <T>(v: T): string => match(v, (o: Done) => "finished", rest => "rest");
const through = <T extends { error?: undefined }>(v: T): string => any(v);
const many = <T extends { error?: undefined }[]>(v: T): string => match(v, (o: { error: undefined }[]) => "finished", rest => "rest");
const done: Done = { error: undefined, code: 1 };
console.log(any(done), through(done), many<Done[]>([done]));
const size = <T extends { size: { note?: undefined } }>(v: T) => v.size;
console.log(size<{ size: { note: undefined } }>({ size: { note: undefined } }));
```

`many` gives "rest", although the list fits the handler, and `size` returns `{ note: undefined }` for the type `{ note?: undefined }`, which a conversion would turn into `{}`. A handler in a function with the constraint is even an error:

```ts
type Result = { error: undefined; code: bigint };
const state = <T extends { error?: undefined }>(v: T): string => match(v, (o: { error: undefined; code: bigint }) => "finished", rest => "rest");
```

Here, the handler for `Result` is error 18230, "never fits".

A type argument has to satisfy the constraint without a conversion. `{ note: string | undefined }` is rejected for `{ note?: string }` for this reason, but `{ note: undefined }` is accepted for `{ note?: undefined }`, and also for `{ note?: undefined | null }`.

The constraint doesn't have to allow `undefined`. This gives `{ name: undefined }` for the type `{ name?: string }`, also if the type argument is inferred (model 18, ticket 52, at f5479906e8):

```ts
const nameOf = <T extends { owner: { name?: string } }>(v: T) => v.owner;
console.log(nameOf({ owner: { name: undefined } }));
```

## Cause

`fillRecord` in `conversions.go` skips a property if nothing remains of its type without `undefined`, and only records that the plan drops something. `omitsAnyUndefined` doesn't see that, so `satisfiesWithoutConversion` accepts the type argument.

Found with model 17 (ticket 51) on 2026-12-26, with the compiler at a617b3311f.

## Done when

- [ ] `nameOf` can't be called with this value, or gives `{}`
- [ ] Model 18 finds no false type without its exclusion for 155, `isLeftOut("155")`, which is then removed
- [ ] `any`, `through` and `many` can't be called with `Done`, or give the same as the written function where they can
- [ ] The type arguments are error 2344, like `{ note: string | undefined }`
- [ ] Tests cover nested properties, lists and several members in the constraint
- [ ] Model 17 finds no difference without its exclusion for 155, `isLeftOut("155")`, which is then removed

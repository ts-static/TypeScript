# `rest` loses properties if another member has only optional ones left

Status: ready-for-agent
Kind: data-loss
Part of: 161, "`match` converts to a type that has nothing in common"
Effect: data gets lost without an error
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`, ADR 0006
Read: type theory "Matching", ADR 0004, `getMatchInVersion` in `checker/match.go`

## Problem

**Since ticket 152** (2026-12-26): both programs print `text`. But model 17 still finds a difference without the exclusion (seed 12, case 696): a list handler with a union of records in it, before a handler for `T`.

```ts
type Text = () => string;
type Options = { color?: "red" };
const describe = <T extends Options>(v: T | { label: Text }): string =>
    match(v, (o: { label: string }) => o.label, rest => match(rest, (o: { label: Text }) => o.label(), rest => "options"));
const text: Text = () => "text";
console.log(describe<Options>({ label: text }));
```

This prints `options` instead of `text`. The value is a `{ label: Text }` and no handler took it, so `rest` has to be the same value ("A value that is not matched is unchanged"). But the emitted code turns it into `{}` before it calls the handler, because every record converts to `{ color?: "red" }`:

```js
Object.hasOwn(v, "label") ? {} : v
```

It also happens without a type parameter, if a handler took all values of a member that have an optional property. This prints `other`, but has to print `text`:

```ts
type Text = () => string;
type Options = { size?: boolean };
const text: Text = () => "text";
const written = (v: Options | { size: { label: Text } }): string =>
    match(v, (o: { size: boolean }) => "size", rest => match(rest, (o: { size: { label: Text } }) => o.size.label(), rest => "other"));
console.log(written({ size: { label: text } }));
```

In the first program, if the first handler is for a `string`, or if `v` is returned, the value stays whole.

Found with model 17 (ticket 51) on 2026-12-26, and already there in the compilers from before 0520e88a40 and 15673808b3.

## Done when

- [ ] Both programs print `text`
- [ ] `rest` never has a conversion that drops a property, which a test covers for unions of a `T` with records, lists and functions
- [ ] Model 17 finds no difference without its exclusion for 160, `isLeftOut("160")`, which is then removed

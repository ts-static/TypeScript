# Unions with a `kind` in types whose parts grow

Status: needs-triage
Kind: false-error
Part of: 142, which covers all types that grow
Priority: very low, not part of a current milestone
Blocked by: none

Spec: ADR 0006 "Consequences", ADR 0007
Read: ticket 40, `findChangedLabels` and `surveyTypes` in `labels.go`

## Problem

```ts
type Perfect<T> = { kind: "leaf"; leaf: T } | { kind: "node"; node: Perfect<[T, T]> };
const leaves = <T>(t: Perfect<T>): bigint => match(t, (leaf: { kind: "leaf" }) => 1, node => 2 * leaves(node.node));
const kind = <T>(t: Perfect<T>): string => t.kind;
const values = { kind };

leaves<string>({ kind: "leaf", leaf: "" });                   // compiles
leaves<() => string>({ kind: "leaf", leaf: () => "" });       // error 18242, versions for ever larger types
values.kind<() => string>({ kind: "leaf", leaf: () => "" });  // error 18266, ever larger types
```

Both errors are too strict. `kind` tells the members apart for every `T`, so no function needs a label, and one version is right.

It needs all of these: a type whose parts grow, a union of several records in it, a function in the type or the type argument, and a function that is recursive or used as a value. `kind<() => string>(…)` by its name compiles, with a version of its own.

## Cause

The parts never end, so `surveyTypes` only looks at the declarations. It sets `hasChoice` for every union with several members that aren't primitive, without asking whether they can be ambiguous.

## Proposed

Nothing here is decided.

- Don't set `hasChoice` for a union if a required property has a different literal type in each of these members. Type arguments can't change such a property.
- A union with a type parameter as a member, such as `T | (() => string)`, still counts, because the type argument can be anything.
- Check first that `getUnionLabels` finds no ambiguous group in such a union either, also when its types are too large to search completely. Otherwise the call would be accepted although a label changes.

Simpler alternative: leave it as it is. Both errors have a position, and such programs are rare.

## Done when

- [ ] The program above compiles, and `leaves` has one version
- [ ] A union of growing types without such a property is still an error, as in `staticCallsEndlessErrors.ts`
- [ ] The cases that are errors in `staticCallsEndlessErrors.ts` only because of `Perfect` use another type, so that errors 18242 and 18266 stay covered

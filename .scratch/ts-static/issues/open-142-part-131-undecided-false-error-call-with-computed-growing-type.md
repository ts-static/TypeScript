# Calls with growing types whose type argument is computed

Status: needs-triage
Kind: false-error
Part of: 142, which covers all types that grow
Priority: very low, not part of a current milestone
Blocked by: none

Spec: ADR 0006 "Consequences"
Read: ticket 40, `findChangedLabels` and `surveyTypes` in `labels.go`

## Problem

```ts
type Growing<T> = { value: T; next?: Growing<T[]> };
const same = <T extends { x: double }>(v: Growing<T["x"]>, w: Growing<T["x"]>): boolean => v === w;
const one: Growing<double> = { value: 1.0 };
same<{ x: double }>(one, one); // error 18266, ever larger types
```

The error is too strict. The declaration of `same` is accepted, but every call is an error, also with an `Omit<T, "x">` instead of `T["x"]`. Without the function around it, `Growing<double>` has no function and no label.

## Cause

`findChangedLabels` asks `surveyTypes`, whose answer is unknown as soon as a type is computed from others. That is right within a declaration, where each level could be computed in another way. Here, the computed type is only a type argument, so it is like a type parameter: filling in the type arguments of the call gives a type that can be searched.

## Proposed

Nothing here is decided. Ticket 94 made `surveyTypes` tell the two apart: `isUnfinished` is only set for a computed type within a declaration, and `open` lists the others. `findChangedLabels` could fill in the types in `open` and search them, instead of only the type parameters of the function.

## Done when

- [ ] The program above compiles and prints `true`
- [ ] A type argument that gives a function, next to a union in the growing type, is still an error

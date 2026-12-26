# `===` with a type argument that contains literals

Status: needs-triage
Priority: normal
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Equality", "Which numbers widen", tickets 08 and 108

## Problem

```ts
const isPlace = <T extends Data>(item: T, place: { x: double }): boolean => item === place;
const one: { x: 1 } = { x: 1 };
console.log(one === { x: 1.0 }); // true
console.log(isPlace<{ x: 1 }>(one, { x: 1.0 })); // false
```

The same comparison gives another result in a generic function. The type theory says so: a value of type `T` never comes from a literal, even if `T` stands for one, so all type arguments can share the code. Before ticket 108, comparing a `T` with a record was an error unless both were in a union.

A function that gets versions for another reason doesn't follow this rule for the parts of a `T`: it fills in `{ x: 1 }`, so the `1` widens. `addEqualityStep` in `checker/equality.go` only replaces a type argument that is a literal itself.

```ts
type Growing<T> = { value: T; next?: Growing<T[]> };
const isFirst = <T extends Data>(item: T, first: Growing<double>): boolean => item === first;
console.log(isFirst<{ value: 1 }>({ value: 1 }, { value: 1.0 })); // true
```

Checked on 2026-12-26 with ticket 108.

## To decide

- Whether the parts of a type argument count as literals. If they do, comparing a `T` with a record that has a `double` or `decimal` needs versions, and such a function can't be stored while it is generic. If not, the second program has to give `false`.

## Done when

- [ ] Both programs follow the same rule, and model 13 has type arguments with literals

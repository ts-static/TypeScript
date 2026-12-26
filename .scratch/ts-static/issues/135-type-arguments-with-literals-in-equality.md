# `===` with a type argument that contains literals

Status: ready-for-agent
Priority: normal
Milestone: 1b
Blocked by: 109, which may change the same files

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

## Decided

By the user on 2026-12-26:

- **Literals in a type argument count as literals**, whether the type argument is a literal itself or contains one. So a generic function compares like the same function written for the type argument (ADR 0006): `isPlace<{ x: 1 }>(one, { x: 1.0 })` is `true`, and so is `item === n` for `T = 1` and an `n: double` with the value `1.0`.
- A comparison whose result depends on that needs versions, as `T | 1` does today. This can be a `T` next to a `double` or `decimal`, also inside of records, lists and so on, and a `T` next to a `U`. All others still share one function: two values of type `T`, a `T` next to a text, or a constraint that rules out numbers.
- Known disadvantage: a function with such a comparison can't be stored while it is generic, and has more emitted code
- Rejected: a value of type `T` never counts as a literal, which is the rule until now

```ts
type Cell = { row: 0 | 1 };
const cells: Cell[] = [{ row: 0 }, { row: 1 }];
const place: { row: double } = { row: 1.0 };
const count = <T extends Data>(items: T[], item: { row: double }): bigint => items.filter(i => i === item).length;
count(cells, place); // 1, today 0
```

The rule until now is in the type theory under "Which numbers widen": "A value of type `T` never comes from a literal". ADR 0006 has to be checked for it too.

## Done when

- [ ] The programs above give the result of the same function written for the type argument, with explicit and inferred type arguments
- [ ] Type arguments that behave the same share a version, and a function whose comparisons can't depend on the type argument gets none
- [ ] Storing such a function while it is generic is an error that names the comparison
- [ ] Model 13 has type arguments with literals, and the random functions of ticket 51 no longer leave them out
- [ ] The type theory, ADR 0006 and the spec describe the rule

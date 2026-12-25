# Properties that a later part of an object literal overwrites

Status: needs-triage
Priority: high, before new features
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Types and values", ticket 33

## Problem

```ts
const f = (k: string): bigint => ({ a: 1, [k]: "x" }).a;
f("a"); // "x"

const g = (k: "a" | "b"): bigint => ({ a: 1, [k]: "x" }).a;
g("a"); // "x"

const h = (d: { [key: string]: string }): { a: bigint } => ({ a: 1, ...d });
h({ a: "x" }); // { a: "x" }
```

All three compile without an error. A computed key or a dictionary can overwrite a property that was written before it, but the type of the literal ignores that. Found by the review on 2026-12-24, still there at 15673808b3. `{ ...d, a: 1 }` is right, because the last part wins.

A key with a template literal type does the same, found by ticket 53:

```ts
const i = (k: string): bigint => ({ ab: 1, [`a${k}` as const]: "x" }).ab;
i("b"); // "x"
```

Ticket 64 is about the opposite order, in which the dictionary comes first. Decide both together.

## Proposed

Nothing here is decided. The user decides when work on this ticket starts (2026-12-25), so ask then, before building.

- Report an error if a computed key or a spread dictionary can overwrite an earlier property with a type that doesn't convert to that property's type. `{ a: 1, ...d }` stays allowed for a dictionary of `bigint`. The message suggests writing the property last.
- Simpler alternative: report every property before such a part. It gives up defaults, as in `{ a: 1, ...d }` with a dictionary of `bigint`.
- Other alternative: give `a` the type `bigint | string`. No program is rejected, but the error appears where `a` is used, far from its cause.

## Done when

- [ ] The four programs can't produce a false type
- [ ] Tests cover a key of type `string`, of a union of literals and of a type parameter, and dictionaries inside a union
- [ ] A part before the property still works, with printed output

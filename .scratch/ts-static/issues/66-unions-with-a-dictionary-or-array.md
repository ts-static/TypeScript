# Reads from a union with a dictionary or an array

Status: ready-for-agent
Priority: high, before new features
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Using a union value", spec "Range proofs"

## Problem

```ts
const f = (u: { v: string } | { [key: string]: string }): string => u.v;
console.log(f({})); // undefined

const g = (u: [string] | string[]): string => u[0];
console.log(g([])); // undefined

type U = { k: "a"; v: string } | { [key: string]: string };
const d: { [key: string]: string } = { k: "a" };
const h = (u: U): string => u.k === "a" ? u.v : "no";
console.log(h(d)); // undefined
```

A read from a dictionary or an array includes `undefined`, and so does one from a union of two dictionaries. If another member of the union declares the property, `undefined` is forgotten.

Found by the review of TypeScript's rules (ticket 53) on 2026-12-25 at 45269b19cb. See also `docs/ts-static/unsound-rules.md`.

## Decided

By the user on 2026-12-25:

- The type of the read includes `undefined` if any member has the property only by its index signature
- See `createUnionOrIntersectionProperty` in `checker/checker.go`

## Done when

- [ ] The programs are errors
- [ ] Accesses by name and by index, patterns, optional chains and type parameters with such a constraint are covered
- [ ] The read of a tuple whose element is certain in all members still has no `undefined`

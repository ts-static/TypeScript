# The spread of an optional `T` keeps undeclared properties

Status: ready-for-agent
Kind: false-type
Part of: 202, "A `T` is treated as its constraint"
Effect: a false type
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Generic code", tickets 33 and 153

## Problem

```ts
type User = { name: string };
type Secret = { name: string; password: string };
const authorOf = <T extends User>(post: { author?: T }) => ({ ...post.author });
const author = authorOf<Secret>({ author: { name: "Ann", password: "1234" } });
const settings: { password: double } = { password: 1.5, ...author };
console.log(author, settings.password * 2.0); // { name: 'Ann', password: '1234' } 2468
```

The result has the type `{ name?: string }`, which follows from the constraint, but the emitted code spreads the whole value. It is the same for a parameter of the type `T | undefined`, and with other properties in the literal. The spread of a `T` that can't be missing has the type `T` or `Omit<T, …>`, which is right.

Found with model 18 (ticket 52) on 2026-12-26, at f5479906e8.

## Done when

- [ ] The value has only the properties that its type declares, or the type keeps the `T`
- [ ] `{ password: 1.5, ...post.author }` is error 18239 also for an optional `T`, if the type keeps it
- [ ] Tests cover `T | undefined`, `T | null`, `?.` and unions of a `T` with a record
- [ ] Model 18 finds no false type without its exclusion for 184, `isLeftOut("184")`, which is then removed

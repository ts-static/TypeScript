# A pattern with a default gives an optional `T` the type of its constraint

Status: ready-for-agent
Kind: false-type
Part of: 202, "A `T` is treated as its constraint"
Effect: a false type
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Generic code", tickets 153 and 184

## Problem

```ts
type User = { name: string };
type Secret = { name: string; password: string };
const authorOf = <T extends User | undefined>(post: { author: T }) => {
    const { author = { name: "none" } } = post;
    return author; // has the type User
};
const author = authorOf<Secret>({ author: { name: "Ann", password: "1234" } });
const settings = { password: 1.5, ...author };
console.log(author, settings.password * 2.0); // { name: 'Ann', password: '1234' } 2468
```

The variable has the type of the constraint, but the emitted code keeps the whole value. It is the same in a list and in a parameter. `post.author ?? { name: "none" }` is right, because its type keeps the `T`, and so is the pattern for a `T extends User` in a property of the type `T | undefined`.

Found with model 18 (ticket 52) on 2026-12-26, at f5479906e8.

## Done when

- [ ] `author` keeps the type `T` without `undefined`, as with `??`, or has only the declared properties
- [ ] Tests cover properties, elements, parameters, nested patterns, and a `T` next to another type parameter
- [ ] Model 18 finds no false type without its exclusion for 193, `isLeftOut("193")`, which is then removed

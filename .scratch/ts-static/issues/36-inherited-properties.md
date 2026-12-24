# Properties that JavaScript objects inherit

Status: ready-for-agent
Milestone: 1
Blocked by: none

Spec: `.scratch/ts-static/spec.md`

## Problem

Found during ticket 26. Emitted objects inherit from `Object.prototype`, so a property that is missing can still be read:

```ts
const d: { [key: string]: string } = {};
d["constructor"]; // a function, but the type is `string | undefined`

const r: { toString?: () => string } = {};
r.toString; // a function, but should be undefined
```

This gives a false type, also for objects that come from `JSON.parse`: matched as a dictionary, `d["constructor"]` is a function (tried on 2026-12-24). So this ticket comes before 12. Destructuring has the same problem.

## What to build

- Reading a missing property gives `undefined`, whatever its name is. This covers accesses, destructuring, and the tests that conversions and `match` emit.
- Normal accesses to declared, required properties stay as they are
- Names to consider are those of `Object.prototype`, including `__proto__`, which can also be set by an object literal

Open: whether reads check with `Object.hasOwn` where a property can be missing, or objects are created without a prototype. The first only affects dictionaries and optional properties with such a name. The second changes every object literal and how values are printed.

## Done when

- [ ] Both examples print `undefined`, also when destructured and for a value from `JSON.parse`
- [ ] `match` and conversions don't mistake an inherited property for one of the value

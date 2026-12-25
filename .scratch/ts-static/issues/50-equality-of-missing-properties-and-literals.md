# `===` with a missing property next to a literal that widens

Status: ready-for-agent
Priority: high, before new features
Milestone: 1b
Blocked by: 47

Spec: `.scratch/ts-static/spec.md`
Read: ticket 08, type theory "Equality"

## Problem

```ts
const f = (a: string | [{ k: undefined }, 2], b: string | [{}, 2.0]): boolean => a === b;
f([{ k: undefined }, 2], [{}, 2.0]); // false, should be true

const g = (a: [{ k: undefined }, 2], b: [{}, 2.0]): boolean => a === b; // error 2367, "no overlap"
```

A missing property equals `undefined`, and `2` widens to `2.0`. Each of the two alone gives `true`. In a union with another member there is no error, and the result is wrong.

Found by model 13 on 2026-12-25, seed 641830, and still there at 15673808b3. The seed is in `models/seeds.json`.

## Where to look

The cause isn't known. Error 2367 also appears for `{ x: { k: 2.0; x: undefined | boolean } }` compared with `{ x: { k: 2.0 } }`, without a literal that widens. So the search for members with common values may take `{ k: undefined }` and `{}` for types without a common value, and leave out the comparison for that member. Start with `getComparison` and `checkStaticEquality` in `checker/equality.go`.

## Done when

- [ ] Both programs compile and give `true`
- [ ] A test covers them for records, tuples, arrays and dictionaries
- [ ] The seed passes, and its entry in `models/seeds.json` is removed

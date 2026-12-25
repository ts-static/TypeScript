# Elements after the spread of an optional one

Status: ready-for-agent
Priority: high, before new features
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Conversion"

## Problem

```ts
const f = (a: [string?], b: [bigint?]): [string?, bigint?] => [...a, ...b];
const [x] = f([], [1]);
const s: string | undefined = x;
console.log(s); // 1n
```

If `a` is empty, the element of `b` moves to its place. TypeScript handles this if a required element follows: `[...a, 1]` is an array of `string | bigint | undefined`. For optional elements it forgets it.

Found by the review of TypeScript's rules (ticket 53) on 2026-12-25 at 45269b19cb. See also `docs/ts-static/unsound-rules.md`.

## Decided

By the user on 2026-12-25:

- An element that can move adds its type to all places that it can move to: the literal has type `[(string | bigint)?, bigint?]`
- Rejected: such a spread gives an array, as for required elements
- See `createNormalizedTupleType` in `checker/checker.go`

## Done when

- [ ] The program is an error where it converts to `[string?, bigint?]`
- [ ] Tuples in type positions, `[...A, ...B]`, and with rest elements are covered

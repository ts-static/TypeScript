# Holes in array literals

Status: needs-triage
Priority: high, before new features
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Types and values"

## Problem

```ts
const xs = [1, , 2].map(x => "x");
const ys: string[] = xs;
console.log(ys); // [ 'x', <1 empty item>, 'x' ]
for (const y of ys) console.log(y === "x"); // true, false, true

const zs: (string | undefined)[] = [, "b"];
console.log(zs.filter(z => true).length); // 1
```

`[1, , 2]` has a hole, which its type describes as `undefined`. But `map` and `filter` skip holes, so `map` gives an array of `string` with a hole in it.

Found by the review of TypeScript's rules (ticket 53) on 2026-12-25 at 45269b19cb. See also `docs/ts-static/unsound-rules.md`.

## Proposed

Nothing here is decided.

- An array literal with a hole is an error that suggests `undefined`
- Alternative: emit `undefined` for the hole. The program works, but the syntax is easily a typing error.
- Holes in patterns, such as `const [, b] = xs`, only skip an element and stay

## Done when

- [ ] The programs can't produce a hole, also inside tuples with optional elements
- [ ] Patterns with holes are covered, with printed output

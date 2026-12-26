# Holes in array literals

Status: resolved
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

## Decided

By the user on 2026-12-25:

- A hole in an array literal is filled with `undefined`, in the emitted code and in its type. `[1, , 2]` means the same as `[1, undefined, 2]`, and has type `(bigint | undefined)[]`.
- So `[, 1]` converts to `[string | undefined, bigint]`, which is an error today (`j3` in `staticUnsoundRulesErrors.ts`). To `[string?, bigint?]` it converts only if `[undefined, 1]` does.
- Rejected: an error that suggests `undefined`
- Holes in patterns, such as `const [, b] = xs`, only skip an element and stay

## Done when

- [x] The programs can't produce a hole, also inside tuples with optional elements
- [x] Patterns with holes are covered, with printed output

## Comments

Built on 2026-12-25. The tests are `staticArrayHoles.ts` and `staticArrayHolesErrors.ts`.

- **General cause:** a value that JavaScript doesn't treat like the `undefined` that its type describes. Array literals were the only source of holes: `new Array(3)`, `delete` and assignments to `length` don't exist, and spreads, emitted conversions of tuples with optional elements and the library create none.
- The emitted code has `void 0` in place of the hole, as in other emitted code, because a program can have a variable called `undefined`
- `[, 1]` to `[string?, bigint?]` is an error, like `[undefined, 1]`, because an optional element of a tuple doesn't accept `undefined`

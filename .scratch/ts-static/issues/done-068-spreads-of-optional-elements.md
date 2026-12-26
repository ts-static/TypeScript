# Elements after the spread of an optional one

Status: resolved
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

- [x] The program is an error where it converts to `[string?, bigint?]`
- [x] Tuples in type positions, `[...A, ...B]`, and with rest elements are covered

## Comments

Built on 2026-12-25 in `checker/staticmoves.go`. The tests are `staticSpreadMoves.ts` and `staticSpreadMovesErrors.ts`.

- **General cause:** the place of an element in a tuple type counts the optional elements before it as if they were always there.
- Required and rest elements had the same bug where a tuple is expected: `[...a, 1]` had the type `[string | undefined, bigint]`, and `[...a, ...bigints]` the type `[string?, ...bigint[]]`. The decided rule covers them too: `[string | bigint, bigint?]` and `[(string | bigint)?, ...bigint[]]`. Without an expected tuple, `[...a, 1]` is an array as before.
- If a rest element follows, required elements at the end keep their distance from the end: `[...a, ...bigints, true]` is a `[...(string | bigint)[], true]`
- The elements of one spread don't move relative to each other. A written type such as `[string?, ...bigint[]]` keeps its places, because nothing is spread.
- In generic code, `[...A, ...T]` keeps the spread of `A` in its type, shown as `[...[string?], ...T]`, until `T` is known
- A function that would need another label at its new place is error 18199, as in literals with computed keys. Before, it had a wrong label, also in `[F, ...(F | G)[]]`, where no element is optional.
- Error messages for a literal with a spread name the places in the tuple, and no longer those in the literal
- **Test with random types:** 2,400 tuples from up to 4 spreads, written out and through type parameters that are filled in at once or one after the other. Each of 6 random values per type was accepted. The compiler from before ticket 66 rejected most of them.
- Arguments of calls have the same bug, see ticket 77. Functions in `[...X, ...Y]` lose their labels, see ticket 78, which isn't new.

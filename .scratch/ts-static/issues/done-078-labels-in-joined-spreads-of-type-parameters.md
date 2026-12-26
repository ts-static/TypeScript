# Labels of functions where values of type parameters join

Status: resolved
Priority: high, before new features
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Matching" and "Generic code", tickets 20 and 75

## Problem

```ts
type OnNumber = (x: bigint) => bigint;
type OnText = (x: string) => string;
const join = <X extends (OnNumber | OnText)[], Y extends (OnNumber | OnText)[]>(x: X, y: Y): [...X, ...Y] => [...x, ...y];
const show = (f: OnNumber | OnText): string => match(f, (g: OnNumber) => `${g(1)}`, (g: OnText) => g("a").toUpperCase());
const numbers: OnNumber[] = [x => x + 1];
const texts: OnText[] = [x => x];
for (const f of join(numbers, texts)) console.log(show(f)); // A1 and A, instead of 2 and A
```

`join(numbers, texts)` has the type `(OnNumber | OnText)[]`, but its functions get no labels, so `match` calls the first one with a text. The type `[...X, ...Y]` has no union until the type arguments are known, so the compiler doesn't see that the result needs labels. `<T>(x: T[], y: T[]): T[]` is right, because the arguments get their labels before the call.

Since ticket 68, `[...X, ...Y]` also has such unions if `X` has optional elements. In array literals whose types are known, the compiler reports error 18199 for a function that would need another label (`checkMovedElements` in `checker/conversionwalker.go`).

Found with ticket 68 on 2026-12-25. Older compilers do the same, from before ticket 66.

The same happens with `??`, found on 2026-12-25:

```ts
const first = <X, Y>(x: X | undefined, y: Y) => x ?? y;
show(first<OnNumber, OnText>(numbers[0], texts[0])); // `x` has no label, so `match` can choose the wrong handler
```

## Cause

The design of labels holds: a function gets its label when it is converted to the union (ADR 0007). In both programs, a value enters a union without a conversion. The places where parts join are listed by hand in `conversionwalker.go`, and two are wrong:

- **Joined spreads:** `visitArrayLiteral` takes every element of a tuple to keep its type. `[...X, ...Y]` has no union until `X` and `Y` are known, so `dependsOnLabels` doesn't see one either.
- **`??`:** `visitBinary` converts `X | undefined` to `(X & {}) | Y | undefined`. `X` isn't assignable to `X & {}`, and `convertFrom` then returns without a conversion, because it expects that the checker has reported an error. It hasn't.

## Decided

By the user on 2026-12-25. Labels have to be added by the conversion to the type with the union, so the design stays, and all of this is built together with ticket 77:

- The parts of `[...x, ...y]` are converted to an array of the union of all parts, `X[bigint] | Y[bigint]`, if that can need labels. The left side of `??` is converted to a union with `X` itself.
- **No silent skip:** if `convertFrom` finds that a value doesn't fit its target and the checker hasn't reported an error, that is an error, so that the next forgotten place can't give a wrong result. Look for the same assumption elsewhere in the files of ts-static.
- A generic function that joins spreads of functions then needs versions. So it can't be stored or passed while it is generic, and `join(x)(y)` can't be curried (ADR 0006, error 18241). Without functions in the constraint, nothing changes.

**Experiment**, reverted: 42 ways for a function to enter a union, mostly in generic code. Before, 8 gave a wrong function, 7 by joined spreads and 1 by `??`. With both changes, none did: 38 were right, and 4 were errors (18199 or 18241).

- One static test fails: `Join<X, Y>` in `staticSpreadMoves.ts`, where the constraint is a union of tuples, gets a false error 18196. The final version has to accept it.
- Of 138 single-file test programs without errors, only `staticClassesThis` reaches the silent return, once with the type `any`. So making it an error looks feasible.
- `[...x, ...y]` that becomes a tuple such as `[F, G]` got labels that it doesn't need

## Done when

- [x] The program prints `2` and `A`, or is an error
- [x] The same for optional elements, tuples with fixed and rest elements, and functions inside of records
- [x] Error 18199 in `staticSpreadMovesErrors.ts` is gone or has a reason
- [x] `x ?? y` has the right labels, also for an `X` without a constraint
- [x] A conversion that isn't possible is never skipped silently
- [x] A test covers each way in which parts join in generic code: array, tuple and object literals, spreads, `?:`, `??`, `match`, reads with a generic key and rest parameters

## Comments

Built on 2026-12-25 in `checker/staticjoins.go`, together with ticket 77. The tests are `staticJoinedLabels.ts`, `staticJoinedTuples.ts` and `staticJoinedTuplesErrors.ts`. `staticJoinedLabels.ts` has each way in which parts join.

- **42 programs of the experiment:** 38 are right, and 4 are errors (`curry`, `stored` and `constraintRecStored` with 18241, `indexTuple` with 18199). Before, 8 were wrong and 2 were errors.
- The false error 18196 for `Join<X, Y>` in `staticSpreadMoves.ts` doesn't occur, and `[F, G]` gets no labels that it doesn't need
- **Error 18199 in `staticSpreadMovesErrors.ts` is gone.** Those programs compile now. It remains where a function would need a different label for each place, as in `[...a, ...b, ...c]` for `[F?]`, `[G?]` and `[H?]`.
- **No silent skip:** `convertFrom` records a value that doesn't fit its target. If the file has no other error, that is error 18199. No program is known that reaches it.
- The same assumption was in the code for arguments, where a tuple with surplus elements stayed unconverted as a whole. Its other elements are converted now.
- `getComputedReader` in `labelwalker.go` also skips a part that doesn't fit, but on purpose: the key can't read that part
- **Random programs:** some 3,400 joins and calls with functions. The new compiler gave no wrong result, the one from before many.

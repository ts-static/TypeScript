# Undecided comparisons count as "no"

Status: resolved
Priority: high, before new features
Milestone: 1b
Blocked by: 62

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Members that lose their own values" and "What the compiler has to do", `docs/ts-static/prior-art.md` section 4, ticket 62

## Problem

```ts
type B<T> = { v: T; n?: B<T[]> };
type A<S> = { v: S; w: string; n?: A<S> };
type U = B<string[]> | A<[]>; // no error
const a: A<[]> = { v: [], w: "keep" };
const u: U = a;
console.log(u); // { v: [], w: 'keep' }
```

Every `A<[]>` converts to `B<string[]>`, because `[]` converts to `string[]`, `string[][]` and so on. So the union must be error 18219, and `u` would become the first member and lose `w`. The compiler can't decide this comparison, and takes "undecided" for "no". No type is false, but the member is the wrong one, and the rule "a member never loses its own values" isn't checked.

With `type A0 = { v: []; w: string; n?: A0 }` in place of `A<[]>`, which is the same type, error 18219 is reported.

Found on 2026-12-25 by comparing the design with DeYoung et al., in the uncommitted state of ticket 62 on top of c3208c9d2f. It is a regression: c3208c9d2f reports 18219 for the union and 18200 for the conversion, because TypeScript's comparison said "yes".

## Cause

`failEndless` returns "not related". That is right where the answer "yes" allows something, such as a constraint. It is wrong where "no" does: choosing the first member, `checkUnionPart`, and possibly other callers of `isTypeAssignableTo` in `conversions.go`, `match.go`, `labels.go` and `versionplans.go`. `isEndlessComparison` tells the two apart, but only the check of constraints uses it.

## Decided

By the user on 2026-12-25:

- The compiler proves more: "yes" by keeping the type arguments of one side, as in the experiment below, and "no" by searching for a difference level by level
- If a comparison stays undecided and the result depends on it, it is an error that says so. This holds for the order of a union, the first member, `match`, labels and versions, and for overloads when they are built (ticket 17). Constraints already do this.
- Rejected: to guess "yes" or "no"
- `const b: B<string[]> = a` reports error 18200 until ticket 71 is built, not error 2322 with 50 levels

Every place that relies on "no" has to ask `isEndlessComparison`. Go through all callers of `isTypeAssignableTo` in the files of ts-static.

## Done when

- [x] The program is error 18219, also with `Loop` from the comments, and the conversion is error 18200
- [x] `B<T>`-like types without `w` satisfy the constraint, see the experiment
- [x] Model 14 leaves far fewer than 3 % of the pairs undecided, accepts none that it shouldn't, and has no new error 2589
- [x] Each caller that relies on "no" is covered by a test, or by a sentence that says why it can't be reached with such types: first member, order of a union, unreachable handlers and what they rule out in `match`, labels, versions, overloads

## Comments

Found on 2026-12-25 at aad98187b8, before the decision:

- The problem isn't specific to `[]`. With `type Loop = Loop[]`, `B<Loop> | A<Loop>` has no error either, although every `A<Loop>` converts to `B<Loop>`.
- `const b: B<string[]> = a` is error 2322 with 50 levels of `n.n.n`, although every value fits

**Experiment**, reverted: `proveByDeclaration` in `staticproofs.go` replaces the type arguments of both sides by new type parameters. If that proof fails, it was repeated with the source kept as it is, and then with the target kept, with at most 50 pairs of declarations. `A<[]>` never grows, so its only requirement is that `[]` converts to `T`, and that also holds for `T[]`.

- Both unions are then error 18219, and `A<[]>` without `w` satisfies the constraint `B<string[]>`, which is error 18267 today
- The conversion of `a` is then error 18200. The planner still can't emit it, because each level is a conversion to another type, see ticket 71.
- The static tests pass, and model 14 found no difference in 4,800 pairs. With seed 154, one pair that was accepted became error 2589, "excessively deep", so the additional proofs need a limit for types that grow.
- All 132 pairs that stay undecided without the experiment differ in truth. Those that were looked at often have the difference in a property near the top, such as `w: bigint` and `w: string`, but the endless `n` is compared first. So a search for a difference with a limited depth, which takes everything deeper as "yes", should decide them. Not tried yet.

Done on 2026-12-25, see `checker/staticproofs.go`:

- `proveByDeclaration` tries three proofs: for all type arguments, and with those of the source or the target kept. The side that is kept can't grow, so a proof ends after 10 versions of one declaration. In a proof, a member of a union that needs no requirement is tried first.
- `findDifference` compares up to 5, 10, 20 and 40 levels, and at most 2,000 pairs each, and takes everything below to be related
- An error for types that don't convert now names the difference that is closest to the top, instead of 50 levels
- Error 18285 is new, for the order of a union

Model 14 also checks unions now, and generates types of which only one grows. Five seeds with 12,000 pairs: 379 type arguments were undecided before, and 4 unions had no error although they needed one. Now 2 pairs are undecided, and nothing is wrong. Error 2589 never appears, also with seed 154, and the compiler needs the same time.

The callers of `isTypeAssignableTo` that rely on "no":

- First member: `firstMatch`, `selectPartTargets`, and `chooseInVersion` in generic code. Tested in `staticUndecidedComparisons.ts`, as are the order of a union (`checkUnionPart`) and the function type that gives a generic function its type arguments (`getTypeOfValueUse`).
- `match`: data that grows is judged by `relateFit`, which knows nothing after 50 levels, and then reports error 18200. A function type that grows counts as mentioning a type parameter, so `computeFit` never says "never fits". Tested. What a handler rules out needs a "yes".
- Unreachable handlers: `isTaken` needs a "yes" for the error. So a handler for a growing type can be unreachable without an error, as for template literal types. No value gets a wrong type or handler.
- Labels: `buildRead`, `checkMovedElements` and `visitDictionaryLiteral` compare a part with the inferred union that it is a part of. The part is missing in it only if it was proven to convert to another member, so "undecided" can't occur there. `getComputedReader` compares a known key with the entries of its dictionary, which is an error of its own otherwise. `includes`, `canUseFor` and `appliesTo` only lead to more tests or to an error if the answer is "no".
- Versions: the narrowed type in `getType` keeps undecided members, and the other callers report an error for "no"
- `isTypeIdenticalTo` uses the same proofs and the same search. Where it finds a type parameter or `Unmatched`, these types don't grow.
- Everywhere else, both types are primitive, or "no" is an error itself
- Overloads aren't built yet, see ticket 17. They have to ask `isEndlessComparison` too.

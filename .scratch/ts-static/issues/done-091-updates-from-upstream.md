# Updates from upstream

Status: resolved
Priority: normal
Milestone: 1b
Blocked by: 92, which changes the same code

Spec: `.scratch/ts-static/spec.md`
Read: `docs/agents/ts-static.md` "Staying close to upstream" and "Tests", ADR 0004

## Problem

The branch has to take in changes from upstream's `main` for a long time. Most of its code is in files of its own, but it also edits `checker.go` in about 170 places and `relater.go` in about 70. Some of these edits change rules that all of the checker relies on, so an update can break ts-static without a conflict:

- **Order of unions**: upstream assumes that the members of a union are sorted by `CompareTypes`. In ts-static they keep their written order (ADR 0004). `isTypeSubsetOfUnion` in `relater.go` searches a sorted list and already needs a special case.
- **Subtype reduction**: `UnionReductionSubtype` removes a type with more properties although values of it remain. Where such values can't be converted, ts-static uses `getForgetfulUnionReduction` instead. A new call upstream wouldn't.
- **New places where types are compared**: `conversionwalker.go` has to know every expression whose value meets an expected type. If upstream adds one, the value isn't converted.

Renamed or removed parts of the checker are less of a problem, because the new files then don't compile.

## Measured

On 2026-12-25, at 2d03e8bf18 with the merge base fa381208a3. Upstream had one newer commit, which merges without a conflict. As a harder test, older versions of upstream were merged into the branch, with `git merge-tree --write-tree --merge-base=<merge base> HEAD <older commit>`. This undoes upstream's changes instead of adding them, so it only approximates a real update. Baselines weren't counted.

| Upstream history | Commits | Conflicts |
| --- | --- | --- |
| 1 week | 16 | none |
| 1 month | 138 | 6 files, with 2 blocks in `checker.go` and 1 in `relater.go` |
| 3 months | 502 | about 30 files, with 16 blocks in `checker.go` and 5 in `relater.go` |

Many conflicts of the last row are in generated files, or come from one restructuring upstream.

A rebase replays all 111 commits of the branch, and 38 of them change `checker.go`. So one conflict can have to be resolved several times.

## Decided

By the user on 2026-12-25:

- Upstream's `main` is merged into `ts-static`, not rebased onto. Commit ids in tickets and documents stay valid, and a conflict is resolved once.
- An update runs only when the user asks for it. It isn't scheduled or automated.
- Rejected: to squash the branch into a few commits before a rebase

`docs/agents/ts-static.md`, "Updating from upstream", describes it.

- Both safeguards in 2 are built after ticket 92, and the code in 3 moves
- The agent that merges upstream keeps the list of the test up to date, as part of the merge. The user is only asked if a new place changes how ts-static behaves.

## What to build

1. **Generate the generated files again** instead of resolving their conflicts, such as `diagnostics_generated.go` and `options_generated.go`.
2. **Find new code that relies on the changed rules:**
   - a debug assertion where unions are created, that a union of ts-static has the order that `compareUnionMembers` requires and no member twice
   - a test that lists every use of `UnionReductionSubtype`, and every search or sort with `CompareTypes`, in `tsc/internal/checker`. It fails if a use is added, until someone has checked it for ts-static. The assertion alone isn't enough, because it doesn't see code that reads a union and expects it to be sorted.
     The list goes by the name of the function, so that moved or reformatted code doesn't change it, and has a reason for each entry. The message of the test says what to check before adding one.
     On 2026-12-25, there were about 25 places. In the three months before, upstream added two, and one of them was the danger itself: 97aedd3b75 made `isTypeSubsetOfUnion` rely on sorted unions.
3. **Move longer blocks out of upstream's files**, into files of ts-static:
   - from `checker.go`: `getOrderedOrigin`, `hasWrittenOrder` and `compareUnionMembers`
   - from `flow.go`: `keepDeclaredOrder`
   - from `relater.go`: `missingDiscriminantsRelatedTo` and `tuplesIdenticalTo`

   Also restore upstream's code where the branch rewrote it, if a small call is enough instead. To check: `nonDiscriminantsRelatedTo` in `relater.go`, and `checkSpreadArgument` and the template literals in `computeBaseConstraint` in `checker.go`.
4. **Run the full check after each update**, `node .scratch/ts-static/check.mjs full`, and all models. Also look through upstream's changes to the checker for new places where types are compared.

Start with 2, which is small and covers what is hardest to notice.

## Done when

- [x] It is decided whether to merge or to rebase, and `docs/agents/ts-static.md` says so
- [x] The assertion and the test exist. The test fails if a use of `UnionReductionSubtype` or a search or sort with `CompareTypes` is added, and its message says what to do.
- [x] `docs/agents/ts-static.md`, "Updating from upstream", says that the merging agent keeps the list up to date
- [x] The listed functions are in files of ts-static, no baseline changes, and the map in `docs/agents/ts-static.md` names new files

## Comments

Done on 2026-12-26, without an update from upstream.

- **Assertion:** `assertUnionOrder` in `checker/staticunions.go`, called where `getUnionTypeFromSortedList` creates a union. It runs in every build with the option `static`, because it costs nothing measurable: medians of 0.258 s with it and 0.257 s without for 1,500 functions with unions, and 0.748 s and 0.750 s for 20 unions of 5,000 literals. It found no wrong order in the existing tests. It can't see that two members with a written order are swapped, because only the program says which order is right.
- **Test:** `TestUsesOfUnionOrder` in `checker/staticunions_test.go`, with the list `usesOfUnionOrder`. It also counts the uses in each function, so that another one in a listed function is noticed, and includes the functions that call `CompareTypes` to compare two types, such as `compareTypesAndDepth`. It covers only `tsc/internal/checker`.
- Checking the listed uses found a bug, ticket 144: a spread with an optional property gives the property a false type.
- **Moved:** the union functions to `checker/staticunions.go`, `missingDiscriminantsRelatedTo` and `tuplesIdenticalTo` to `checker/staticrelations.go`
- **Restored:** the template literals in `computeBaseConstraint` are upstream's code again, with one more case before it for ts-static.
- **Not restored:** `nonDiscriminantsRelatedTo` and `checkSpreadArgument`. ts-static also needs what they do in other places, so upstream's code would have to be copied for it. The copy would miss upstream's fixes without a conflict, whereas an extracted function causes one.

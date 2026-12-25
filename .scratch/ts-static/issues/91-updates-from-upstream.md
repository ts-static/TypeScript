# Updates from upstream

Status: needs-triage
Priority: normal
Milestone: 1b
Blocked by: none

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

## Proposed

The rest isn't decided yet.

1. **How often**: every one to two weeks was suggested. A week of upstream's changes had no conflicts.
2. **Generate the generated files again** instead of resolving their conflicts, such as `diagnostics_generated.go` and `options_generated.go`.
3. **Find new code that relies on the changed rules:**
   - a debug assertion where unions are created, that a union of ts-static has the order that `compareUnionMembers` requires and no member twice
   - a test that lists every use of `UnionReductionSubtype`, and every search or sort with `CompareTypes`, in `tsc/internal/checker`. It fails if a use is added, until someone has checked it for ts-static. The assertion alone isn't enough, because it doesn't see code that reads a union and expects it to be sorted.
4. **Move longer blocks out of upstream's files**, into files of ts-static:
   - from `checker.go`: `getOrderedOrigin`, `hasWrittenOrder` and `compareUnionMembers`
   - from `flow.go`: `keepDeclaredOrder`
   - from `relater.go`: `missingDiscriminantsRelatedTo` and `tuplesIdenticalTo`

   Also restore upstream's code where the branch rewrote it, if a small call is enough instead. To check: `nonDiscriminantsRelatedTo` in `relater.go`, and `checkSpreadArgument` and the template literals in `computeBaseConstraint` in `checker.go`.
5. **Run the full check after each update**, `node .scratch/ts-static/check.mjs full`, and all models. Also look through upstream's changes to the checker for new places where types are compared.

Start with 3, which is small and covers what is hardest to notice.

## To decide

- Whether to build the safeguards in 3 and move the code in 4

## Done when

- [x] It is decided whether to merge or to rebase, and `docs/agents/ts-static.md` says so
- [ ] The question above is decided. What follows applies if the answer is yes.
- [ ] The assertion and the test exist. The test fails if a use of `UnionReductionSubtype` or a search with `CompareTypes` is added.
- [ ] The listed functions are in files of ts-static, no baseline changes, and the map in `docs/agents/ts-static.md` names new files

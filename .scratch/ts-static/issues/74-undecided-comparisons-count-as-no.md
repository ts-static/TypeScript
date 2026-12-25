# Undecided comparisons count as "no"

Status: needs-triage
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

## Proposed

Nothing here is decided.

- Every place that relies on "no" asks `isEndlessComparison` first, and reports error 18200 or a similar one. Go through all callers of `isTypeAssignableTo` in the files of ts-static.
- Simpler alternative: `convertsTo` in the planner fails the plan if the comparison is undecided. This gives up precise error messages.

## Done when

- [ ] The program is an error, for the union and for the conversion
- [ ] Each caller that relies on "no" is covered by a test, or by a sentence that says why it can't be reached with such types: first member, order of a union, unreachable handlers and what they rule out in `match`, labels, versions, overloads

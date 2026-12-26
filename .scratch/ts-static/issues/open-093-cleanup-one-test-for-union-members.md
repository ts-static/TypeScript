# One way to test which member a value belongs to

Status: ready-for-agent
Kind: cleanup
Priority: normal, before ticket 17
Milestone: 1b
Blocked by: 138, 161 and 200, and the other steps before it in the order of the spec's "Milestones"

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Conversion", "Using a union value" and "Matching", ADR 0004, 0005 and 0007, `docs/agents/ts-static.md` "Staying close to upstream"

## Problem

```ts
type Text = { inner: Text } | { value: string; note: bigint };
type Num = { inner: Num } | { value: bigint; note: bigint };
type ShortText = { inner: ShortText } | { value: string };

const f = (v: Text | Num): ShortText | Num => v; // error 18199, "not supported yet"
const g = (v: Text | Num): ShortText | Num =>
    match(v, (t: ShortText): ShortText | Num => t, (n: Num): ShortText | Num => n); // works
```

`f` is right, and `g` does the same by hand. The error also appears without recursion, if the property that tells two members apart is deep enough: with `{ a: { a: … { v: string; x: bigint } } }`, 4 levels work and 6 don't. No type is false, and no result is wrong.

Found on 2026-12-25 at 014f7e5c5e.

## Cause

Conversions and `match` answer the same questions with code of their own:

| Question | Conversions (`conversions.go`) | `match` (`fits.go`) |
| --- | --- | --- |
| Can a value belong to a type? | `mayFit` | `relateOpenFit` |
| Does a property decide about the member? | `selectPartTargets`, `getPartTest` | `fitsByProperty` |
| Which test is emitted? | `getTest`, `getMemberTest`, `getOverlapTest` | `testFit` |

The tests of conversions stop after 5 levels. `testFit` allows more, and emits a function that calls itself for a recursive type. `match` also uses the tests of conversions, for functions and for what earlier handlers leave.

## Why it matters for bugs

- 9 of the 12 commits that changed `fits.go` also changed `conversions.go`. Nominal types, `decimal`, templates, inherited properties and `undefined` each had to be added to both.
- **Ticket 47:** a missing property and one that is `undefined` were the same to `match`, but not to a conversion, so a value could fit a type to which it didn't convert
- **Ticket 29** found that a conversion accepted `{ y?: true }` for `{ y: true } | { x: null; y?: string }`, which gave a false type. `match` was right. Ticket 31 fixed it.

## What to build

Conversions use one generator of tests together with `match`, wherever the contents of a value decide.

These differences are part of the design and stay:

- **Choosing the member of the target:** the types decide for a conversion, and `match` goes by the contents (ADR 0004 and 0005)
- **Numbers:** `3` converts to `double`, but doesn't fit it
- **Functions:** a function belongs to the member with its current type, but fits every type that its current type converts to. So `testFit` can't be used for functions without a change.

**What is shared**, as it follows from the rules (discussed with the user on 2026-12-26):

| Question | Asked by | Decided by | Shared? |
| --- | --- | --- | --- |
| Does this value fit `Draft`? | a handler of `match` | the contents, undeclared properties don't count | yes, one generator of tests |
| Which member of the source does this value belong to? | a conversion | the contents, and nothing undeclared may be left over | yes, the same generator with a stricter setting |
| Which member of the target does it become? | a conversion | the type of the source's member, never the contents | no, `match` has no such question |

```ts
type Draft = { status: "new" | "open"; note?: string };
type Order = { status: "open" | "paid"; total: double };
const hideNote = (v: Draft | Order): { status: "new" | "open" } | Order => v;
```

The order `{ status: "open", total: 5.0 }` fits `Draft`, but doesn't belong to it. With "fits", it would lose its `total`.

Only files of ts-static change. `missingDiscriminantsRelatedTo` in `relater.go` answers a similar question inside of upstream's comparison, and isn't part of this ticket.

## Result of the experiment

On 2026-12-26, on the branch `ts-static-one-test` (34cb79a4ea to cdac1a0f05, from f5479906e8). It isn't merged, and serves as a template.

- **It works for data.** `f` and a difference 8 levels deep compile, and models 6 to 9, 13, 15 and 17 found no wrong result in 78 runs. 8 baselines changed, only in their JavaScript, which gets about 1 % shorter. It is as fast or faster at runtime, and compiles in the same time.
- `testFit` needs three additions: the stricter setting "belongs" (no undeclared property, and no `undefined` that would be left out), the most useful property first, and only the kind if every value of it fits. Without the first one, properties get lost.
- **Functions:** the prototype gave no wrong result, but 3 of 75 runs had one more error (18199, 18232), which isn't explained. A function belongs only to its current type, the label is read from the union, and the choice of labels probably has to move together with the tests.
- **`mayFit` stays:** it asks whether a type can convert, and not whether some value fits. Check that again after ticket 138, because about 100 of the 233 disagreements with `relateOpenFit` are literals next to `double` or `decimal`.
- `canUseFor` relies on tests that only look at kinds, and has to be changed
- **Ticket 200 first:** far more recursive unions compile, and they hit that bug
- About 300 lines of `conversions.go` can go for about 230 new ones, but only if functions move too. Replacing only the tests for data adds code and removes almost none.
- Raising the limit of 5 levels to 20 instead solves the deep unions, but not the recursive ones such as `f`

**Proposed**, not decided: replace the tests completely, first for data and then for functions, and remove the old ones at the end. If functions don't work out, leave everything as it is. Tickets 152 (done) and 138 change the same rules, so measure again after 138.

## Related tickets

- **74** has to check every caller that takes "undecided" for "no", in both halves. It is a bug and comes first. Its tests then protect this change.
- **71** changes how conversions of growing types are planned, not how members are tested. It can come before or after, but not at the same time.
- **51** and model 6 compare the emitted code with a model, or with code for one type. They should exist before the tests change.
- **17** needs to know whether parameter types are exclusive, and chooses the first signature that fits. Built before this ticket, it would have to choose one of the two ways, or add a third one.

## Done when

- [ ] `f` compiles, with printed output for both members, and so does a union whose members differ 8 levels deep
- [ ] There is one generator of tests for data. What remains separate for functions has a comment that says why.
- [ ] `mayFit` is gone, or a comment says what it decides that `relateOpenFit` doesn't
- [ ] Models 6 to 9 find no difference before and after, with more cases than in `check.mjs`. Model 6 also generates recursive types.
- [ ] Every changed baseline was looked at. The emitted tests aren't longer without a reason.
- [ ] The difference to upstream isn't larger than before

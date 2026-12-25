# One way to search the parts of types

Status: needs-triage
Priority: low
Milestone: 1b
Blocked by: 92, 90

Spec: `.scratch/ts-static/spec.md`
Read: type theory "What the compiler has to do", ADR 0007, `docs/agents/ts-static.md` "Staying close to upstream"

## Problem

Several searches look for something in the parts of a type, such as a function. Each has its own rules for generic types, and for types that never end:

| Search | Looks for | A type that never ends |
| --- | --- | --- |
| `searchParts` in `labels.go`, used by `holdsFunction`, `mayMentionLabels` and others | functions, labels, type parameters | gives a fixed answer after 5,000 types |
| `findChangedLabels` in `labels.go` | labels that type arguments change | stops after 5 levels, then asks `surveyTypes` |
| `surveyTypes` in `labels.go` | functions and unions | looks at the declarations instead |
| `isData` in `equality.go` | functions | stops after 50 levels or 5,000 types, then looks at the declarations |
| `containsAny` in `staticrules.go` | `any` | stops after 5 levels |

A new kind of type has to be added to each of them, and a mistake in one doesn't show in the others. No open bug has this as its only cause.

## Proposed

Nothing here is decided.

- One walk through the parts of a type, and one through its declarations. Each search says only what it looks for, and what counts as an answer if the search doesn't end.
- The answers themselves stay separate. For `===`, a type parameter without `Data` counts as a function. For labels, it depends on the type argument.
- Simpler alternative: only share the walk through declarations between `surveyTypes`, `isData` and ticket 73, and leave the rest

## Related tickets

- **73** is slow because `searchParts` and the plan of a conversion look at thousands of types. It proposes to look at declarations first, which is the shared walk. Decide the two together.
- **46** is too strict because `surveyTypes` ignores `kind`. The fix belongs in the shared walk, but doesn't need it.
- **90** and **50** are about `===` that overlooks functions. Their cause is how two types are compared, not the search, so this ticket doesn't fix them. 90 is a bug and comes first.

## Done when

- [ ] The user has decided which of the searches are shared
- [ ] The shared ones have one rule for types that never end, which the type theory describes
- [ ] No baseline changes, except for a mistake that was found
- [ ] Models 8, 13 and 14 find no difference
- [ ] The difference to upstream isn't larger than before

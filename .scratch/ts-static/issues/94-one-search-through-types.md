# One way to search the parts of types

Status: resolved
Priority: low
Milestone: 1b
Blocked by: 92, 90. Together with the safeguards of ticket 91.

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

A new kind of type has to be added to each of them, and a mistake in one doesn't show in the others. No open bug has this as its only cause. But searches that give up on types that never end caused several bugs, and `===`, labels and growing conversions each got a fix of their own (56de35cc96, tickets 40 and 71).

## Decided

By the user on 2026-12-25, together with ticket 73:

- **First part:** `isData`, which `===` uses to find functions, also uses the shared search through declarations, `surveyDeclarations` in `labels.go`. Since ticket 71, labels, constraints and growing conversions already share it.
- **Second part:** `isData` and `containsAny` get the parts of a type from `someDataPart` and `someSignaturePart`, as the other three searches already do. Then a new kind of record or list has to be added in only one place. If this needs special options, such as for the methods of a class or a type that is only known by a constraint, that search stays as it is, a comment says why, and the user is told.
- The searches themselves stay separate, because they ask different questions. For `===`, a type parameter without `Data` counts as a function. For labels, it depends on the type argument.
- Rejected: to merge all five. Labels, `===`, `match` and versions depend on them, no bug is known that it would fix, and it would need an option for each difference.
- Known disadvantage: each search still has its own rules for type parameters and conditional types

## Related tickets

- **73** was slow because `searchParts` and the plan of a conversion looked at thousands of types. Ticket 71 solved this with the shared search.
- **46** is too strict because `surveyTypes` ignores `kind`. The fix belongs in the shared walk, but doesn't need it.
- **90** and **50** are about `===` that overlooks functions. Their cause is how two types are compared, not the search, so this ticket doesn't fix them. 90 is a bug and comes first.

## Done when

- [x] `isData` uses the shared search for types that never end, and the type theory describes the one rule
- [x] `isData` and `containsAny` use the shared functions for the parts of a type, or a comment says why not
- [x] A comment at each of the other searches says why it is separate
- [x] No baseline changes, except for a mistake that was found
- [x] Models 8, 13 and 14 find no difference
- [x] The difference to upstream isn't larger than before

## Comments

Done on 2026-12-26.

- `isData` still searches the parts first. If they never end, `isDataByDeclaration` uses `surveyTypes`, and also looks at the fields of the classes and the constraints of the open types that it finds.
- `isData` gets the parts of unions, records, dictionaries and arrays from `someDataPart`. Three things stay its own: the fields of a class, the elements from `...T`, and types that are only known by a constraint.
- `containsAny` uses only `someSignaturePart`. For the other parts it stays as it is, because an `any` also counts in classes, in methods of the library, in properties of functions and next to a type parameter, which `someDataPart` leaves out.
- `surveyTypes` took a type parameter of a function for one of the declaration, if the declaration is a local type in this function. For `===`, that would have accepted functions. No program was found in which it gave a wrong label.
- An ever larger type whose type argument is an `Omit` of a type parameter can now be compared. That was error 18265.
- Calls with such type arguments are still an error, see ticket 131.

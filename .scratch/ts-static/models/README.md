# Models

Throwaway random models behind `docs/ts-static/type-theory.md`. Run one with `node <file>`; it stops at the first counterexample.

| Model | What it tests | Result |
| --- | --- | --- |
| `1-views-by-member.mjs` | The first version of the rules, which kept smaller views | 1.3 million conversions, no false type |
| `2-largest-views.mjs` | Largest views only. Argument `static` or `content` chooses how members are selected; the rules use `content`. | 1.1 million conversions each, no false type |
| `3-generic-drop.mjs` | `T \| P` to `T \| Q` when `T` is known and `P` has no functions | 570,000 cases, no false type |
| `4-match-functions.mjs` | Matching by fit, with labelled functions that it calls. Arguments: mode, number of cases, first case. The rules use mode `mixed`. | 1.2 million conversions and 1.3 million matches, no false type |
| `5-one-member.mjs` | The current rules: a value belongs to one member, the first it converts to, and members that convert to an earlier one are errors. Arguments: number of cases, first case, `split`, `weak`. | 590,000 conversions and 4.3 million tests on destructured variables, no false type. Adding a member at the end never changed a result. |

Models 1 to 4 describe earlier versions of the rules, in which a value kept one view for every member it matched. Model 4 still shows that functions can be matched by their current type.

Not covered: generic code that matches, and how the emitted code finds the member of a value.

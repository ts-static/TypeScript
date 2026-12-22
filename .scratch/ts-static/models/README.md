# Models

Throwaway random models behind `docs/ts-static/type-theory.md`. Run one with `node <file>`; it stops at the first counterexample.

| Model | What it tests | Result |
| --- | --- | --- |
| `1-views-by-member.mjs` | The first version of the rules, which kept smaller views | 1.3 million conversions, no false type |
| `2-largest-views.mjs` | Largest views only. Argument `static` or `content` chooses how members are selected; the rules use `content`. | 1.1 million conversions each, no false type |
| `3-generic-drop.mjs` | `T \| P` to `T \| Q` when `T` is known and `P` has no functions | 570,000 cases, no false type |
| `4-match-functions.mjs` | Matching by fit, with labelled functions that it calls. Arguments: mode, number of cases, first case. The rules use mode `mixed`. | 1.2 million conversions and 1.3 million matches, no false type |

Not covered: matching on arrays, generic code that matches, and whether a joined function calls the original only once.

# Models

Throwaway random models behind `docs/ts-static/type-theory.md`. Run one with `node <file>`; it stops at the first counterexample. Models 6 to 8 need a built compiler and print the first few differences instead.

| Model | What it tests | Result |
| --- | --- | --- |
| `1-views-by-member.mjs` | The first version of the rules, which kept smaller views | 1.3 million conversions, no false type |
| `2-largest-views.mjs` | Largest views only. Argument `static` or `content` chooses how members are selected; the rules use `content`. | 1.1 million conversions each, no false type |
| `3-generic-drop.mjs` | `T \| P` to `T \| Q` when `T` is known and `P` has no functions | 570,000 cases, no false type |
| `4-match-functions.mjs` | Matching by fit, with labelled functions that it calls. Arguments: mode, number of cases, first case. The rules use mode `mixed`. | 1.2 million conversions and 1.3 million matches, no false type |
| `5-one-member.mjs` | The current rules: a value belongs to one member, the first it converts to, and members that convert to an earlier one are errors. Arguments: number of cases, first case, `split`, `weak`. | 590,000 conversions and 4.3 million tests on destructured variables, no false type. Adding a member at the end never changed a result. |
| `6-emitted-conversions.mjs` | The compiler itself: compares the conversions it emits with a model of the current rules, for records, dictionaries, arrays, tuples and primitives, including literals that become a `double` or `decimal`. Also checks that nothing is emitted where no value can lose a property. Arguments: `tsc` binary, seed, number of cases. With `functions` as a fourth argument, it also covers functions without parameters and their labels. Lists the errors that the compiler reports. | 95,000 conversions with 1.1 million values: one conversion differed, see ticket 21. With `decimal`: 17,693 conversions with 212,000 values, and 1,479 with functions, no difference |
| `7-match-contents.mjs` | The compiler itself: compares the handler that `match` chooses, and the type of the value it receives, with a model of fit by contents. Arguments: `tsc` binary, seed, number of rounds with 150 programs each. With `generic` as a fourth argument, the type of the value is or contains a type parameter, and `Unmatched` is checked too. | 3,756 programs with 150,000 values: no difference. With `generic`: 2,786 programs with 111,000 values, and 5,400 checks of `Unmatched`: no difference. Since ticket 14, a function that needs a version for each `T` is skipped |
| `8-versions.mjs` | The compiler itself: compares generic functions with the same functions written out for one type argument, within one file and across three. Arguments: `tsc` binary, seed, number of cases, `match` or `conversions`, number of checkers. Unlike the other two, it has no model of the rules, and relies on the compiler being right for the specialised function. | 536 programs with `match` and 2,012 with conversions: no difference. It finds the wrong labels that an earlier state of ticket 34 gave. |

Until ticket 21, the random numbers of all models repeated after about 10,000. Models 3, 4, 5 and 6 were run again after that was fixed. The results of models 1 and 2 are from before.

Models 1 to 4 describe earlier versions of the rules, in which a value kept one view for every member it matched. Model 4 still shows that functions can be matched by their current type.

Not covered: generic code that matches functions, which member of a handler's union a matched value becomes, and how the emitted code finds the member of a value that contains functions.

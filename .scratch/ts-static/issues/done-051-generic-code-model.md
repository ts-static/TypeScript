# Compare all generic code with code written for one type

Status: resolved
Priority: high, after tickets 48, 50 and 57
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`, ADR 0006
Read: `models/README.md`, the comment at the top of `models/8-versions.mjs`

## Why

A generic function has to behave like the same function written for the type argument. Model 8 checks this without a model of the rules, but only for one `match` or one conversion of a parameter. Three bugs that were fixed on 2026-12-25 break exactly this rule: reading an optional property of a `T`, `match` with more than ten members, and values that fit a member without converting to it. They were up to 36 hours old, and models 7 and 9 found them by chance.

## What to build

The random functions of model 8 also contain:

- Reads: `v.q`, `v["q"]`, patterns, `v?.q`, with optional properties and several members in the constraint
- `match` with up to 15 members in one handler and in several, and with records that miss properties
- Spreads, `===` with `T extends Data`, and literals where a `double`, `bigint` or `decimal` is expected
- Functions of different types that join in one value, by literals, spreads, `?:`, `??` and `match`, and are told apart by a `match` afterwards (ticket 78)
- Several of these in one function, because most bugs were in combinations
- Calls through other generic functions and across files, as now

## Done when

- [x] It finds each of the three bugs in a compiler from before its fix: 0520e88a40, 3f7b6e859c and 15673808b3
- [x] A run in `check.mjs` takes a few seconds
- [x] Every difference that it finds is fixed or has a ticket

## Comments

Done on 2026-12-26 as a model of its own, `models/17-generic-bodies.mjs`, because model 8 is built around one expression. Both programs have the same text, and the written one declares `type T = …`.

**The three bugs.** Each compiler was built from the commit of the fix and from the one before it. A case counts if only the older compiler gets it wrong. With 600 cases:

| Fix | Seeds | Cases |
| --- | --- | --- |
| 0520e88a40, optional properties of a `T` | all of 1 to 5 | seed 1: 145, 203, 321, 359, 458, 506, 542, 562 and 579 |
| 3f7b6e859c, more than ten members | 1, 2, 3, 5, 7, 9 and 10 of 1 to 10 | seed 1: 433 |
| 15673808b3, values that only fit | only 72 of 1 to 80 | seed 72: 451, a `{}` that has to become `{ y: undefined }` |

The third needs many runs, because it depends on several rare types at once. A single run in `check.mjs` would rarely find it.

**Differences found**, all in tickets, worst first:

- A false type, a lost property or a wrong function: 153, 154, 168, 160, 161, 163, 164, 156, 155
- A lost key or another type of number: 159, 167, 166
- A crash or a wrong error: 151, 157, 158, 165
- Known before: 152, which the user postponed until conditional types are built, and 146, which the model only counts

Tickets 152, 160, 161, 167 and 146 are also about functions without type parameters.

**What the model leaves out:**

- The programs of the open tickets, see `isLeftOut` in the model. A ticket that fixes one removes its exclusion.
- Differences that are decided: a union member that is chosen before `T` is known (ADR 0004), and a value of a `T` that goes by its contents because its type isn't known
- `===` between different types if a type argument has a number literal, until ticket 135 is built, and handlers for a `double` or `decimal` next to number literals, until ticket 138 is
- An unnamed generic function in a function, because the compiler crashes (ticket 151)
- Recursive types and types that grow (ticket 142), keys of type `K extends keyof T`, classes, templates and overloads

Model 8 compared only one in five of its conversions, because `console.log` rejects functions since it only accepts `Printable` values. Its results are exports now.

The last long run compared 142,000 functions with 542,000 steps and 1.1 million calls. It showed one difference, which was a mistake of the model: it created a new value for a `T`. That is corrected, and 41 seeds around it show no difference.

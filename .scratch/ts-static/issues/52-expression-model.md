# Random programs from all expressions

Status: resolved
Priority: high, after ticket 51
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: spec "Testing", type theory "Types and values", `models/README.md`

## Why

The models cover conversions, `match`, versions, inherited reads, templates and `===`. None covers operators, object literals or types such as `T["a"]`, where TypeScript's own rules aren't sound. Tickets 48 and 49 came from a review instead.

## What to build

A model that writes random typed programs from ordinary expressions: operators, conditional expressions, object and array literals with computed keys and spreads, reads, calls, generic functions, and variables with and without a declared type. Every program exports its results.

**Decided** by the user on 2026-12-25, instead of ticket 11: the model compiles with `--declaration`, runs the program, and compares each exported value with its type in the `.d.ts` file.

- The compiler isn't changed, and `tsc` gets no option
- The comparison follows "Typing" in the type theory: an undeclared property, a present optional property that is `undefined`, or a hole in an array is a false type. It is written for this model, and doesn't use the tests that `match` emits, because a bug in them would hide itself.
- A function can't be compared, because JavaScript doesn't see its type. The program calls it and exports the result.
- To solve: the `.d.ts` file has some types unresolved, such as `Omit<{ price: double; title: string }, "price"> & { price: double }`. Either the script resolves them, or the programs export the parts, such as `r.price`.

Tried by hand on 2026-12-25 with a compiler from aad98187b8, on one program for each of tickets 45, 48, 55, 56, 57, 63, 65, 66, 67 and 68: the comparison shows the false type in all ten.

The checks can't find wrong errors, wrong results of `===`, or a value of another member that is allowed too, such as a `1.0` where `1` is meant in a `bigint | double`.

## Done when

- [x] It finds the false types of ticket 49 and of the ten tickets above in compilers from before their fixes. If random programs don't reach one of them in a reasonable time, this ticket says why.
- [x] A run in `check.mjs` takes a few seconds
- [x] Every false type that it finds is fixed or has a ticket

## Comments

Done on 2026-12-26 as `models/18-exported-values.mjs`. A program grows in rounds: the `.d.ts` file says which types the expressions so far have, and the next ones use values of these types. The script resolves types such as `Omit<…> & { … }` itself. The result of a function has the results of all its steps.

**The old bugs.** Each compiler was built from the commit of the fix and from the one before it. The table has the wrong programs of 250, for seeds 1 to 8, with only the expressions that the ticket is about (`KIND`):

| Ticket | Fix | `KIND` | Before | At the fix |
| --- | --- | --- | --- | --- |
| 45 | 3d41666fb5 | `logic` | 1, 3, 1, 2, 3, 2, 2, 3 | 0, 0, 0, 1, 0, 0, 0, 0 |
| 48, 57 | 5e3ba92998 | `declare` | 1, 2, 5, 3, 1, 2, 3, 2 | 0, 0, 0, 0, 0, 0, 0, 0 |
| 49 | 15f69460ff | `merge` | 99, 98, 82, 97, 97, 109, 103, 107 | 21, 26, 18, 33, 31, 38, 31, 33 |
| 55 | 53cd84d0e7 | `apply` | 10, 6, 7, 2, 3, 8, 5, 8 | 0, 0, 0, 0, 0, 0, 0, 0 |
| 56 | e2abbca080 | `combine` | 105, 123, 99, 107, 113, 123, 116, 117 | 12, 11, 6, 15, 10, 10, 14, 11 |
| 63 | bccfa8903a | `arithmetic` | 2, 1, 3, 1, 1, 4, 0, 0 | 0, 0, 1, 0, 0, 0, 0, 0 |
| 65 | a801d95cf3 | `pattern` | 0, 1, 0, 1, 0, 2, 2, 1 | 0, 1, 0, 0, 0, 1, 0, 1 |
| 66 | 9f835abedd | `read` | 2, 1, 1, 2, 3, 1, 3, 3 | 2, 0, 1, 2, 3, 1, 3, 3 |
| 67 | 73ad5d7774 | `regular` | 9, 12, 4, 13, 11, 7, 12, 12 | 0, 0, 0, 0, 0, 0, 0, 0 |
| 68 | e587657ecc | `combine` | 12, 11, 6, 15, 10, 10, 14, 11 | 0, 0, 1, 2, 0, 0, 1, 0 |

The programs that are still wrong at a fix are later bugs. Tickets 48 and 57 have the same commit. Seed 1, program 20 returns another key for `keyof T` (57), and seed 2, program 5 a `boolean` for `T["a"]` (48). For the rare ones, these programs show the bug itself: ticket 66 in seed 2, program 2, ticket 65 in seed 4, program 35, ticket 45 in seed 1, program 3, and ticket 63 in seed 1, program 59.

**False types found**, all in tickets, worst first:

- Without a type parameter: 197, 187, 183, 195, 180, 178, and 177 for a written `{}`
- In generic code, with undeclared properties, another type of number or a missing value: 192, 193, 184, 191, 196, 194, 190, 182, 181, 185, 186
- Only the `.d.ts` file is wrong: 176, 189
- Crashes: 188, and 179 in a program with an error
- Known before, and now with a false type: 153, 154, 155, 157, 159

**What the model leaves out:**

- The programs of these tickets, see `isLeftOut` in the model. A ticket that fixes one removes its exclusion. Some leave out more than the bug, such as every constant whose declared union has several records.
- Calls across files, overloads (ticket 17), types that grow (ticket 142), `for…of`, and classes other than one fixed class
- Wrong errors, wrong results of `===`, and a value of another member that is allowed too

**How much is tested:** the last three long runs, with 400 programs for each of the seeds 700 to 800, 900 to 1000 and 1100 to 1200, had 120,800 programs with 4.4 million expressions that compile and 11.5 million values with 39 million parts. 16 % of the generated expressions were errors and left out, and 0.3 % of the values have a type that the script can't resolve. These runs, and one more with 12,400 programs, found seven more false types, about one in 19,000 programs, which are in tickets 180, 187, 191, 196 and 197 now. So a run in `check.mjs`, with 250 programs, finds something new in about one of 75 checks.

Rarely tested, because most of the generated expressions are errors: generic functions whose result needs the exact type of a `T` (`declare`), regular expressions, which have to be errors, conversions to functions with other parameters (`adapt`), and `&&` and `||` (`logic`).

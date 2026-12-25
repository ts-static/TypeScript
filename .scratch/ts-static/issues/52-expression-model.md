# Random programs from all expressions

Status: ready-for-agent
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

- [ ] It finds the false types of ticket 49 and of the ten tickets above in compilers from before their fixes. If random programs don't reach one of them in a reasonable time, this ticket says why.
- [ ] A run in `check.mjs` takes a few seconds
- [ ] Every false type that it finds is fixed or has a ticket

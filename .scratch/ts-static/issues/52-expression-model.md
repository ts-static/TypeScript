# Random programs from all expressions

Status: ready-for-agent
Priority: high, after ticket 11
Milestone: 1b
Blocked by: 11

Spec: `.scratch/ts-static/spec.md`
Read: spec "Testing", `models/README.md`

## Why

The models cover conversions, `match`, versions, inherited reads, templates and `===`. None covers operators, object literals or types such as `T["a"]`, where TypeScript's own rules aren't sound. Tickets 48 and 49 came from a review instead.

## What to build

A model that writes random typed programs from ordinary expressions: operators, conditional expressions, object and array literals with computed keys and spreads, reads, calls, generic functions, and variables with and without a declared type. The checks of ticket 11 decide whether a value has its type, so the model needs no rules of its own.

The checks can't find wrong errors, wrong results of `===`, or a value of another member that is allowed too, such as a `1.0` where `1` is meant in a `bigint | double`.

## Done when

- [ ] It finds the false types of tickets 48 and 49 in a compiler from before their fixes
- [ ] A run in `check.mjs` takes a few seconds
- [ ] Every false type that it finds is fixed or has a ticket

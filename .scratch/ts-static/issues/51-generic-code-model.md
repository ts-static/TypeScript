# Compare all generic code with code written for one type

Status: ready-for-agent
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

- [ ] It finds each of the three bugs in a compiler from before its fix: 0520e88a40, 3f7b6e859c and 15673808b3
- [ ] A run in `check.mjs` takes a few seconds
- [ ] Every difference that it finds is fixed or has a ticket

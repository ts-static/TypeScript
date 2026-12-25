# Review the unsound rules of TypeScript

Status: ready-for-agent
Priority: high, after tickets 48 to 50
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: spec "Testing", type theory "Why types stay true", `docs/ts-static/prior-art.md`

## Why

ts-static keeps every rule of TypeScript that nobody has looked at. Several bugs were rules of this kind: arrays spread into objects, unions with missing properties (ticket 31), and tickets 48 and 49.

## What to build

A list of the rules in TypeScript's checker that can give a false type, from its documentation, the literature and the code: assignability, the types of operators, object literals and spreads, indexed access, inference, narrowing and the library. For each one, a small program is compiled with `static` and run.

Don't search or rank TypeScript's issue tracker for this, see "Upstream GitHub issues" in `docs/agents/issue-tracker.md`.

## Done when

- [ ] `docs/ts-static/` has the list, and says for each rule whether ts-static bans it, fixes it or accepts it, with the test that covers it
- [ ] Every program with a false type has a ticket. What to do about it is the user's decision.

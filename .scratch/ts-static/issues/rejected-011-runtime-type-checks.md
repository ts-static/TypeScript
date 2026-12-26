# Runtime type checks for tests

Status: wontfix
Milestone: 1b
Blocked by: 09, 13, 14, 30

Spec: `.scratch/ts-static/spec.md`
Read: spec "Testing", type theory "Types and values" and "Why types stay true"

## What to build

A test-only mode of the suite emits checks that each value matches its static type, and fails the test if one doesn't. It must also catch undeclared properties. The mode is not available as a compiler option.

## Done when

- [ ] It runs on every program in the suite
- [ ] A deliberately false library declaration makes it fail
- [ ] Normal output contains no checks

## Comments

**Closed** by the user on 2026-12-25, in favour of a cheaper check in ticket 52: a script compares the exported values of a program with the types in its `.d.ts` file, without a change to the compiler.

- The suite consists of small programs for known cases, so checks in it would find few new bugs. The random programs of ticket 52 matter more.
- The cheaper check doesn't see values that aren't exported, doesn't say where an error starts, and doesn't run on the suite
- If ticket 52 finds bugs whose origin is hard to locate, this ticket can be opened again

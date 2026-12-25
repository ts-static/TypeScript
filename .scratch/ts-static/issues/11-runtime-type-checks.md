# Runtime type checks for tests

Status: ready-for-agent
Priority: high, after tickets 45 and 48 to 50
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

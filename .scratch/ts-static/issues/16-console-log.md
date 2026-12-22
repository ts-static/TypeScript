# Typed `console.log`

Status: needs-triage
Milestone: 4
Blocked by: 02

Spec: `.scratch/ts-static/spec.md`

## What to build

The parameter types of `console.log` follow from its first string, using template literal types, for example `%s` for a string. Until then its present signature is the only place where `unknown` remains, because the test suite prints through it.

Open: which placeholders exist, and how values without a format string are printed.

## Done when

- [ ] An argument that doesn't fit its placeholder is an error
- [ ] The library no longer mentions `unknown`

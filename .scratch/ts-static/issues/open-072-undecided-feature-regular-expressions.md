# Regular expressions

Status: needs-triage
Kind: feature
Milestone: a later one, not chosen yet
Blocked by: 67

Spec: `.scratch/ts-static/spec.md`
Read: ADR 0008, ticket 67

## Decided

By the user on 2026-12-25: ticket 67 removes regular expressions from the language for now. They come back in a later milestone, with a kind of their own.

## Open

- What the written type `RegExp` means until then, see ticket 80
- The functions of the library that use them, and the type of a result with groups
- Equality of two regular expressions
- Flags such as `g`, which make the JavaScript object change with every call

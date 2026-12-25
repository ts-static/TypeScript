# Regular expressions and tagged templates

Status: needs-triage
Priority: high, before new features
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: spec "Type system", ADR 0008

## Problem

```ts
const r: { a?: bigint } = /a/;
console.log(r); // /a/
console.log(/a/ === /b/); // true

const f = (v: {} | string): string => match(v, (s: string) => "text", (o: {}) => "record");
console.log(f(/a/)); // record
```

A regular expression counts as a record without properties, because `RegExp` in the library is an empty interface that only exists because the compiler looks it up. Tagged templates are an error, but only by accident: "Cannot find global type 'TemplateStringsArray'", without a position.

Found by the review of TypeScript's rules (ticket 53) on 2026-12-25 at 45269b19cb. See also `docs/ts-static/unsound-rules.md`.

## Proposed

Nothing here is decided.

- Both are errors of their own in `checker/staticrules.go`, like the other removed features
- Alternative for regular expressions: a nominal type with a few functions. That is a new feature, and can follow later.

## Done when

- [ ] Both have an error at their position, tested in `staticRemovedExpressions`
- [ ] The spec lists them as removed
- [ ] The other empty interfaces of the library are checked: no value should have such a type

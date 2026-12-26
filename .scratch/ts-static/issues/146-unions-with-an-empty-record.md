# A text next to `{}` is an error if the type is inferred

Status: needs-triage
Priority: low, a right program is an error
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: ticket 106, `keepsBesideRecord` in `checker/staticpresent.go`

## Problem

```ts
const orEmpty = (v: string | undefined) => v ?? {}; // error 18196: 'string' cannot be converted to '{}'
const either = (b: boolean) => b ? "x" : {}; // the same
const list = ["x", {}]; // the same
const annotated = (v: string | undefined): string | {} => v ?? {}; // fine
const generic = <T extends string>(v: T, b: boolean) => b ? v : {}; // error 18196
const afterTest = <T extends string | undefined>(v: T) => v ?? {}; // fine: Unmatched<T, undefined> | {}
```

The compiler infers `{}` instead of `string | {}`, because TypeScript finds a `string` assignable to `{}` and removes it from the union as a subtype. The conversion of the text to `{}` is then an error, although nobody wrote that type. It is the same for arrays, functions and classes, and probably for a record with only optional properties.

No type is false, because the conversion is checked.

Since ticket 106, `removeSubtypes` keeps a type such as `Unmatched<T, undefined>` next to a record. The same could hold for every member that is of another kind than the record.

Found with ticket 109 on 2026-12-26, and already there before it.

## Done when

- [ ] The programs above compile, and have the type `string | {}`
- [ ] An array, a function and a class next to `{}` and next to `{ size?: double }` are covered

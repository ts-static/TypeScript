# A text next to `{}` is an error if the type is inferred

Status: done
Part of: 152, "`?:`, `??` and `match` drop properties although all types are the same"
Effect: a right program is an error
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

Since ticket 144, the same holds for a property that a later spread can leave out: `{ v: "x", ...change }` with `change: { v?: {} }`.

The written type argument makes the difference in these two, which model 17 (ticket 51) found:

```ts
const known = <T>(b: boolean, options: T) => b ? options : "none"; // fine
const written = (b: boolean, options: {}) => b ? options : "none"; // error 18196, although it is `known` for `T = {}`
```

The compiler infers `{}` instead of `string | {}`, because TypeScript finds a `string` assignable to `{}` and removes it from the union as a subtype. The conversion of the text to `{}` is then an error, although nobody wrote that type. It is the same for arrays, functions and classes, but not for a record with only optional properties, such as `{ size?: double }`, or for `null`. A number next to a variable of type `{}` in a list is an error too.

No type is false, because the conversion is checked. The exception is `v ?? w` with a `w` of the type `{}`, see ticket 183.

Since ticket 106, `removeSubtypes` keeps a type such as `Unmatched<T, undefined>` next to a record. The same could hold for every member that is of another kind than the record.

Found with ticket 109 on 2026-12-26, and already there before it.

## Done when

- [x] The programs above compile, and have the type `string | {}`
- [x] The same for `{ v: "x", ...change }` with `change: { v?: {} }`
- [x] An array, a function and a class next to `{}` and next to `{ size?: double }` are covered

## Result

Done with ticket 152, because a joined type drops nothing. Tests: `staticJoinedUnions`.

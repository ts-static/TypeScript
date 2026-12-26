# The type of a constant forgets a record next to an empty one

Status: done
Part of: 152, "`?:`, `??` and `match` drop properties although all types are the same"
Effect: a false type for `{}` that was written as a value
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Literals with keys that aren't known", ticket 144

## Problem

```ts
type Note = { text: string };
const key: string = ["first"].join("");
const note: Note = { text: "call back" };
const start = { first: {} };
const notes = { ...start, [key]: note };
console.log(notes, notes.first === {}); // { first: { text: 'call back' } } false
```

`notes.first` has the type `{}`, but the value has a `text`. The entries have the type `Note | {}`, which is right. With `const start: { first: {} }`, the known key has that type too. With `{ first: {}, [key]: note }`, the value is converted, so its type is true.

## Cause

`getWidenedTypeWithContext` in `checker/checker.go` removes subtypes from a union with a `{}` that comes from a literal. `usesOfUnionOrder` in `checker/staticunions_test.go` allows this because "the initializer of a declaration is converted to its widened type". Here, it isn't.

Ticket 152 decides that an inferred union drops nothing, which probably fixes this too.

Found with model 18 (ticket 52) on 2026-12-26, at f5479906e8.

## Done when

- [x] `notes.first` has a true type, or the value is converted
- [x] Tests cover spreads, computed keys, nested records and results of functions
- [x] The reason in `usesOfUnionOrder` is right
- [x] Model 18 finds no false type without its exclusion for 177, `isLeftOut("177")`, which is then removed

## Result

Done with ticket 152: `notes.first` is a `{} | Note`. Tests: `staticJoinedPlaces`, and `staticJoinedKeysDeclaration` for the `.d.ts` file.

The `.d.ts` file had a cause of its own: it took its text from the written `{ first: {} }`. A hook in `pseudotypenodebuilder.go` prevents that for a union.

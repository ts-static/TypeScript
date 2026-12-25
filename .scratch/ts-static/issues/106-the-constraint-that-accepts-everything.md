# `T extends {}` accepts values that aren't records

Status: needs-info
Priority: high, wrong results
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: spec "Type system" and "Equality", ticket 50

## Problem

```ts
const isPair = <T extends {}>(v: string | [T, 2], w: string | [bigint, 2.0]): boolean => v === w;
const one: bigint = 1;
console.log(isPair<bigint>([one, 2], [one, 2.0])); // false, should be true

const isThree = <T extends {}>(v: T | undefined): boolean => v === 3;
console.log(isThree(3.0)); // false, should be true

const isText = <T extends {}>(v: T, text: string): boolean => v === text; // error 2367, "no overlap"
```

The type `{}` accepts only records and dictionaries, but as a constraint it accepts every type except `null` and `undefined`, as in TypeScript. `===` takes the constraint at its word: `T` is a record, so it never equals a number, and no literal widens next to it. `<T>` gives the right results.

`staticMatchGeneric` and `staticUnsoundRules` have functions with this constraint that are called with texts and numbers. `T extends {}` rules out `undefined`, which nothing else does.

Found with ticket 90 on 2026-12-25, and already there at ccd2e10012.

## To decide

- **The constraint accepts only records and dictionaries**, as the type does. `isPair<bigint>` and `isThree(3.0)` are errors then, and so are the calls in the two tests. A function that wants to rule out `undefined` needs another way to say so.
- **The constraint keeps its meaning**, and `===` treats such a `T` as any value: `getNumberKinds`, `mayStandFor`, `compareGeneric` and `mayBeSamePrimitive` in `checker/equality.go`. `mayShareFunction` does so already. The spec then says that `{}` means something else as a constraint.

## Done when

- [ ] The programs above give the right result, or are errors where the functions are called
- [ ] The spec describes the constraint `{}`
- [ ] Conversions, `match` and spreads of such a `T` are checked for the same assumption

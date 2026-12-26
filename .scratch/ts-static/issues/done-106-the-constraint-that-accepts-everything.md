# `T extends {}` accepts values that aren't records

Status: resolved
Priority: high, wrong results
Milestone: 1b
Blocked by: 96, which changes the same files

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

The same cause has other effects:

```ts
const toRecord = <T extends {}>(v: T): {} => v;
console.log(toRecord("x")); // {}, the text is lost
const withSize = <T extends { size?: double }>(v: T): double => v.size ?? 1.0;
withSize(3.0); // no error, while withSize("text") is error 2559
```

## Decided

By the user on 2026-12-25:

- **A type argument satisfies a constraint only if it converts to it.** So `T extends {}` accepts only records and dictionaries, as the type `{}` does, and a number is no type argument for a record with only optional properties. The type theory says so already: "`T extends C` says that every value of `T` converts to `C`".
- Lists, functions, classes, texts and numbers are errors for `T extends {}`, where the function is called. `never` stays a type argument for every constraint.
- `<T>` without a constraint accepts everything, as today. The tests that use `{}` for that change to `<T>`.
- Known disadvantage: `T extends {}` no longer means "anything except `null` and `undefined`". A function that needs this lists what it accepts, as in `T extends {} | string | double`.
- Rejected: the constraint keeps its meaning, and only `===` treats such a `T` as any value

## Done when

- [x] The programs above give the right result, or are errors where the functions are called
- [x] The programs under "Decided" are errors at the call. This is covered for unions, intersections with `{}` or `Data`, nested types, a `T` with the constraint `U`, type arguments of types, and explicit and inferred type arguments.
- [x] A message suggests `<T>` for the constraint `{}`
- [x] The spec describes the constraint `{}`
- [x] Conversions, `match` and spreads of such a `T` are checked for the same assumption

## Built

- `satisfiesWithoutConversion` in `checker/staticconstraints.go` decides for explicit, inferred and default type arguments, and for those of types. An inferred one that doesn't fit is replaced by the constraint, as before, so the error is at the argument.
- The default of a type parameter wasn't checked for conversions at all, so `T extends double = 3` was accepted. It is an error now.
- Error 18297 explains the constraint `{}`, below error 2344 or 18196.

The same assumption in other places, found on 2026-12-26:

- **After `v !== undefined`**, a `v: T` has the type `T & {}`, and this `{}` counted as a record. So `<T extends Data>(v: T) => v !== undefined && v === 3` gave `false` for `3.0`. Such a `{}` now stands for any value.
- **`v ?? {}`** with a `v: T | undefined` had the type `{}`, so a text got the type `{}`. It is now `(T & {}) | {}`.
- **Spreads:** a `T extends {}` or `T extends { length: bigint }` can be spread now, because it is always a record. `{}` also converts to `{ [P in keyof T]?: … }` for such a `T`.
- **`match`:** a handler for texts can never be reached for a `T extends {}`, so it is an error.
- `{ a: T }` with `T extends string | bigint` didn't convert to `{ a: string | bigint }`. This would have rejected right type arguments, so it is fixed too.
- `===` with functions still takes `T extends {}` for any value, see ticket 141.

Tests: `staticRecordConstraint` and `staticRecordConstraintErrors`.

## Open

A written `T & {}` still accepts texts, as in `<T>(v: T & {}) => …` called with `<string>("a")`. It means "a `T` that isn't `null` or `undefined`", also where TypeScript infers it, although `string & {}` is an error when it is written.

# Spreading a value of type `T`

Status: resolved
Milestone: 1
Blocked by: none

Spec: `.scratch/ts-static/spec.md`

## Problem

Split off from ticket 14. In generic code, a spread can get a false type:

- `<T>(v: T): T => ({ ...v })` turns `"abc"` into `{ 0: "a", 1: "b", 2: "c" }`, still typed as a `string`. The same goes for an array, also with `T extends double[]`: the result has no `length`.
- `const { ...r } = v` does the same.
- `{ y: 5.0, ...v }` has type `{ y: double } & T`, although `T` can have its own `y`
- `{ ...v, y: 2.0 }` has type `T & { y: double }`, so `y` can be read as a `string` if `T` has a `y: string`

## What to build

- `{ ...v, y: 2.0 }` works, and `y` is a `double`. Its type is `Omit<T, "y"> & { y: double }`.
- An error for a spread or object rest of a `T` whose constraint doesn't prove that it is a record
- An error for anything before the spread of a `T`, because `T` can replace it without saying so
- An error for a spread after `T` whose properties are optional, because the old value may remain

## Done when

- [x] Each false type above is an error or gone
- [x] `{ ...v, y: 2.0 }` has a test with printed output, also for a `T` with another type for `y`

## Answer

`getSpreadType` gives `{ ...v, y: 2.0 }` the type `Omit<T, "y"> & { y: double }`, see `checker/staticspread.go`. `Omit` is new in the library. Unlike TypeScript's own, it keeps the members of a union apart. It is also the type of the object rest `{ x, ...r }`, which had no type before.

Errors 18238 to 18240 report the other cases. A constraint proves a record if it declares a property that strings and arrays don't have.

A call is an error if leaving out a property creates a union whose functions need labels, or if the type argument is a dictionary, whose other properties would include the replaced one.

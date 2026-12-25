# Comparing functions through two type parameters

Status: ready-for-agent
Priority: normal
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: spec "Equality", tickets 08 and 50

## Problem

```ts
const areEqual = <T, U>(a: string | T, b: string | U): boolean => a === b;
const isOneOf = <T>(a: string | T, b: string | (() => double)): boolean => a === b;
const run = (): double => 1.0;
console.log(areEqual<() => double, () => double>(run, run)); // true
console.log(isOneOf(run, run)); // true
```

Functions must never be compared, and `===` on a `T` needs the constraint `Data`. Both functions compile without it, so a program can see whether two functions are the same. The same happens inside of tuples and records. No type is false.

`compareGeneric` in `checker/equality.go` compares a type parameter with another type. Without a constraint, it returns before it looks for functions, and for two type parameters it doesn't look at the constraint of the first one either, as in `<T, U extends { run: () => double }>`.

Found with ticket 50 on 2026-12-25, and already there at ddb7076fd3.

## Done when

- [ ] Both functions are errors (18225), also if the type parameters are in a tuple or record
- [ ] It stays allowed if one side is data, such as `string | T` with `string | { x: double }`
- [ ] A test covers constraints with functions

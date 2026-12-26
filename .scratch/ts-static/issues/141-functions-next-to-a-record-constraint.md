# `===` takes `T extends {}` for a type that can be a function

Status: ready-for-agent
Priority: low, a right program is an error
Milestone: 1b
Blocked by: 108, which changes the same file

Spec: `.scratch/ts-static/spec.md`
Read: spec "Equality", ticket 106

## Problem

```ts
type Run = () => double;
const isSame = <T extends {}>(p: string | T, q: string | Run): boolean => p === q; // error 18225, although a `T` is never a function
```

Since ticket 106, `T extends {}` accepts only records and dictionaries, so `p` and `q` can't have a function at the same place. `mayShareFunction` in `checker/equality.go` still takes the constraint `{}` for any type: `isAnything` returns true for it, and its comment gives TypeScript's rule. `T extends { x: double }` is accepted in the same place.

Found with ticket 106 on 2026-12-26. No result is wrong.

## Done when

- [ ] The program compiles. `isAnything` accepts only `unknown`, and the `{}` that a comparison with `undefined` adds, see `isAnyPresentType`.
- [ ] With `<T extends {}, U extends Run[]>`, `string | T` and `string | U` can be compared too. `staticEqualityParametersErrors` has both as errors, in `y` and `z`.

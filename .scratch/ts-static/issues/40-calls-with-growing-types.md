# Calls with types whose parts grow

Status: needs-triage
Blocked by: none

Spec: `.scratch/ts-static/spec.md`, ADR 0006
Read: type theory "Generic code" and "Recursive types", ADR 0006

## Problem

```ts
type Perfect<T> = { kind: "leaf"; leaf: T } | { kind: "node"; node: Perfect<[T, T]> };
const f = <T>(t: Perfect<T>): bigint => 1;
export const g = (p: Perfect<string>) => f(p);
```

Every call of a generic function with such a type is error 2589, "Type instantiation is excessively deep and possibly infinite". TypeScript accepts it. The error has no file or position. The emitted JavaScript is right in the programs that were tried, such as a function that counts the leaves.

- The declaration of `f` alone is no error, and neither is a function without type parameters
- `interface Nested<T> { value: T; next?: Nested<T[]> }` works, also in a recursive generic function

## Cause

`findChangedLabels` calls `someDataPart` in the checker, called by `checkTypeArguments` of the conversion walker. It goes through all parts of the type to look for functions, and these never end. `staticMatchEndless` covers the same kind of type for `match`, which reports it at a position.

## Done when

- [ ] The program above compiles, or is an error with a position that names the type
- [ ] A test has a recursive generic function over `Perfect<T>`

## Comments

Found on 2026-12-24 while writing the programs in `docs/ts-static/examples`.

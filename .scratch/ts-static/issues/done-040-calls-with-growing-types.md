# Calls with types whose parts grow

Status: resolved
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

- [x] The program above compiles, or is an error with a position that names the type
- [x] A test has a recursive generic function over `Perfect<T>`

## Comments

Found on 2026-12-24 while writing the programs in `docs/ts-static/examples`.

`findChangedLabels` looked for unions whose functions get other labels through the type arguments. It filled the type arguments into each of up to 5,000 ever larger types, which reached TypeScript's limit of 100 nested instantiations. For simpler types it stopped there and accepted the call. Now it stops where a type grows, and the declarations decide (ADR 0006, "Consequences"). Error 18266 is new.

Limits:

- A recursive function over `Perfect<() => string>` is error 18242, because its union has two members and there is a function. The discriminant `kind` isn't considered, although it makes labels unnecessary. See ticket 46.
- A type that wraps its type argument about 20 times in each step can still be error 2589.

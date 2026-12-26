# `bigint` literals in inferred type arguments

Status: ready-for-agent
Kind: feature
Milestone: 1b
Blocked by: 05

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Conversion" and "Generic code", spec "Numbers"

## Problem

```ts
const keep = <T extends { x: double }>(v: T): T => v;
keep({ x: 3, y: 4 }); // error: 'y' does not exist in type '{ x: double; }'
const s = { x: 3, y: 4 } as const;
keep(s); // compiles, but the result has no `y`
```

Generic code uses a value as it is, so `T` can't be `{ x: 3; y: 4 }` (see "Generic code" in `type-theory.md`). Since ticket 05, inference then falls back to the constraint `{ x: double }`, and `y` is lost.

## What to build

- If an inferred type doesn't satisfy the constraint only because a `bigint` literal has to become a `double`, infer the type with these literals replaced by `double`: `T` is `{ x: double; y: bigint }` for the first call and `{ x: double; y: 4 }` for the second
- The argument is converted to that type, as for any other parameter
- Also inside nested records, arrays, tuples, optional properties and unions. Where the constraint has several members, the first one that the literal converts to decides, as in a conversion.
- An explicit type argument such as `keep<{ x: 3 }>` stays an error

Today only `T` itself is replaced, for `T extends double`. See `getInferredType` in `checker/inference.go`, and `satisfiesWithoutConversion` and `becomesDouble` in `checker/staticnumbers.go`.

## Done when

- [ ] Both calls above keep `y`, and print `x` as a plain number
- [ ] A nested record, an array and a tuple are covered by tests
- [ ] A type that can't be corrected, such as `{ x: bigint }`, is an error that names `x`

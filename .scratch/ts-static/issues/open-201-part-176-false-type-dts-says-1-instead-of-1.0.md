# A `.d.ts` file says `1` for a type that was written as `1.0`

Status: ready-for-agent
Kind: false-type
Part of: 201, "Small independent bugs"
Effect: the type in the `.d.ts` file is false, but not the one in the program
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: spec "Numbers", `getLiteralText` in `printer/utilities.go`

## Problem

```ts
export const scale = (factor: 1.0) => factor;
export const box = (v: { size: 2.0 }) => ({ v });
```

The `.d.ts` file has `(factor: 1) => 1.0` and `(v: { size: 2 }) => { v: { size: 2 } }`. There, `1` is the `bigint`, and the program passes a `double`. The same happens to `-1.0` and `1e0`, to type arguments, and to the type of a constant that the compiler copies from a declared one. A `1.0` in the declaration of an exported constant itself is right, and so is one that the compiler writes from the type instead of copying it, as in the result of `scale`.

## Cause

Probably the text of a copied literal. A `NumericLiteral` keeps only the normalized text `1`. `getLiteralText` in `printer/utilities.go` uses the text of the source file for a node that has a parent, and a copy has none.

Found with model 18 (ticket 52) on 2026-12-26, at f5479906e8.

## Done when

- [ ] All these types are written as they are in the program
- [ ] A test covers parameters, type arguments, records, tuples, negative numbers and exponents
- [ ] Model 18 finds no false type without its exclusion for 176, `isLeftOut("176")`, which is then removed

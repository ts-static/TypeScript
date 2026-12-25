# Types that grow in two places

Status: needs-triage
Priority: low
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "What the compiler has to do", tickets 40 and 62

## Problem

```ts
type A<S, T> = { v: S; n?: A<{ i: S }, T[]>; m?: B<T, S> };
type B<S, T> = { v: S; n?: B<{ i: S }, T[]>; m?: B<T, S> };
type C<X extends B<string, bigint>> = [X];
type R = C<A<"a", bigint>>; // error 2589, after a second
```

The program is right, but the compiler reports "Type instantiation is excessively deep and possibly infinite". It takes seconds for some types, and more than a minute and a half for one that model 14 generated with seed 2 before it was restricted: `type A<S, T> = { n?: A<null | { i: S }, { [key: string]: T }>; m?: B<T, S> }`. Nothing gets a false type.

Since ticket 62, the comparison itself decides this quickly. The time goes into the plan of the conversion, which `satisfiesWithoutConversion` needs to find literals that would become another number: `searchParts` and `getConversionPlan` look at up to 5,000 types of up to 50 levels.

## Proposed

Nothing here is decided.

- Look for number literals and `undefined` in the declarations and type arguments first, as `surveyTypes` does for functions, and skip the plan if there are none
- Simpler alternative: smaller limits for the plan. It gives up some conversions that work today.
- Ticket 92 merges the two functions that find the declaration of a type, and ticket 94 proposes to share the search through declarations. Use these instead of adding another one.

## Done when

- [ ] The program compiles, in a few milliseconds
- [ ] Model 14 generates such types again

## Comments

On 2026-12-25, after ticket 71: the program compiles in 10 ms, and so does the type with `null | { i: S }` that took a minute and a half, both as a type argument and in a conversion. The compiler now finds out from the declarations whether a type that grows contains a function. What is left is to let model 14 generate such types again, and to look at what it finds.

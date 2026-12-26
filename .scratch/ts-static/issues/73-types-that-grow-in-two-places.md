# Types that grow in two places

Status: resolved
Priority: low
Blocked by: 92. Together with ticket 94.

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

## Decided

By the user on 2026-12-25, together with ticket 94: no new rule. Ticket 71 made such types fast, so only model 14 is left. Every difference that it finds gets a ticket.

## Done when

- [x] The program compiles, in a few milliseconds (ticket 71)
- [x] A compiler test covers it
- [x] Model 14 generates such types again

## Comments

On 2026-12-25, after ticket 71: the program compiles in 10 ms, and so does the type with `null | { i: S }` that took a minute and a half, both as a type argument and in a conversion. The compiler now finds out from the declarations whether a type that grows contains a function. What is left is to let model 14 generate such types again, and to look at what it finds.

On 2026-12-26: `staticConstraintsRecursive.ts` covers both programs. In about half of the pairs of model 14, a second property grows, too. In 440,000 pairs, it found one difference, a record that is accepted for a dictionary (ticket 122), and two programs with error 2589 (ticket 133). Until ticket 122 is done, the model counts such pairs on their own instead of failing.

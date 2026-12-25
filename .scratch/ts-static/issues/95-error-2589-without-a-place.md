# An error without a place for a conditional type that grows

Status: needs-triage
Priority: low
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "What the compiler has to do", tickets 73 and 74

## Problem

```ts
type Or<A, B> = A | B;
type Never<T> = { v: T extends { never: "ever" } ? bigint : string; n?: Never<T[]> };
type Texts<T> = { v: string; n?: Texts<T[]> };
export const f = <T>(x: Never<T>): Or<Texts<T>, Never<T>> => x; // error TS2589, without a file and a line
```

An error is right, because the compiler can't find out which member takes the value. But it should be error 18200 at `x`. "Type instantiation is excessively deep and possibly infinite" doesn't help, least of all without a place. Nothing gets a false type.

Found with ticket 74 on 2026-12-25, and already there at 2d03e8bf18.

## Done when

- [ ] The program is error 18200 at `x`, and not error 2589

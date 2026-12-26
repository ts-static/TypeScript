# `match` misjudges a spread of a `T`

Status: ready-for-agent
Priority: normal, right programs are errors
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`, ADR 0006
Read: type theory "Generic code", tickets 78 and 144

## Problem

```ts
const describe = <T extends { q: double; y: bigint } | { q: string }>(v: T): string => match({ ...v, y: 1 }, (o: { y: 2 }) => "two", (o: { y: bigint }) => "other");
const text = <T extends { q: double } | { q: string }>(v: T): string => match({ ...v, x: 1 }, (o: { q: string }) => o.q, (o: { q: double }) => "number");
const written = (v: { q: double } | { q: string }): string => match({ ...v, x: 1 }, (o: { q: string }) => o.q, (o: { q: double }) => "number");
```

Both generic functions are error 18229, "no handler covers", although their handlers cover every value. The written function is right. With other handlers, it is error 18230, "never reached", for a handler that some type arguments need.

One member is enough, if a handler takes only some of its values:

```ts
const state = <T extends { done?: boolean }>(v: T): string =>
    match({ ...v, id: "a" }, (o: { done: true; id: string }) => "done", (o: { id: string }) => o.id); // error 18229
```

A constant with a wider type gets the wrong member too, so this handler is error 18230:

```ts
type Shape = { q: { y: null } } | { q: string };
type Wide = { q: { y: null }; y: double } | { q: string; y: double } | { y?: double };
const keep = <T extends Shape>(v: T): string => {
    const s = { ...v, y: 1.5 };
    const w: Wide = s; // is taken for a `{ y?: double }`
    return match(w, (o: { q: string; y: double }) => o.q, (o: { y?: double }) => "no q");
};
```

Found with model 17 (ticket 51) on 2026-12-26, with the compiler at a617b3311f.

## Cause

Not examined. The value has the type `Omit<T, "x"> & { x: bigint }`, and the constraint of that type isn't split into the members of the constraint of `T`.

## Done when

- [ ] All three functions compile, and give the same results
- [ ] Tests cover discriminated and other members, optional properties, and an overwritten property
- [ ] Model 17 finds no difference without its exclusion for 157, `isLeftOut("157")`, which is then removed

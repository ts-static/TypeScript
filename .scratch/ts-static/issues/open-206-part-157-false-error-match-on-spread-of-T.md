# `match` misjudges a spread of a `T`

Status: ready-for-agent
Kind: false-error
Part of: 206, "`match` and tests misjudge which values a `T` can have"
Effect: right programs are errors, and a type can be false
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

If the wrong member isn't tested, the type is false (model 18, ticket 52, at f5479906e8). This prints `{ size: 1n, text: 'x' }`, although the type of the result is `{ text: string; title?: bigint }`:

```ts
type Item = { title: string; size: bigint } | { price: bigint };
type Label = { text: string; title?: bigint } | { size: bigint; text: string | bigint };
const label = <T extends Item>(item: T, text: string) => { const s = { ...item, text }; const v: Label = s; return v; };
console.log(label<{ title: string; size: bigint }>({ title: "a", size: 1 }, "x"));
```

## Cause

Not examined. The value has the type `Omit<T, "x"> & { x: bigint }`, and the constraint of that type isn't split into the members of the constraint of `T`.

## Done when

- [ ] The type of the result of `label` is true. Model 18 finds no false type without its exclusion for 157, `isLeftOut("157")`, which is then removed.
- [ ] All three functions compile, and give the same results
- [ ] Tests cover discriminated and other members, optional properties, and an overwritten property
- [ ] Model 17 finds no difference without its exclusion for 157, `isLeftOut("157")`, which is then removed

# Iterators have state

Status: resolved
Blocked by: none

Spec: `.scratch/ts-static/spec.md`, ADR 0002

## Problem

```ts
const makeCounter = (): () => bigint => {
    const it = [1, 2, 3][Symbol.iterator]();
    return () => match(it.next(), ({ done, value }: { done: true; value: undefined }) => 0, ({ value }) => value);
};
const count = makeCounter();
console.log(count(), count()); // 1n 2n
```

A program can call `[Symbol.iterator]()` itself and gets the iterator of JavaScript, which changes with every `next()`. This contradicts ADR 0002: values never change and have no identity. No false type was found, but a function can hide state, and a native backend would have to keep the identity of iterators.

`for...of`, spreads and patterns need the declarations in `lib.static.d.ts`, but a program doesn't need to call them.

## Answer

Decided by the user on 2026-12-24: `Symbol.iterator` is an error in a program.

Every use of the library's `Symbol` is reported, also `const S = Symbol`, `{ Symbol }` and `typeof Symbol.iterator`. `globalThis.Symbol` doesn't exist. A program can still use the name for its own variables and properties. Iterables of the program's own aren't possible.

`staticSymbolErrors` has the errors, and `staticIteration` shows that loops, spreads and patterns still work. `staticLabelErrors` now uses `filter` instead of an iterator to test a library method of a union.

## Comments

Found on 2026-12-24 while writing the programs in `docs/ts-static/examples`. Ticket 20 mentions iterators whose functions keep their labels, which a program can no longer get.

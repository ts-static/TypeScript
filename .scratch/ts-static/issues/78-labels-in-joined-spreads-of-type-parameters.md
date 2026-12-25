# Labels of functions where spreads of type parameters join

Status: ready-for-agent
Priority: high, before new features
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Matching" and "Generic code", tickets 20 and 75

## Problem

```ts
type OnNumber = (x: bigint) => bigint;
type OnText = (x: string) => string;
const join = <X extends (OnNumber | OnText)[], Y extends (OnNumber | OnText)[]>(x: X, y: Y): [...X, ...Y] => [...x, ...y];
const show = (f: OnNumber | OnText): string => match(f, (g: OnNumber) => `${g(1)}`, (g: OnText) => g("a").toUpperCase());
const numbers: OnNumber[] = [x => x + 1];
const texts: OnText[] = [x => x];
for (const f of join(numbers, texts)) console.log(show(f)); // A1 and A, instead of 2 and A
```

`join(numbers, texts)` has the type `(OnNumber | OnText)[]`, but its functions get no labels, so `match` calls the first one with a text. The type `[...X, ...Y]` has no union until the type arguments are known, so the compiler doesn't see that the result needs labels. `<T>(x: T[], y: T[]): T[]` is right, because the arguments get their labels before the call.

Since ticket 68, `[...X, ...Y]` also has such unions if `X` has optional elements. In array literals whose types are known, the compiler reports error 18199 for a function that would need another label (`checkMovedElements` in `checker/conversionwalker.go`).

Found with ticket 68 on 2026-12-25. Older compilers do the same, from before ticket 66.

## Done when

- [ ] The program prints `2` and `A`, or is an error
- [ ] The same for optional elements, tuples with fixed and rest elements, and functions inside of records
- [ ] Error 18199 in `staticSpreadMovesErrors.ts` is gone or has a reason

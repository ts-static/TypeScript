# Required parameters behind a rest parameter

Status: needs-triage
Priority: high, before new features
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Conversion"

## Problem

```ts
const f: (...r: string[]) => { v: string } = (x: string, y: string) => ({ v: y });
console.log(f("x")); // { v: undefined }

const g: (...r: string[]) => string = (x, y) => y; // `y` gets the type `string`
const s: string = g("x");
console.log(s); // undefined

const h: (x: string, ...r: string[]) => { v: string } = (x: string, y: string) => ({ v: y });
console.log(h("x")); // { v: undefined }
```

TypeScript treats a rest parameter as endlessly many optional ones, and lets required parameters accept them. Its handbook calls this unsound, under "Optional Parameters and Rest Parameters". For a rest parameter with a tuple type it checks the number of arguments, so `(...r: [string] | [string, string]) => …` is already an error.

Found by the review of TypeScript's rules (ticket 53) on 2026-12-25 at 45269b19cb. See also `docs/ts-static/unsound-rules.md`.

## Proposed

Nothing here is decided.

- A parameter that takes its value from the rest parameter of the target must accept `undefined`. Otherwise the conversion is an error.
- A parameter without a type annotation gets the type `string | undefined` there, so `g` is an error where it returns `y`
- Simpler alternative: only a function with a rest parameter converts to a type with one. It gives up `(x?: string) => …` for `(...r: string[]) => …`, and callbacks that ignore the arguments.
- The rule is in `compareSignaturesRelated` in `checker/relater.go`. The type of parameters without an annotation comes from the contextual signature.

## Done when

- [ ] The three programs are errors
- [ ] A function with fewer, optional or rest parameters still converts, with printed output
- [ ] Rest parameters with a tuple type and with a type parameter `T extends string[]` are covered

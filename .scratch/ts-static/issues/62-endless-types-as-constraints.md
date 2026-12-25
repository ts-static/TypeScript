# Constraints with ever larger types

Status: needs-triage
Priority: high, before new features
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "What the compiler has to do"

## Problem

```ts
type N<T> = { v: T; n?: N<T[]> };
type M<T> = { v: T extends string[][][][][] ? bigint : T; n?: M<T[]> };
const f = <T extends M<string>>(t: T): bigint | undefined => t.n?.n?.n?.n?.n?.v;
const a: N<string> = { v: "a", n: { v: ["a"], n: { v: [["a"]], n: { v: [[["a"]]], n: { v: [[[["a"]]]], n: { v: [[[[["a"]]]]] } } } } } };
const r: bigint | undefined = f(a);
console.log(r); // [ [ [ [Array] ] ] ]
```

TypeScript stops comparing two types that grow endlessly and accepts them. A conversion from `N<string>` to `M<string>` therefore reports error 18200. Whether a type argument satisfies a constraint isn't a conversion, so nothing is reported.

Found by the review of TypeScript's rules (ticket 53) on 2026-12-25 at 45269b19cb. See also `docs/ts-static/unsound-rules.md`.

## Proposed

Nothing here is decided.

- Report error 18200 for a type argument in this case, inferred or written, also for type aliases and `infer U extends …`
- Then look for other comparisons of types that aren't conversions. The condition of a conditional type is one: a wrong answer only chooses another type, but it can differ from the answer in generic code.

## Done when

- [ ] The program is an error, also with a written type argument
- [ ] A recursive type that doesn't grow still satisfies a constraint
- [ ] Each other use of the comparison is covered by a test, or by a sentence that says why it can't give a false type

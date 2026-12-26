# Constraints with ever larger types

Status: resolved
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

A second program, found on 2026-12-25. TypeScript works out once how a type depends on its parameter, and ignores the nested uses of the type itself. So `P<"x">` satisfies the constraint `P<string>`, although the conversion is an error:

```ts
type P<T> = { a: T; n?: P<(x: T) => string> };
const f = <T extends P<string>>(t: T): string => { const n = t.n; return n === undefined ? "none" : n.a("y"); };
const p: P<"x"> = { a: "x", n: { a: (x: "x"): string => x } };
console.log(f(p)); // y, from a function whose parameter has the type "x"
```

## Design

**Decided** by the user on 2026-12-25:

- Two endlessly growing types are compared by their declarations. To show that `O<S>` fits `N<T>` for all `S` and `T`, collect what their bodies require of `S` and `T`, such as `S ≤ T`. A nested pair `O<S[]>`, `N<T[]>` has to meet the same requirements with `S[]` and `T[]`, which can add new ones. Repeat until nothing changes. A type argument then satisfies the constraint if its own arguments meet the requirements.
- This also replaces the rule that ignores the nested uses, as in the second program
- An error where this can't decide, such as for conditional types, `T["x"]`, mapped types over the keys of a type parameter, and too many requirements. It has its own text, as nothing is converted. It applies to inferred and written type arguments, also of type aliases and in `infer U extends …`.
- Conversions between such types stay error 18200, see ticket 71
- Rejected: ban all types that grow

A throwaway model with records, arrays and functions compared 120,000 random pairs with unrolling the types 9 levels deep, and found no difference. It has no unions. Ignoring the nested uses, as TypeScript does, gave a false type at once.

Also to do:

- Look for other comparisons of types that aren't conversions. The condition of a conditional type is one: a wrong answer only chooses another type, but it can differ from the answer in generic code.

## Done when

- [x] Both programs are errors, also with a written type argument
- [x] `N<"a">` and `{ v: T; w: string; n?: … }` satisfy the constraint `N<string>`, with printed output
- [x] The comparison is tested with random types, including unions
- [x] A recursive type that doesn't grow still satisfies a constraint
- [x] Each other use of the comparison is covered by a test, or by a sentence that says why it can't give a false type

## Comments

Done on 2026-12-25, see `checker/staticproofs.go`. The cause was wider than the title says, because TypeScript took three kinds of types to be related without looking further. All of them compiled with a false type, also without ever larger types:

- Types that contain themselves with other type arguments, as `Swap<A, B>` does in `n?: Swap<B, A>`, and two types that use each other. The variance of the type parameters ignored the nested use.
- Types that end, but contain more than three levels of the same declaration, as a recursive conditional type gives

So the comparison itself is changed, not only the check of constraints. Its other uses:

- Conversions had their own check before, and keep it. Some report error 2322 now instead of 18199 or 18200.
- Constraints of `infer U extends …`, of type aliases, of defaults, and between two generic functions: tested in `staticConstraintsRecursiveErrors.ts`
- The condition of a conditional type: if the comparison finds no end, the condition is false. That only chooses a type, and a value is then checked against it. In generic code, such a condition counts as undecided.
- `===` has its own comparison (`equality.go`). TypeScript's `comparableRelation` is unchanged, as it only decides about errors.

Model 14 compares the compiler with types that are written out. About 3 % of its pairs stay undecided, with error 18267 or 2589. See ticket 73 for the latter.

# Values, conversions and unions in ts-static

This defines what a value of each type is, when properties are dropped, and why types stay true. `GLOSSARY.md` defines the terms, and ADR 0004 gives the reasons. The rules describe behaviour: emitted JavaScript may do less work when the difference can't be observed.

The rules cover literals, records, arrays, functions and unions. Tuples behave like records with numbered properties, and a dictionary type (`{ [key: string]: T }`) like a record that declares every key as optional.

## The idea

A value of a union type is a set of **views**. Each view is an ordinary value of one member, and all of them come from the same original value.

```ts
const a: { x: 1; y: 2; z: 3 } = { x: 1, y: 2, z: 3 };
const b: { x: 1 } | { y: 2 } = a;
const c: { x: 1; y?: "s" } | { y: 2; x?: "t" } = b;
if (c.y === 2) {
    c.x; // undefined
}
```

| Value | Views |
| --- | --- |
| `a` | `{ x: 1, y: 2, z: 3 }` |
| `b` | `{ x: 1 }` and `{ y: 2 }` |
| `c` | `{ x: 1 }` as the first member, `{ y: 2 }` as the second |
| `c` after `c.y === 2` | `{ y: 2 }` |

- `z` is dropped when `a` becomes `b`, because no member declares it.
- `x` and `y` both survive in `b`, but in separate views.
- The test on `c.y` keeps only the view that passes it. That view never had an `x`, so `c.x` is `undefined`.
- Testing `c.x === 1` instead also succeeds, and leaves `{ x: 1 }`.

## Types and values

```
P ::= literal | string | double | … | { p: T, q?: T } | T[] | (T) => T     plain types
T ::= P₁ | … | Pₙ                                                          n ≥ 1

u ::= literal | { p = v, … } | [v, …] | function                           plain values
v ::= { P₁ ▷ u₁, …, Pₖ ▷ uₖ }                                              k ≥ 1, distinct Pᵢ
```

`P ▷ u` is a view: the plain value `u` seen as the member `P`. A value of a plain type has exactly one view, and is written as just `u`.

**Coherence**, `u ~ u'`, says that two plain values can be views of one original:

- literals: they are equal
- records: every property present in both is coherent
- arrays: the lengths are equal, and elements at the same index are coherent
- functions: both wrap the same original function
- values of different kinds are never coherent

Two values are coherent when all their views are. A property that is present in one record and absent from the other is not a conflict.

**Typing**:

- `u : { … }` when every required property is present, every present property is declared, and each has its declared type. A plain record has no undeclared properties.
- `u : T[]` when every element has type `T`.
- `v : P₁ | … | Pₙ` when `v` has at least one view, each view is `Pᵢ ▷ u` with `u : Pᵢ`, and all views are coherent.

## Joining

`u ⊔ u'` combines two coherent values. Literals stay as they are, records take the properties of both and join those they share, and arrays join element by element. For values with views, `v ⊔ v'` has the views of both, and joins two views of the same member.

A joined function calls the original once, with the join of the converted arguments, so side effects happen once.

## Conversion

`S ≤ T` means that `S` converts to `T`. The conversion is written `⟨S ⇒ T⟩`.

| Conversion | Allowed when | Result |
| --- | --- | --- |
| literal to itself or its base type | always | the same value |
| record `A` to record `B` | each required property of `B` is required in `A`, and each property declared by both satisfies `A.p ≤ B.p` | the properties that `B` declares, each converted |
| `S[]` to `T[]` | `S ≤ T` | each element converted |
| `(S₁) => S₂` to `(T₁) => T₂` | `T₁ ≤ S₁` and `S₂ ≤ T₂` | a function that converts its argument, calls the original and converts its result |
| `P₁ \| … \| Pₙ` to `Q₁ \| … \| Qₘ` | every `Pᵢ` converts to at least one `Qⱼ` | for each view `Pᵢ ▷ u` and **every** `Qⱼ` with `Pᵢ ≤ Qⱼ`, the view `Qⱼ ▷ ⟨Pᵢ ⇒ Qⱼ⟩ u`; views of the same `Qⱼ` are joined |

Notes:

- An optional property of `B` that `A` doesn't declare is absent from the result, whatever the original value contained.
- A record whose property has a union of literals, such as `{ kind: "a" | "b" }`, is first split into one record type per literal. This is what TypeScript does for discriminated unions.
- After a conversion to a union, if `Qⱼ ≤ Qₖ` then the view of `Qₖ` also contains `⟨Qⱼ ⇒ Qₖ⟩` of the view of `Qⱼ`. This is repeated until nothing changes, and makes converting a value to its own type change nothing.
- `≤` is not transitive, and doesn't need to be. `{ x: 1, y: 2 }` converts to `{ x: 1 }`, and that to `{ x: 1; y?: "s" }`, but not the first to the last. Going through `{ x: 1 }` really drops `y`.

No conversion to a union is ambiguous: a value that matches several members gets a view of each. In particular, these are allowed:

- `{ x, y }` to `{ x } | { y }`
- `Dog` to `Dog | Animal`, where the view as `Dog` keeps everything
- `[]` to `string[] | number[]`

## Using a union value

**Reading** a property that every member declares gives the join of that property over the views that have it, or `undefined` if none has. So `c.y` is `2` above. Its type is the union of the members' property types.

**Kind tests** look at the value that was read. Each branch keeps the views that agree with the outcome, and drops the others with all their properties.

**Everything else** treats the views together:

- Calling a union of functions calls the original function once.
- Spreading spreads each view, and the results are the views of the new object.
- `===` is true when both sides have the same members among their views, and equal values in each. Equal values therefore behave the same.
- Printing, which takes `unknown`, shows the join of all views: `c` prints as `{ x: 1, y: 2 }`.

## Why types stay true

**Conversions preserve coherence.** If `u ~ u'`, then `⟨S ⇒ T⟩ u ~ ⟨S' ⇒ T'⟩ u'`. Conversions only drop properties and wrap functions. They never change a literal, the length of an array or the original function.

**Joins preserve types.** If `u : P`, `u' : P` and `u ~ u'`, then `u ⊔ u' : P`. Required properties are present in both, and any other property comes from a value that already had the right type for it.

**Conversions are sound.** If `v : S` and `S ≤ T`, then `⟨S ⇒ T⟩ v : T`. Each view converts to at least one member, so the result has a view. The views have the right types by induction and by the join rule, and they are coherent by the first rule.

**Reads are sound.** The property values read from the views are coherent, and each has the type declared by its own member. If no view has the property, every member with a view declares it as optional.

**Narrowing is sound, and never leaves a value without views.** Suppose a test on `v.p` gives some outcome for the value `w` that was read.

- If `w` is present, it came from a view that has `p`. That view agrees with the outcome.
- If `w` is `undefined` because no view has `p`, every view agrees.

So at least one view remains. The compiler removes a member only if no value of that member could give the outcome, so it never removes the member of a remaining view.

These are proof sketches, not a mechanised proof. A throwaway random model of literals, records, arrays and unions found no counterexample in about 1.3 million conversions and 3.3 million tests on properties. It did not execute function calls, which rest on the argument above alone.

## When one view is enough

Two plain types are **exclusive** when no two coherent values can have them:

- they are of different kinds, or are different literals
- they are records that both require some property `p`, and every member of one type of `p` is exclusive with every member of the other

A value never has views of two exclusive members. So a union whose members are pairwise exclusive, such as `T | undefined` with `T` a record or a union discriminated by a required `kind`, needs no representation beyond an ordinary JavaScript value.

`{ x: 1; y?: "s" } | { y: 2; x?: "t" }` is not exclusive, because `y` is optional in the first member. Its values may need more than one object at runtime.

## Consequences for the compiler

- **Destructuring forgets which view a property came from.** TypeScript narrows `x` after a test on `y` in `const { x, y } = c`, but `x` was read before the test and is `1`. This narrowing is sound only when the members are exclusive. The same applies to parameters typed by a union of tuples.
- **Narrowing needs emitted code** where a union isn't exclusive, because the narrowed value has fewer views.
- **Open: generic code.** In a function that returns `T | { y: 2 }`, the compiler can't see whether `T` is exclusive with `{ y: 2 }`. The representation has to work without knowing.
- **Open: `in`.** `"x" in v` could keep the views that have an `x`, which would make `{ x } | { y }` usable. It isn't part of v1.

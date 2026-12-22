# Values, conversions and unions in ts-static

This defines what a value of each type is, when properties are dropped, and why types stay true. `GLOSSARY.md` defines the terms, and ADRs 0004 to 0006 give the reasons. The rules describe behaviour: emitted JavaScript may do less work when the difference can't be observed.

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

`P ▷ u` is a view: the plain value `u` seen as the member `P`. A function's view records its current type, which is the type it was last converted to. For data, `P` only explains the rules, because the contents show which members a value fits. A value of a plain type has exactly one view, and is written as just `u`.

**Coherence**, `u ~ u'`, says that two plain values can be views of one original:

- literals: they are equal
- records: every property present in both is coherent
- arrays: the lengths are equal, and elements at the same index are coherent
- functions: both wrap the same original function
- values of different kinds are never coherent

Two values are coherent when all their views are. A property that is present in one record and missing or `undefined` in the other is not a conflict.

**Typing**:

- `u : { … }` when every required property is present, every present property is declared, and each has its declared type. A plain record has no undeclared properties.
- `u : T[]` when every element has type `T`.
- `v : P₁ | … | Pₙ` when `v` has at least one view, each view is `Pᵢ ▷ u` with `u : Pᵢ`, and all views are coherent.

**Fit**, `v fits T`, means that every view of `v` fits a member of `T`. For a plain value and a plain type:

- a literal fits itself and its base type
- a record fits a record type when each declared property is present and fits, or is optional and missing. Undeclared properties don't matter. A missing property and one set to `undefined` are the same.
- an array fits `T[]` when each element fits `T`, and a tuple type when the length also agrees
- a function fits `Q` when its current type converts to `Q`. The compiler knows both types, so it decides this at compile time.

## Joining

`u ⊔ u'` combines two coherent values. Literals stay as they are, records take the properties of both and join those they share, where a value wins over `undefined`, and arrays join element by element. For values with views, `v ⊔ v'` has the views of both, and joins two views of the same member.

A joined function calls the original once, with the join of the converted arguments, so side effects happen once.

## Conversion

`S ≤ T` means that `S` converts to `T`. The conversion is written `⟨S ⇒ T⟩`.

| Conversion | Allowed when | Result |
| --- | --- | --- |
| literal to itself or its base type | always | the same value |
| record `A` to record `B` | each required property of `B` is required in `A`, and each property declared by both satisfies `A.p ≤ B.p` | the properties that `B` declares, each converted |
| `S[]` to `T[]` | `S ≤ T` | each element converted |
| `(S₁) => S₂` to `(T₁) => T₂` | `T₁ ≤ S₁` and `S₂ ≤ T₂` | a function that converts its argument, calls the original and converts its result |
| `P₁ \| … \| Pₙ` to `Q₁ \| … \| Qₘ` | every `Pᵢ` converts to at least one `Qⱼ` | for each view `u` and **every** `Qⱼ` that `u` fits, the view `Qⱼ ▷ u'`, where `u'` is `u` converted to `Qⱼ`; views of the same `Qⱼ` are joined, then only the largest views of data are kept |

Notes:

- An optional property of `B` that `A` doesn't declare is absent from the result, whatever the original value contained.
- A record whose property has a union of literals, such as `{ kind: "a" | "b" }`, is first split into one record type per literal. This is what TypeScript does for discriminated unions.
- A view of data is dropped when another view contains everything in it, because it adds nothing. So `{ x: 1, y: 2 }` as `{ x: 1; y: 2 } | { x: 1 }` has one view. Functions keep every view: `() => { x: 1 }` and `() => { x: 1; y?: "s" }` each convert to the other, so neither is the largest.
- The table decides at compile time whether a conversion is allowed. Contents then decide which members the value fits, which can be more than the source type shows: a `{ x: bigint }` that holds `{ x: 1 }` also fits `{ x: 1 }`.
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
- `===` is true when both sides have equal views. Equal values therefore behave the same.
- Printing shows the join of all views: `c` prints as `{ x: 1, y: 2 }`.

## Overloaded functions

An overloaded function has several types at once. A union value has at least one view, while a value of type `F₁ & … & Fₙ` has all of the types `F₁, …, Fₙ`.

```ts
const isDefined: ((x: undefined) => false) & ((x: string) => true) = x => x !== undefined;
```

The parameter types must be pairwise exclusive, as defined below. So an argument of a plain type fits at most one signature, their order doesn't matter, and one JavaScript function is enough. For several parameters, one position has to be exclusive.

- **Creating:** a function has type `F₁ & … & Fₙ` when its body is right for each `Fᵢ`. At every `return`, the result must convert to the result type of every signature whose parameters are still possible there.
- **Calling** with an argument of type `P₁ | … | Pₘ`: each `Pⱼ` must convert to the parameter of some signature. The type of the call is the union of the results of those signatures.
- **Converting:** `S ≤ F₁ & F₂` when `S ≤ F₁` and `S ≤ F₂`. `F₁ & F₂ ≤ T` when `F₁ ≤ T` or `F₂ ≤ T`, and also when `T` accepts a union whose members the signatures accept one by one.
- **Narrowing:** after a test on the result of `f(v)`, a member `Pⱼ` of `v` is removed when the result of its signature can't give that outcome.

**Narrowing is sound.** The value that was passed belongs to a member whose signature produced the result, so that member is never removed. Unlike a predicate `x is T`, the type says separately what each outcome proves: `((x: undefined) => false) & ((x: string) => boolean)` proves `string` when true and nothing when false.

`(x: string) => x === "a"` can't have the type `((x: "a") => true) & ((x: string) => false)`: `"a"` is also a `string`, so the two aren't exclusive, and the second signature is false.

## Matching

`match(v, h₁, …, hₙ)` tries the parameter types `Q₁, …, Qₙ` in order. The first one that any view of `v` fits is chosen, and its handler receives the views that fit, converted to `Qᵢ` and joined if `Qᵢ` is a plain type.

- When `Qᵢ` isn't chosen, every member `P` with `P ≤ Qᵢ` is ruled out for the later handlers. A member that fits only for some contents stays: after `{ x: 1 }`, a `{ x: bigint }` is still possible.
- A value that is not matched is unchanged, so the later handlers see it whole.
- Every member must be ruled out by the last handler, or be taken by one without a type annotation.
- A handler that no remaining member could fit is an error. `(() => string) | ((name: string) => string)` must be matched with `() => string` first, because a function with fewer parameters also fits the other type.

**Matching is sound.** A chosen view fits `Qᵢ`, so converting it gives a value of type `Qᵢ`. If no view fits `Qᵢ`, no view belongs to a member `P ≤ Qᵢ`, so the value has the type that remains.

## Generic code

A generic function behaves as if its type arguments were written out. Its body is checked once, for every `T`, so this is an error, although it would be fine for `T = string`:

```ts
const f = <T>(v: T): T => match(v, (s: string) => "x", rest => rest); // false for T = "a"
```

Tests on contents work the same for every `T`. Other tests, on functions or on `T` itself, may need several versions of the function. Types that give the same answers share one:

```ts
const show = <T>(v: T): string => match(v, (s: string) => s, (f: () => string) => f(), rest => "other");
const nest = <T>(v: T, n: bigint): string => n === 0 ? show(v) : nest({ inner: v }, divide(n, 2));
```

`nest` uses the types `T`, `{ inner: T }`, `{ inner: { inner: T } }` and so on. All but the first are records, for which `show` behaves the same, so two versions are enough. This function has no such limit, and is an error:

```ts
const count = <T>(j: Json, n: bigint): bigint =>
    match(j, (x: T) => n, rest => count<{ inner: T }>(rest, n + 1));
```

Each call tests `j` against a deeper type, and some `Json` value tells any two of them apart. How often it calls itself depends on `j`, which is only known at runtime.

## Why types stay true

**Conversions preserve coherence.** If `u ~ u'`, then `⟨S ⇒ T⟩ u ~ ⟨S' ⇒ T'⟩ u'`. Conversions only drop properties and wrap functions. They never change a literal, the length of an array or the original function.

**Joins preserve types.** If `u : P`, `u' : P` and `u ~ u'`, then `u ⊔ u' : P`. Required properties are present in both, and any other property comes from a value that already had the right type for it.

**Conversions are sound.** If `v : S` and `S ≤ T`, then `⟨S ⇒ T⟩ v : T`. Each view converts to at least one member, so the result has a view. The views have the right types by induction and by the join rule, and they are coherent by the first rule.

**Reads are sound.** The property values read from the views are coherent, and each has the type declared by its own member. If no view has the property, every member with a view declares it as optional.

**Narrowing is sound, and never leaves a value without views.** Suppose a test on `v.p` gives some outcome for the value `w` that was read.

- If `w` is present, it came from a view that has `p`. That view agrees with the outcome.
- If `w` is `undefined` because no view has `p`, every view agrees.

So at least one view remains. The compiler removes a member only if no value of that member could give the outcome, so it never removes the member of a remaining view.

These are proof sketches, not a mechanised proof. A throwaway random model of literals, records, arrays and unions found no counterexample in about 1.3 million conversions and 3.3 million tests on properties. A second model covers functions with labels, matching, and the rule on missing properties. It calls the functions, and found none in 1.2 million conversions and 1.3 million matches. Functions joined from several views are included, but only with deterministic bodies: calling the original once, and with it the order of side effects, rests on the argument above. The models are in `.scratch/ts-static/models/`.

## When one view is enough

Two plain types are **exclusive** when no two coherent values can have them:

- they are of different kinds, or are different literals
- they are records that both require some property `p`, and every member of one type of `p` is exclusive with every member of the other

A value never has views of two exclusive members. So a union whose members are pairwise exclusive, such as `T | undefined` with `T` a record or a union discriminated by a required `kind`, needs no representation beyond an ordinary JavaScript value. Two function types are never exclusive.

`{ x: 1; y?: "s" } | { y: 2; x?: "t" }` is not exclusive, because `y` is optional in the first member. Its values may need more than one object at runtime.

## Consequences for the compiler

- **Destructuring forgets which view a property came from.** TypeScript narrows `x` after a test on `y` in `const { x, y } = c`, but `x` was read before the test and is `1`. This narrowing is sound only when the members are exclusive. The same applies to parameters typed by a union of tuples.
- **Narrowing needs emitted code** where a union isn't exclusive, because the narrowed value has fewer views.
- **One object can hold several views.** It has the properties of all of them, plus a hidden list of the views, so reads need no extra code.
- **Labels go on a wrapper**, because the same function can be in several unions.

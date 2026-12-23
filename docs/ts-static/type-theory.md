# Values, conversions and unions in ts-static

This defines what a value of each type is, when properties are dropped, and why types stay true. `GLOSSARY.md` defines the terms, and ADRs 0004 to 0008 give the reasons. The rules describe behaviour: emitted JavaScript may do less work when the difference can't be observed.

The rules cover literals, records, arrays, functions, nominal types and unions. Tuples behave like records with numbered properties, and a dictionary type (`{ [key: string]: T }`) like a record that declares every key as optional.

## The idea

A value of a union type belongs to exactly **one** member, and has exactly the properties of that member. The member is chosen when the value is converted to the union: it is the first one that the value's type converts to.

```ts
const a: { x: 1; y: 2; z: 3 } = { x: 1, y: 2, z: 3 };
const b: { x: 1 } | { y: 2 } = a; // { x: 1 }
const c: { x: 1; y?: "s" } | { y: 2; x?: "t" } = b; // { x: 1 }
if (c.y === 2) {
    // Not reached.
}
```

So a union value is an ordinary JavaScript value, and narrowing works as in TypeScript, also for variables from one destructuring.

The order of the members only matters for a value that fits several of them. For a union whose members are exclusive, such as one discriminated by a `kind`, it never does.

## Types and values

```
P ::= literal | N | { p: T, q?: T } | T[] | (T) => T                       plain types
N ::= string | double | … | Error | class                                  nominal types
T ::= P₁ | … | Pₙ                                                          n ≥ 1, in this order

v ::= literal | N { p = v, … } | { p = v, … } | [v, …] | function          values
```

A function has a **current type**, which is the type it was last converted to.

**Typing**:

- `v : { … }` when every required property is present, every present property is declared, and each has its declared type. A record has no undeclared properties.
- `v : T[]` when every element has type `T`.
- `v : N` when `v` was created as an `N`. Its members don't matter, so two classes with the same members have no value in common.
- a function has a function type when that is its current type.
- `v : P₁ | … | Pₙ` when `v : Pᵢ` for some `i`. We say that `v` belongs to `Pᵢ`.

A value can belong to several members, for example `{ x: 1 }` to both members of `{ x: 1 } | { x: bigint }`. That does no harm, because it has the right type for each of them.

**Fit**, `v fits T`, means that `v` could be converted to a member of `T`, going by its contents:

- a literal fits itself and its base type. The `bigint` `3` doesn't fit `double`: it converts to one, but as another value, `3.0`. No literal fits `decimal`, for the same reason.
- a record fits a record type when each declared property is present and fits, or is optional and missing. Undeclared properties don't matter. A missing property and one set to `undefined` are the same.
- an array fits `T[]` when each element fits `T`, and a tuple type when the length also agrees
- a value fits a nominal type `N` when it was created as an `N`. JavaScript can see this.
- a function fits `Q` when its current type converts to `Q`. The compiler knows both types, so it decides this at compile time.

## Conversion

`S ≤ T` means that `S` converts to `T`.

| Conversion | Allowed when | Result |
| --- | --- | --- |
| literal to itself or its base type | always | the same value |
| `bigint` literal to `double`, or to a `double` literal | `double` has exactly this value | the `double` with this value |
| `bigint` or `double` literal to `decimal` | always | the `decimal` with exactly the number that was written |
| nominal type to itself | always | the same value |
| record `A` to record `B` | each required property of `B` is required in `A`, and each property declared by both satisfies `A.p ≤ B.p` | the properties that `B` declares, each converted |
| `S[]` to `T[]` | `S ≤ T` | each element converted |
| `(S₁) => S₂` to `(T₁) => T₂` | `T₁ ≤ S₁` and `S₂ ≤ T₂` | a function that converts its argument, calls the original and converts its result |
| `P₁ \| … \| Pₙ` to `Q₁ \| … \| Qₘ` | every `Pᵢ` converts to at least one `Qⱼ` | for the first `Pᵢ` that the value belongs to, the value converted to the first `Qⱼ` with `Pᵢ ≤ Qⱼ` |

Notes:

- `3` is a `bigint` and `3.0` a `double`. In JavaScript they are different values, `3n` and `3`, so the conversion changes the value. It goes in one direction only, and `===` between a `bigint` literal and a `double` converts the literal.
- The type of a `double` literal remembers the number that was written, although the value is rounded: `0.10000000000000000001` has the same value as `0.1`, but converts to another `decimal`. Two such types have the same values, so they convert to each other. In a union of them, the value belongs to the first one.
- A nominal type converts to no structural type, not even `{}`, and none converts to it.
- An optional property of `B` that `A` doesn't declare is absent from the result. It can't be present in the value, because a value has only declared properties.
- A record whose property has a union of literals, such as `{ kind: "a" | "b" }`, is split into one record type per literal if no member takes it whole. This is what TypeScript does for discriminated unions. So `{ kind: "a" } | { kind: "a" | "b"; x: double }` is allowed, and a value of the second type stays whole.
- An optional property is split in the same way, and that it is missing is a part of its own, different from `undefined`. So `{ y?: true }` doesn't convert to `{ y: true } | { x: null; y?: string }`, because no member takes `{}`.
- The compiler chooses `Qⱼ` for each `Pᵢ` from the types alone. At runtime only the member of the source has to be found, and only if it makes a difference.
- `Qⱼ` is the first member that the source converts to **where the conversion is written**, before any type argument is filled in. No type converts to a type parameter `T` except `T` itself, so a `Dog` returned as `T | Dog` stays a `Dog`, also for `T extends Animal`. See "Members that lose their own values".
- `≤` is not transitive, and doesn't need to be. `{ x: 1, y: 2 }` converts to `{ x: 1 }`, and that to `{ x: 1; y?: "s" }`, but not the first to the last. Going through `{ x: 1 }` really drops `y`.

## Members that lose their own values

A written union is an error when a later member converts to an earlier one, unless both are primitive and the value stays the same:

| Union | |
| --- | --- |
| `Dog \| Animal` | allowed |
| `Animal \| Dog` | error, because every `Dog` would become an `Animal` |
| `{ x: 1 } \| { y: 2 }` | allowed |
| `3 \| double`, `double \| bigint` | allowed. In the second, the literal `3` becomes a `double`, and a value of type `bigint` stays one. |
| `double \| 3` | error, because `3` would become a `double` |
| `decimal \| 3`, `decimal \| 1.5` | error, because the literal would become a `decimal` |
| `(() => string) \| ((name: string) => string)` | allowed, but not in the other order |
| `{ x: 1; y?: string } \| { x: 1; z?: string }` | error in either order, because each converts to the other |

So **a value whose type is a member of the union always stays whole**: no earlier member could take it. Two properties follow for unions that are allowed:

- Adding a member at the end never changes the result of a conversion that was possible before.
- Converting a union to a longer one that starts with the same members leaves every value unchanged.

It isn't enough to report members that no value can reach. In `{ x: 1; y?: string } | { x: 1; z: 2 }` the second can be reached by a value whose `y` isn't a string, but a plain `{ x: 1, z: 2 }` would become the first and lose `z`.

A union that nobody wrote is reduced instead: `[animal, dog]` has the type `Animal[]`.

A union that depends on a type parameter is only checked where it is declared. With `type OrDog<T> = T | Dog`, the type `OrDog<Animal>` is `Animal | Dog`. It is neither an error nor reduced to `Animal`: a generic function can return a whole `Dog` as `T | Dog`, and a reduced type would hide that it has a `bark`. A `Dog` that is converted directly to `OrDog<Animal>` becomes an `Animal`, because that is the first member it converts to there.

## Using a union value

- **Reading** a property gives the property of the value, or `undefined`. Its type is the union of the members' property types.
- **Comparisons** test what was read. In each branch, the compiler removes the members that no value with this outcome can belong to.
- **Calling** a union of functions first converts it to the single function type that TypeScript computes for the call. It takes the intersection of the parameters and returns the union of the results.
- **`===`** compares contents.

## Overloaded functions

An overloaded function has several types at once. A union value belongs to one of the members, while a value of type `F₁ & … & Fₙ` has all of the types `F₁, …, Fₙ`.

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

`match(v, h₁, …, hₙ)` tries the parameter types `Q₁, …, Qₙ` in order. The first one that `v` fits is chosen, and its handler receives `v` converted to `Qᵢ`.

- If `Qᵢ` is a union, `v` becomes the first member that its type converts to, as in a conversion. If its type converts to none, `v` becomes the first member that it fits. For `{ x: string } | { x: string | double; y: double }`, a `{ x: string | double; y: double }` stays whole, but the value `{ x: "a", y: 1.0 }` of type `{ x: string | double; y: string | double }` becomes `{ x: "a" }`.
- When `Qᵢ` isn't chosen, every member `P` whose values all fit `Qᵢ` is ruled out for the later handlers. That includes every `P ≤ Qᵢ`, except where the conversion turns a literal into a `double` or `decimal`. A literal is converted where it is written, and `match` only sees the value, so widening `3 | string` to `bigint | string` never changes which handler is chosen.
- A member that fits only for some contents stays: after `{ x: 1 }`, a `{ x: bigint }` is still possible. If a single property or element decides, or the length of an array, the member is reduced to the values that are left. After `{ kind: "a" }`, a `{ kind: "a" | "b"; x: double }` is a `{ kind: "b"; x: double }`, and after `[]`, a `T[]` is a `[T, ...T[]]`. So the handlers can cover such a member one by one.
- A pattern without a type annotation, such as `({ radius }) => …`, takes the records among the remaining members that declare all of its properties.
- A value that is not matched is unchanged, so the later handlers see it whole.
- Every member must be ruled out by the last handler, or be taken by one without a type annotation.
- A handler that no remaining member could fit is an error. `(() => string) | ((name: string) => string)` must be matched with `() => string` first, because a function with fewer parameters also fits the other type.

**Matching is sound.** A value that fits `Qᵢ` converts to a value of type `Qᵢ`. A value that doesn't fit `Qᵢ` can't belong to a member whose values all fit it, so it has the type that remains.

## Generic code

A generic function behaves as if its type arguments were written out, except that a conversion in its body chooses the member of a union before they are filled in. Its body is checked once, for every `T`, so this is an error, although it would be fine for `T = string`:

```ts
const f = <T>(v: T): T => match(v, (s: string) => "x", rest => rest); // false for T = "a"
```

A type argument must satisfy its constraint without turning a literal into a `double` or `decimal`, because the body uses the value as it is. So `3` is no type argument for `T extends double`: in `f(3)`, `T` is `double` and the argument is converted. For the same reason, an array doesn't satisfy `T extends { length: bigint }`, as its `length` is a plain number in JavaScript.

A spread of a `T` keeps the properties of `T` that aren't replaced: for `v: T`, `{ ...v, y: 2.0 }` has type `Omit<T, "y"> & { y: double }`. The constraint has to prove that `T` is a record, as `T extends { x: 1 }` does, because the spread of a string or an array is neither. Nothing can stand before `...v`, and what follows must always be present. Otherwise the type would have to say which properties `T` doesn't have.

A `T extends { x: 1 }` doesn't convert to `{ x: 1; y?: string }`, because the type argument can declare `y` with another type.

If only a constraint describes a function, it may expect fewer properties than the constraint says. For `v: T` with `T extends { f: (a: X) => string }`, the argument of `v.f(o)` is first converted to `X`, and then to what the function in the type argument expects.

Tests on contents work the same for every `T`. The later handlers then receive the values of `T` that don't fit `Q`, which is the type `Unmatched<T, Q>`:

```ts
const known = <T>(v: T) => match(v, (n: null) => "none", rest => rest); // "none" | Unmatched<T, null>
const all = <T extends double | string>(v: T) => match(v, (s: string) => "s", (d: double) => "d");
```

- `Unmatched<T, Q>` converts to `T`, and to what the constraint of `T` leaves: `Unmatched<T, string>` to `double` in `all`. So the handlers of `all` cover every value.
- No type `P` whose values all fit `Q` fits it, so a second handler for `P` is never reached
- When `T` is filled in, every member whose values all fit `Q` is removed. `known` returns `"none" | X` for an `X | null`. If a function in the remaining members would get another label without the removed ones, all members stay, because `known` passes the value on as it is.
- A value of type `T` can have properties that the constraint doesn't declare. A `T extends { x: 1 }` therefore fits `{ x: 1; y?: string }` only for some contents. If a value could belong to several members of the constraint, as for `T extends { x: string } | { y: double }`, it becomes the first member of `Q` that it fits.
- It isn't `Exclude<T, Q>`, which goes by TypeScript's assignability: a `string` is assignable to `{}`, but doesn't fit it.

Other tests, on functions or on `T` itself, may need several versions of the function. So may a conversion such as `T | { x: 1; y: 2 }` to `T | { x: 1 }`, where a value that belongs to `T` stays whole, and one that gives a function of type `T` a label. Types that give the same answers share one:

```ts
const show = <T>(v: T): string => match(v, (s: string) => s, (f: () => string) => f(), rest => "other");
const nest = <T>(v: T, n: bigint): string => n === 0 ? show(v) : nest({ inner: v }, divide(n, 2));
```

`nest` uses the types `T`, `{ inner: T }`, `{ inner: { inner: T } }` and so on. All but the first are records, for which `show` behaves the same, so two versions are enough. To find this out, the compiler leaves `T` open in `{ inner: T }`: no answer depends on it, so one version is right for all deeper types. This function has no such limit, and is an error:

```ts
const count = <T>(j: Json, n: bigint): bigint =>
    match(j, (x: T) => n, rest => count<{ inner: T }>(rest, n + 1));
```

Each call tests `j` against a deeper type, and some `Json` value tells any two of them apart. How often it calls itself depends on `j`, which is only known at runtime. The compiler reports it when a function needs more than 50 versions of this kind.

## Why types stay true

**Conversions are sound.** If `v : S` and `S ≤ T`, then the result has type `T`. The value belongs to some `Pᵢ`, which converts to at least one `Qⱼ`. Converting to a plain type gives exactly its declared properties, each with the right type by induction.

**Reads are sound.** The value belongs to one member, so the property has the type that this member declares, or is missing where it is optional.

**Narrowing is sound**, also for other variables. A test never removes the member that the value belongs to, because that member has a value with this outcome: the value itself. In `const { x, y } = c`, both variables come from the same member, so a test on `y` may narrow `x`. The same applies to parameters typed by a union of tuples.

These are proof sketches, not a mechanised proof. A throwaway random model with literals, records, arrays, functions and unions found no false type in 590,000 conversions and 4.3 million tests on destructured variables. The models are in `.scratch/ts-static/models/`.

## Exclusive members

Two plain types are **exclusive** when no value belongs to both:

- they are of different kinds, such as two nominal types, or are different literals
- they are records, and one requires a property `p` that the other doesn't declare, or declares with a type whose members are all exclusive with those of its own

Two function types are never exclusive for JavaScript, because it can't see their types.

## Consequences for the compiler

- **Unions keep their written order.** TypeScript sorts the members, so that `A | B` and `B | A` are the same type. With `static` they are different types that convert to each other without a copy, unless labels of functions have to change. Only keywords such as `undefined`, `string` and `boolean` have no position, because no conversion depends on it. `double` and `bigint` have one. An inferred union has the order in which its parts appear in the source, and narrowing keeps the order of the declared type.
- **Comparisons need no emitted code**, and neither do reads or spreads, unless a read gives a function that needs a label.
- **Finding the member of a value** needs a test only if two members of the source convert differently. Data shows it by its contents. A function can't, so the index of its current type is stored with it as a label when it enters a union in which only its type tells two members apart (ADR 0007). The label is then part of the contents.

# Values, conversions and unions in ts-static

This defines what a value of each type is, when properties are dropped, and why types stay true. `GLOSSARY.md` defines the terms, and ADRs 0004 to 0008 give the reasons. `prior-art.md` compares the rules with the literature. The rules describe behaviour: emitted JavaScript may do less work when the difference can't be observed.

The rules cover literals, records, dictionaries, arrays, functions, nominal types and unions. Tuples behave like records with numbered properties.

## The idea

A value of a union type belongs to exactly **one** member, and has exactly the properties of that member. The member is chosen when the value is converted to the union: it is the value's own type if that is a member, and otherwise the first one that this type converts to. If a later member would keep something that is lost, the conversion is an error.

```ts
const a: { x: 1; z: 3 } = { x: 1, z: 3 };
const b: { x: 1 } | { y: 2 } = a; // { x: 1 }
const c: { x: 1; y?: "s" } | { y: 2; x?: "t" } = b; // { x: 1 }
if (c.y === 2) {
    // Not reached.
}
```

So a union value is an ordinary JavaScript value, and narrowing works as in TypeScript, also for variables from one destructuring.

The order of the members only matters for a value that fits several of them. For a union discriminated by a `kind` it never does.

## Types and values

```
P ::= literal | N | { p: T, q?: T } | { p: T, [key]: T } | T[] | (T) => T  plain types
N ::= string | double | … | Error | class                                  nominal types
T ::= P₁ | … | Pₙ                                                          n ≥ 1, in this order

v ::= literal | N { p = v, … } | { p = v, … } | [v, …] | function          values
```

A function has a **current type**, which is the type it was last converted to.

**Typing**:

- `v : { … }` when every required property is present, every present property is declared, and each has its declared type. A record has no undeclared properties, and an optional property is never present with the value `undefined`. So `y?: T | undefined` means the same as `y?: T`.
- `v : { p: T; [key: string]: E }`, a **dictionary** type, when each **known key** `p` is present and has its declared type, and the value under every key has type `E`. Any other key may be missing, so reading it gives `E | undefined`. A known key is never optional, and its type converts to `E`.
- `v : T[]` when every element has type `T`. An array has no holes: `[1, , 2]` means the same as `[1, undefined, 2]`, and has type `(bigint | undefined)[]`.
- `v : []` when it has no elements. The literal `[]` has this type, as `3` has the type `3`. It converts to every `T[]`, also to `never[]`, and to every tuple type without required elements.
- `v : N` when `v` was created as an `N`. Its members don't matter, so two classes with the same members have no value in common. Every class of a program is such an `N`, told apart by its declaration.
- a function has a function type when that is its current type.
- `v : P₁ | … | Pₙ` when `v : Pᵢ` for some `i`. We say that `v` belongs to `Pᵢ`.

A value can belong to several members, for example `{ x: 1 }` to both members of `{ x: 1 } | { x: bigint }`. That does no harm, because it has the right type for each of them.

**Fit**, `v fits T`, means that `v` could be converted to a member of `T`, going by its contents:

- a literal fits itself and its base type. The `bigint` `3` doesn't fit `double`: it converts to one, but as another value, `3.0`. No literal fits `decimal`, for the same reason.
- a string fits a template literal type such as `` `${double}px` `` when it can be split, in at least one way, into the fixed texts and a text for each placeholder. `string` accepts every text, `bigint` digits with an optional sign, `decimal` every number in decimal notation, and `double` also `NaN` and the infinities. This covers every text that a template string of this type can have.
- a record fits a record type when each declared property is present and fits, or is optional and missing or `undefined`. Undeclared properties don't matter. So `{ x: 1 }` fits `{ y?: T }` for every `T`, but not `{ y: undefined }`, because it has no `y`. So a record type can also fit the value of a dictionary, which is how `match` finds records in `Json`.
- a record fits a dictionary type when each known key is present and fits, and every entry fits the type of the entries or is `undefined`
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
| literal string to a template literal type | the string fits it | the same value |
| template literal type to `string` | always | the same value |
| nominal type to itself | always | the same value |
| record `A` to record `B` | each required property of `B` is required in `A`, and each property declared by both satisfies `A.p ≤ B.p`, where `undefined` is also accepted if `B.p` is optional | the properties that `B` declares, each converted. An optional one that is `undefined` is left out. |
| record `A` to dictionary `D` | each known key of `D` is required in `A`, and each property of `A` converts to the type that `D` has for its name | every property, converted. One that is `undefined` is left out, unless `D` mentions `undefined` for it. |
| dictionary `C` to dictionary `D` | the same for the known keys of `C`, and the type of its entries converts to that of `D` | every entry, converted in the same way |
| dictionary `C` to record `B` | every property of `B`, also an optional one, is a known key of `C`, and converts | the properties that `B` declares, each converted |
| `S[]` to `T[]` | `S ≤ T` | each element converted |
| `(S₁) => S₂` to `(T₁) => T₂` | `T₁ ≤ S₁` and `S₂ ≤ T₂` | a function that converts its argument, calls the original and converts its result |
| `P₁ \| … \| Pₙ` to `Q₁ \| … \| Qₘ` | every `Pᵢ` converts to at least one `Qⱼ` | for the first `Pᵢ` that the value belongs to: the value itself if `Pᵢ` is one of the `Qⱼ`, and otherwise the value converted to the first `Qⱼ` with `Pᵢ ≤ Qⱼ`. It is an error if a later member would keep something that is lost, see "Which member takes a value". |

Notes:

- A call can pass no argument to a rest parameter. So a parameter that takes its value from the rest parameter of the target must accept `undefined`: `(x?: string) => string` converts to `(...r: string[]) => string`, but `(x: string) => string` doesn't. Without an annotation, `x` has the type `string | undefined` there. A rest parameter with a tuple type is one parameter for each element, and only the elements that may be missing count.
- `3` is a `bigint` and `3.0` a `double`. In JavaScript they are different values, `3n` and `3`, so the conversion changes the value. It goes in one direction only, and `===` compares a `bigint` literal with a `double` by value, see "Equality".
- The type of a `double` literal remembers the number that was written, although the value is rounded: `0.10000000000000000001` has the same value as `0.1`, but converts to another `decimal`. Two such types have the same values, so they convert to each other. In a union of them, the value belongs to the first one.
- A nominal type converts to no structural type, not even `{}`, and none converts to it.
- The value of a class is never converted, so its fields keep the types that the class declares. Assigning a field in the constructor is an ordinary conversion to the type of the field.
- A class value is only used once it is complete: while it is being created, `this` can't be passed on, captured or used to call a method. So `v : N` implies that every field has its declared type.
- An optional property of `B` that `A` doesn't declare is absent from the result. It can't be present in the value, because a value has only declared properties.
- `{ [key: string]: string }` doesn't convert to `{ a?: string }`, although no type would be false: the type doesn't say whether there is an `a`, so the entry would silently come or go. The program has to ask, with a comparison (see "Using a union value") or `match`. `{}` declares nothing that could be missing, so every dictionary converts to it and loses its entries.
- Records and dictionaries differ only in their types. At runtime both are objects, so `===`, JSON and `match` treat them alike.
- An intersection of a record and a dictionary, also one that arises when a type argument is filled in, is a dictionary with known keys. It is an error if a property is optional or doesn't convert to the type of the entries.
- An optional element of a tuple doesn't accept `undefined`, because the elements after it would move. The fields of a class aren't converted, so an optional field doesn't accept it either, unless its type mentions `undefined`.
- A record whose property has a union of literals, such as `{ kind: "a" | "b" }`, is split into one record type per literal if no member takes it whole. This is what TypeScript does for discriminated unions. So `{ kind: "a" } | { kind: "a" | "b"; x: double }` is allowed, and a value of the second type stays whole.
- An optional property is split in the same way, and that it is missing is a part of its own, different from `undefined`. So `{ y?: true }` doesn't convert to `{ y: true } | { x: null; y?: string }`, because no member takes `{}`.
- The compiler chooses `Qⱼ` for each `Pᵢ` from the types alone. At runtime only the member of the source has to be found, and only if it makes a difference.
- `Qⱼ` is chosen with the types that are known **where the conversion is written**, before any type argument is filled in. No type converts to a type parameter `T` except `T` itself, so a `Dog` returned as `T | Dog` stays a `Dog`, also for `T extends Animal`.
- `≤` is not transitive, and doesn't need to be. `{ x: 1, y: 2 }` converts to `{ x: 1 }`, and that to `{ x: 1; y?: "s" }`, but not the first to the last. Going through `{ x: 1 }` really drops `y`.

## Which member takes a value

Three rules decide what happens if several members of a union could take a value. They hold wherever a value meets a union: for variables, arguments, results, elements, properties, and for functions that are converted.

1. **A value whose type is a member stays as it is.** The same holds for each member of a union: a `Person | Company` that converts to `Person | Company | null` doesn't change, also if the two convert to each other.
2. **Otherwise, the first member that its type converts to takes it.**
3. **It is an error if a later member that could also take it would keep something that is lost.** The program then has to name the member, by converting the value to it first, or swap the members.

With `type Draft = { title: string } | { title?: string; id: bigint }`:

| Value | becomes |
| --- | --- |
| `{ title: "Go" }` | the first member |
| `{ title: "Go", id: 7 }` | error, because the second member would keep the `id`. With the members swapped, it is the one with an `id`. |
| `{ x: 1, y: "y", z: "z" }` for `{ x: 1; y?: string } \| { x: 1; z?: string }` | error, because each member keeps something that the other one loses |
| `{ name, breed, age }` for `Dog \| Animal` | a `Dog`. The `age` is lost, but no member would keep it. |
| `3` for `double \| bigint` | the `double` `3.0`. A number that changes loses nothing. |

A plain type as the target can always drop properties, because the program names it. So `const titled: { title: string } = full` is no error.

**What a value loses** compared with a later member:

- **Data** loses a property that only the later member declares, or the entries of a dictionary, also in a part of the value. A property that is `undefined` and would be left out isn't lost.
- **A function** loses a property of its result that no longer arrives, an argument or a property of one that it no longer receives, or a way to call it. So `() => "silent"` is an error for `((name: string) => string) | ((count: bigint) => string)`: each member allows a call that the other one doesn't. A function that needs less than its target loses nothing by that, because its parameter has fewer properties.

Rule 3 looks at the types that are known where the conversion is written, like the choice itself. So `<T>(v: T, dog: Dog): T | Animal => dog` is no error, and loses the `breed` also for `T = Dog`. The constraint of a `T` isn't used either (ticket 202). For types that grow, it is an error if the compiler can't decide it.

Adding a member at the end never changes the result for a value without an error, unless the new member is exactly its type. A type that had to be split is the exception: a `{ kind: "a" | "b"; x: double }` becomes `{ kind: "a" }` or `{ kind: "b" }` in the union of these two, but a new member `{ kind: "a" | "b"; x: double; y?: string }` takes it whole.

### The order of a declared union

A declared type and the type of a parameter are an error (18219 or 18220) when a later member converts to an earlier one, unless both are primitive and the value stays the same:

| Union | |
| --- | --- |
| `Dog \| Animal` | allowed |
| `Animal \| Dog` | error: `Dog` has to come first |
| `{ x: 1 } \| { y: 2 }` | allowed |
| `3 \| double`, `double \| bigint` | allowed. In the second, the literal `3` becomes a `double`, and a value of type `bigint` stays one. |
| `double \| 3` | error |
| `decimal \| 3`, `decimal \| 1.5` | error |
| `(() => string) \| ((name: string) => string)` | allowed, but not in the other order |
| `{ x: 1; y?: string } \| { x: 1; z?: string }` | error in either order, because each converts to the other |

A `Dog` would stay whole in `Animal | Dog` too, by rule 1. But a value with one property more than a `Dog` would always be an error there, and handlers in this order could never reach the `Dog`.

**A return type can be such a union**, also inside of another type, as in `type Make = () => Animal | Dog`. It has to be possible to write down what the compiler infers.

A union that depends on a type parameter is only checked where it is declared. With `type OrDog<T> = T | Dog`, the type `OrDog<Animal>` is `Animal | Dog`, and no error. A `Dog` stays whole in it.

### Joined values

`b ? v : w`, `v ?? w`, the elements of a list, the results of `match`, several `return`s and spreads **join** values of several types. The result has the union of these types, in the order of the code. **Nothing is converted and nothing gets lost**: only identical types are merged. So `[animal, dog]` is an `(Animal | Dog)[]`, `b ? "x" : {}` a `string | {}`, and `b ? 1 : count` a `1 | bigint`. It is the same as with the generic function `<S, T>(b: boolean, left: S, right: T): S | T`.

A property that is optional in a later spread is joined too, because its value can come from either side: in `{ ...a, ...b }` with `a: { pet: Dog }` and `b: { pet?: Animal }`, `pet` is a `Dog | Animal`, and a remaining `Dog` keeps its `bark`. A property that is missing on both sides stays missing. A function gets the label of its member in this union. A method can't have one yet, so it is an error if a later spread can replace it by a function of another type.

A type parameter is still inferred as one type for several arguments: `pair(animal, dog)` with `<T>(a: T, b: T)` takes `T = Animal`, and each argument is converted to it.

**A joined value that meets another type** is converted by the member that it belongs to. This is the first member that its contents fit, which can differ from the type that it had before. With `one: 1` and `count: bigint`, a `count` of 1 in `b ? one : count` counts as the literal, and becomes `1.0` in `double | bigint`, where `count` itself stays a `bigint`. Every type is still true. Labels for data will solve this (ticket 207).

## Using a union value

- **Reading** a property gives the property of the value, or `undefined`. Its type is the union of the members' property types, and includes `undefined` if some member has the property only by its index signature. So `v.name` is a `string | undefined` for `v: { name: string } | { [key: string]: string }`, and `v[0]` for `v: [string] | string[]`.
- **Comparisons** test what was read. In each branch, the compiler removes the members that no value with this outcome can belong to.
- **Comparisons make keys known.** After `d.a !== undefined`, a dictionary `d` has the known key `a`, so it converts to `{ a: string }`. Every record around it changes with it: after `v.d.a !== undefined`, `v` has the type `{ d: { a: string; [key: string]: string } }`. A comparison with a literal gives the key this type. `d[k]` narrows only what was read, unless `k` has a single literal type, because the type has no name for the key. A type parameter, an array and a class keep their type: for `d: T` with `T extends { [key: string]: string }`, only `d.a` is narrowed, and `xs[0]?.a !== undefined` doesn't change the type of `xs`.
- **Calling** a union of functions first converts it to the single function type that TypeScript computes for the call. It takes the intersection of the parameters and returns the union of the results. So the call has to pass everything that some member declares.
- **Methods of a union of arrays**, such as `(b ? animals : dogs).map(f)`, expect an `f` that takes the elements of each array. It is treated as one function whose parameter is the union of the elements, and which converts each element to the parameter that `f` declares.
- **`===`** compares contents, whichever members the two values belong to. See "Equality".

## Literals with keys that aren't known

An object literal with a computed key, or with the spread of a dictionary, is a dictionary. A key whose type is a single literal has a known name and doesn't count as computed. The entries have the types of all parts of the literal. It keeps the keys that it certainly has, with the types that their values can have:

```ts
const f = (d: { [key: string]: string }) => ({ ...d, a: 1 }); // { a: bigint; [key: string]: string | bigint }
const g = (d: { [key: string]: string }) => ({ a: 1, ...d }); // { a: string | bigint; [key: string]: string | bigint }
```

The last part that certainly has a key decides its type, together with every later part that may have it. So nothing that is still in the value is missing in its type, and no later part can replace a property unnoticed.

In a pattern, a rest element next to a computed key lacks one property, but the type of the key may not say which one. After `const { [k]: _, ...r } = v` with `k: "a" | "b"`, `r` still has one of the two, and a type without both would hide it.

- **For a dictionary**, the type of the entries covers it. The type of `r` forgets every known key that `k` could match, and their values convert to the type of the entries. A known key that `k` can't match stays.
- **For a record**, nothing covers it, so this is an error unless the type of the key is a single literal. It is also one for a type parameter, whose known keys aren't known.

```ts
type Prices = { shipping: 5; [item: string]: double };
const without = (prices: Prices, item: string) => { const { [item]: _, ...rest } = prices; return rest; }; // { [item: string]: double }
const milk = (prices: Prices, item: "tea" | "milk") => { const { [item]: _, ...rest } = prices; return rest; }; // Prices
```

`without({ shipping: 5, tea: 2.5 }, "tea")` is a `{ shipping: 5.0 }`, as if `prices` had been converted to `{ [item: string]: double }` first. If the pattern also needs the value of such a key as it is, as `const { shipping, [item]: _, ...rest } = prices` does, it is an error for now.

## Elements that move

An element after the spread of an optional one moves to its place if that one is missing. So its type is added to all places that it can move to:

```ts
const f = (a: [string?], b: [bigint?]) => [...a, ...b] as const; // [(string | bigint)?, bigint?]
const g = (a: [string?]): [string | bigint, bigint?] => [...a, 1];
```

- `[...A, ...B]` as a type means the same as in a literal. In generic code, the places depend on the type arguments, so the type is worked out when they are known.
- The elements of one spread keep their places relative to each other. After a rest element, only required elements at the end have a known place, counted from the end.
- A place is optional if the value can be too short for it. So `g` never returns an empty tuple, but its second element can be missing.

Arguments after a spread move in the same way. Each has to convert to every parameter that it can reach, and is converted before the call:

```ts
const label = (first?: string, second?: string): string => `${first ?? "-"} ${second ?? "-"}`;
const greet = (name?: string, age?: bigint): string | undefined => name;
const names: [string?] = [];
label(...names, "b"); // fine, "b" is the first or the second argument
greet(...names, 1); // error, 1 could become the name
greet(names[0], 1); // fine, a single element is always one argument
```

- The elements of an array have no known places either, so `greet(...strings)` is an error
- If the parameters need different conversions, such as `{ x: bigint }` and `{ y: bigint }`, the call is an error. The place is only known at runtime.
- The same applies to labels in a tuple literal: `[...a, ...b, ...c]` for `a: [F?]`, `b: [G?]` and `c: [H?]` is an error, because the place decides which label the function of `c` needs
- For `(...values: T)`, `T` is the type of the literal with the same elements: `[(string | bigint)?, bigint?]` for `all(...names, ...ages)`

## Equality

`a === b` is true when both values have the same kind and equal contents:

| Kind | Equal when |
| --- | --- |
| `string`, `boolean`, `null`, `undefined` | the same value |
| `double`, `bigint`, `decimal` | the same number, also for `NaN`. `0.0` equals `-0.0`. |
| records | every property is equal. A missing one counts as `undefined`. Two such values can only differ to a `match` if a type requires the property and allows `undefined`. |
| arrays | the same length, and every element is equal |
| `Error` and classes | the same class, and every field is equal |
| functions | never compared |

The types decide two things only.

**Whether the comparison is allowed.** It is an error exactly if no value of one type equals a value of the other one. The only exception is a whole value next to the type `undefined` or `null`, which can always be compared. So some pair of members `(Pᵢ, Qⱼ)` must be able to be equal:

- Two primitive types need a common value, where literals widen as described below.
- Two records need equal values for every property that at least one of them requires. A property that only one of them declares counts as `undefined` in the other, as in the table above, so the pair is never equal if the property is required and its type rules out `undefined`. If both can lack a property, its types don't matter. The entries of a dictionary can be missing, except for its known keys.
- Two lists need a common length, and equal values for the elements that the shortest common length has. So two lists that can both be empty can always be equal.
- A type parameter stands for all types that its constraint allows. Its values can have properties that the constraint doesn't declare, and those can have any type. `T extends C` can equal a `Q` if some value of a type `S ≤ C` does.

These conditions refer to themselves for recursive types. Values are finite, so the least relation that fulfils them is the right one, not the largest one as for conversions: with `type A = { next: A | undefined }` and `type B = { next: B | null }`, a pair of equal values would need a smaller one, and the last ones of two chains are always different.

The compiler can't always decide this, and then allows the comparison: next to a mapped type over the keys of a type parameter, whose properties it doesn't know, and next to an array with a spread in the middle, of which it only compares the elements before and after the spread. A type without values, such as `type Loop = { next: Loop }`, can be compared with itself.

If two members can have a function at the same place, the comparison is an error, because the program could observe which function it is. A type parameter `T` can stand for any type that its constraint allows, so it can have a function wherever the other side can, unless the constraints make the two different. `T extends Data` rules this out. `Data` accepts every type that contains no function; the methods of a class aren't contents.

**Which numbers widen.** Values of different number types are different. A literal type widens in `===` as it does in a conversion, so `3` equals the `double` and the `decimal` 3, and `1.5` the `decimal` 1.5. A literal without an exact `double`, such as `9007199254740993`, equals no `double`. If both sides have the same types of numbers, nothing widens: two values of type `1 | 1.0` are equal only if they have the same type.

This is decided for each place in a type and each JavaScript type. If one side has `bigint` literals at a place but not `bigint` itself, every `bigint` there comes from a literal. So in `1.5 | bigint` compared with `decimal`, `1.5` widens and a `bigint` doesn't. In `1 | bigint`, nothing does.

**Literals in a type argument** count as literals, whether the type argument is one or contains one. So a generic function compares like the same function written for the type argument: `item === n` with an `n: double` is true for `T = 1` and the values `1` and `1.0`, and false for `T = bigint`. The type arguments decide the result if a number of `T` is next to a number of another type that a literal can equal, at any place in the types:

- a `T` next to a `double`, a `decimal`, a type with one of these inside, or a whole number written as `3.0`
- a `T` next to a `U`, or to a record with a spread of a `T`, such as `{ ...v, x: 0.0 }` (ticket 150)
- a `T | 1` next to a `T`, where `1` widens for `double`, and doesn't for `double | bigint`

Such a function needs versions, and can't be stored while it is generic (ADR 0006, error 18241). All type arguments for which nothing widens share one. The comparison is the same for every type argument, so it needs no versions, in all other cases:

- two values of type `T`, also after a test, as in `Unmatched<T, undefined>`
- a `T` next to a `bigint`, a text or another type without numbers
- a `T` next to a literal such as `3`, `1.5` or `{ x: 1 }`, which widens for every `T`
- a constraint that rules out numbers, or allows only literals, which widen for every type argument, as in `T extends 1 | 2`

For the same reason, a `T extends bigint` can equal a `double`, because `T` can be `1`. The type of a value whose property is read is that of the constraint: for `T extends { n: bigint }`, `item.n` is a `bigint` (ticket 148).

**Members of a union.** At runtime, nobody knows which member a value came from, so all pairs of members share one comparison for each property. If one pair needs a literal to widen and another doesn't allow it, the emitted code first looks at a required property with different texts or booleans, such as `kind`. If there is none, the compiler reports an error (18263) instead of choosing. A pair doesn't count if another property already makes it different. Two lists that can be empty do count, whatever their elements are.

**Narrowing.** When `v === 3` is true, `v : double | bigint` has the type `3 | 3.0`. When it is false, both are removed from a union of literals. Two records of different types can be equal, so a comparison with an object only removes the primitive members, and only when it is true. For a `T extends bigint | string`, `item === n` with an `n: double | string` rules out nothing, because `T` can be `1`.

## Overloaded functions

An overloaded function has several types at once. A union value belongs to one of the members, while a function of type `F₁ & … & Fₙ` has a result type for each kind of argument. Overloads aren't built yet (ticket 17).

```ts
const isDefined: ((x: undefined) => false) & ((x: string) => true) = x => x !== undefined;
```

A function can also have a body for each signature, written as several functions with the same name. That means the same as one function whose `match` has these bodies as its handlers, except that all parameters are tested together.

The signatures are read in order, like the handlers of a `match`: `Fᵢ` only speaks about the values that don't fit the parameter type of an earlier signature. So each value has one signature, also if the parameter types overlap, and one JavaScript function is enough. Signatures that differ only in the type of a function parameter are an error, because JavaScript can't tell them apart.

An argument can still *convert* to several of them: `{ x: 1, y: 2 }` to both `{ x: 1 }` and `{ y: 2 }`, and the literal `3` to both `bigint` and `double`. The three rules for a union decide here too, see "Which member takes a value". So `3` goes to the first signature, and `{ x: 1, y: 2 }` is an error, because the second signature would keep the `y`. As in a declared union, a signature is an error when its parameter type converts to that of an earlier one, such as `{ x: 1; y: 2 }` after `{ x: 1 }`.

- **Creating:** a function has type `F₁ & … & Fₙ` when its body is right for each `Fᵢ`. At every `return`, the result must convert to the result type of every signature that can take the value there.
- **Calling** with an argument of type `P₁ | … | Pₘ`: each `Pⱼ` must convert to the parameter of some signature, and the three rules choose which one is its signature. The type of the call is the union of the results of these signatures, and of every earlier signature whose parameter type the converted argument can fit. The conversion counts, because the body only sees its result: `{ x: bigint; y: string }` doesn't fit `{ x: bigint; y?: double }`, but does after a conversion to `{ x: bigint }`.
- **Converting:** `S ≤ F₁ & … & Fₙ` when `S` accepts the parameter type of each `Fᵢ`, and what it returns for the values that `Fᵢ` speaks about converts to the result of `Fᵢ`. `F₁ & … & Fₙ ≤ (T₁) => T₂` when a call with a `T₁` is allowed and its type converts to `T₂`. So `((o: Paid) => "receipt") & ((o: Order) => "reminder")` doesn't convert to `(o: Order) => "reminder"`.
- **Narrowing:** after a test on the result of `f(v)`, a member `Pⱼ` of `v` is removed when no signature that counts for `Pⱼ` in the call gives that outcome.

**Narrowing is sound.** The value that was passed belongs to a member, and one of the signatures that count for it produced the result, so that member is never removed. Unlike a predicate `x is T`, the type says separately what each outcome proves: `((x: undefined) => false) & ((x: string) => boolean)` proves `string` when true and nothing when false.

`(x: string) => x === "a"` has the type `((x: "a") => true) & ((x: string) => false)`: the second signature only speaks about the other texts.

## Matching

`match(v, h₁, …, hₙ)` tries the parameter types `Q₁, …, Qₙ` in order. The first one that `v` fits is chosen, and its handler receives `v` converted to `Qᵢ`.

- If `Qᵢ` is a union, `v` becomes one of its members as in a conversion, with the same error. If its type converts to none, `v` becomes the first member that it fits, and nothing is reported (ticket 202). For `{ x: string } | { x: string | double; y: double }`, a `{ x: string | double; y: double }` stays whole, but the value `{ x: "a", y: 1.0 }` of type `{ x: string | double; y: string | double }` becomes `{ x: "a" }`.
- When `Qᵢ` isn't chosen, every member `P` whose values all fit `Qᵢ` is ruled out for the later handlers. That includes every `P ≤ Qᵢ`, except where the conversion turns a literal into a `double` or `decimal`. A literal is converted where it is written, and `match` only sees the value, so widening `3 | string` to `bigint | string` never changes which handler is chosen.
- A member that fits only for some contents stays: after `{ x: 1 }`, a `{ x: bigint }` is still possible. If a single property or element decides, or the length of an array, the member is reduced to the values that are left. After `{ kind: "a" }`, a `{ kind: "a" | "b"; x: double }` is a `{ kind: "b"; x: double }`, and after `[]`, a `T[]` is a `[T, ...T[]]`. So the handlers can cover such a member one by one.
- A pattern without a type annotation, such as `({ radius }) => …`, takes the records among the remaining members that declare all of its properties.
- A value that is not matched is unchanged, so the later handlers see it whole.
- Every member must be ruled out by the last handler, or be taken by one without a type annotation.
- A handler that no remaining member could fit is an error, and so is one for which every value that fits also fits an earlier handler. After `"a" | "b"`, a `string` is still a `string`, but a handler for `"a"` is never reached. `(() => string) | ((name: string) => string)` must be matched with `() => string` first, because a function with fewer parameters also fits the other type.

- Two template literal types can have texts in common, such as `` `a${string}` `` and `` `${string}b` ``. The first handler takes them. The compiler only rules a template out if the fixed texts at its start or end differ from those of the handler, so an unreachable handler can go unnoticed, such as one for `` `a${string}` `` when the value is a `` `${bigint}` ``.

**Matching is sound.** A value that fits `Qᵢ` converts to a value of type `Qᵢ`. A value that doesn't fit `Qᵢ` can't belong to a member whose values all fit it, so it has the type that remains.

## Parts of texts

An array pattern on a text with a template literal type `T` reads the **parts** of the text: `[a, b]` reads the first and the second placeholder of `T`. A part whose placeholder is a number type, `boolean` or a number literal is converted to it. A part that is a `string`, a string literal or an inner template stays a text.

If there are several ways to split the text, the parts are decided from left to right, and the first decision that lets the rest fit wins:

- a `string` is as short as possible
- a number is as long as possible
- of several literals or inner templates, the one that is written first is taken
- an inner template is split by the same rules, as a part of the whole text. Splitting its text again on its own gives the same parts.

`"a-b-c"` as `` `${string}-${string}` `` gives `"a"` and `"b-c"`, and `"12a"` as `` `${bigint}${string}` `` gives `12` and `"a"`.

The type of the pattern decides, not the type that the value had before. If it is a union, the first member that the text fits is split. The type of a part is the union of the types at its position, with `undefined` if a member has no such part. A literal such as `"auto"` has no parts.

**Which types have parts.** TypeScript expands `` `${double}${"px" | "%"}` `` to `` `${double}px` | `${double}%` ``, and forgets that the unit was a choice. In ts-static, each member of this union remembers the template that it comes from, as a literal of `double` remembers the number that was written. The memory plays no role in `≤`, fit or `match`: types with the same texts convert to each other, and the value stays the same. Only patterns use it. So:

- Members that come from templates with the same fixed texts are split as one template with choices
- When two members of a union have the same texts, the first one stays, with its parts. The same happens when a type argument is inferred from several values.
- As in TypeScript, a literal disappears from a written union if a template in it accepts the literal, as in `` "light-red" | `${string}-red` ``. The parts of the template count then. In the type of a joined value, the literal stays, and has no parts.
- A type that the compiler writes out, such as in a `.d.ts` file, has lost the memory, unless it is written with the name of an alias

`infer` splits a text by the same rules if one of the placeholders is a number type. Otherwise it works as in TypeScript, and gives one character to a placeholder that is followed directly by another one.

**Splitting is sound.** The compiler only allows the pattern if every value of the type is a text that fits one of the members, or something else that the pattern can read, such as an array. The emitted code tries all ways to split the text, so it finds one, and each part is a text that its placeholder accepts.

## Generic code

A generic function behaves as if its type arguments were written out, except that a conversion in its body chooses the member of a union before they are filled in. Its body is checked once, for every `T`, so this is an error, although it would be fine for `T = string`:

```ts
const f = <T>(v: T): T => match(v, (s: string) => "x", rest => rest); // false for T = "a"
```

A type argument must convert to its constraint. So a text, a number, an array, a function and a class satisfy neither `T extends {}` nor `T extends { size?: double }`, although TypeScript says that they are assignable to these types. `<T>` accepts every value.

It must also do so without turning a literal into a `double` or `decimal`, because the body uses the value as it is. So `3` is no type argument for `T extends double`: in `f(3)`, `T` is `double` and the argument is converted. Nor does a record satisfy a constraint that is or contains a dictionary, such as `T extends Json`, at any depth. For `same({ a: "x" })`, the inferred `T` is `{ a: string; [key: string]: string }`: a dictionary that knows all keys of the argument, so nothing is forgotten.

For the same reason as with numbers, an array doesn't satisfy `T extends { length: bigint }`, as its `length` is a plain number in JavaScript, and `{ y: double | undefined }` doesn't satisfy `T extends { y?: double }`, as `y` can be present with the value `undefined`.

A spread of a `T` keeps the properties of `T` that aren't replaced: for `v: T`, `{ ...v, y: 2.0 }` has type `Omit<T, "y"> & { y: double }`. The constraint has to prove that `T` is a record, as `T extends { x: 1 }`, `T extends {}` and the type `T & {}` do, because the spread of a string or an array is neither. Nothing can stand before `...v`, and what follows must always be present. Otherwise the type would have to say which properties `T` doesn't have.

**A constraint is an upper bound.** `T extends C` says that every value of `T` converts to `C`, and nothing else about `T`. For subtyping as conversion, Breazu-Tannen et al. translate such a type to a function that receives the conversion, `ForAll a<r. s = ForAll a. (a -> r) -> s`. In ts-static, the function doesn't receive it, because the body uses the value as it is. That is why a type argument has to satisfy its constraint without converting numbers. What is left of the conversion is to forget properties, which works the same for every `T`.

The rules for reading a value and for creating one follow from this:

```ts
type Size = { width: double; height: double };
const label = <T extends { size: Size }>(product: T) => ({ unit: "cm", ...product.size }); // product.size is a Size
const getSize = <S extends Size>(product: { size: S }): S => product.size; // keeps all of it
```

- **Reading goes through the constraint.** `product.size` has the declared type `Size`, as if `product` were converted to `{ size: Size }` first. If the type argument declares more, such as a `unit`, it is dropped. The same holds for patterns, for `v.p.q`, for `v["size"]`, and for elements such as `v[0]`.
- **A type that has a name stays exact.** A `v: T` keeps all of its properties when it is passed on, and so does the `size: S` in `getSize`. A generic key names the type too: `v[k]` has type `T[K]`, see below.
- **Creating a value needs a lower bound**, a type that converts to `T` whatever `T` is. There is none except `never`, because a type argument can always be smaller than the constraint. So nothing converts to `T` or `T["size"]` but values that already have this type. Neither does `product.size`, whose type is `Size`: a function that returns the exact type has to name it, as `getSize` does. The whole `product` still converts to `{ size: T["size"] }`, because its parts have exactly these types. The same holds for a fixed type with a generic key, such as `Sizes[K]`, also if every property is a `double`: `K` can stand for no key at all, and `Sizes[never]` has no values. Nor does anything new convert to an entry of a mapped type, `{ [P in K]: E }[K]`, although `E` is written there, or to one with a known key if the mapped type goes over `keyof T`: for `T = never`, `Form<T>` is `never`, and so is `Form<T>["name"]`.
- **`never` is an ordinary type argument.** It is the union without members, so it has no values, and it converts to every type because each of its members does. So a new value is accepted for a type only if it fits whatever the type parameters stand for, including `never`. `[]` fits `T[]` and `"none"` fits `T | "none"`, but nothing new fits `T`, `T["a"]`, `Sizes[K]`, `{ [P in K]: E }[K]` or `{ [P in keyof T]: E }["a"]`. For `sorted([])` with `sorted: <T extends { id: bigint }>(list: T[]) => T[]`, `T` is `never` and not `{ id: bigint }`, so the result still converts to every list. A function that reads `sizes[key]` is right for `never` too: nobody can call it, because there is no such `key`.
- **`keyof` turns the direction around.** If `T` converts to `C`, `T` has at least the keys that `C` requires. So these keys are a lower bound of `keyof T`, and convert to it. An optional key of `C` doesn't, because `T` may not declare it. For the same reason, `keyof U` doesn't convert to `keyof T` for `T extends U`. Reading an optional key is fine: `T["a"]` is `unknown` if `T` doesn't declare it.
- **Type parameters need no lower bounds of their own**, such as `U >: T` in Scala. They would let a function accept a list and an element of a wider type. Here `<U>(list: U[], item: U): U[]` does, because the call converts the list to `U[]`.

The translation of Breazu-Tannen et al. relies on coherence: every way to convert a value gives the same result. Ours doesn't have this property, so the body has to fix the way. A read converts from the type argument to the constraint in one step, and the member of a union is chosen before `T` is known (ADR 0004).

**Generic keys.** `<T, K extends keyof T>(t: T, k: K): T[K] => t[k]` works for every `T`, although it can find nothing, or a value that needs a conversion:

- **Only records and dictionaries have keys.** `keyof T` is `never` for a string, a number, an array, a tuple, a function and a class, because JavaScript stores `length` as a plain number and methods without their value. A property that is named by a literal can be read, because the compiler knows what to convert: `T["length"]` for `T extends string[]`, or `"abc"[k]` for a `K extends "length"`.
- **An entry is like an optional property.** For `D = { [key: string]: string }`, `keyof D` is `string`, and `D[string]` is `string | undefined`. So `T[K]` includes `undefined` if `T` is a dictionary, except for its known keys. `string[][bigint]` stays `string`, because no `K extends keyof T` is an index of an array.
- **A read gives the same value as one with the actual types.** `K` is a type, so it says what the function knows about the key. With `T = { a: 1; [key: string]: double }`, a read of `"a"` gives a `1` for `K = "a"`, and `1.0` for `K = string`, because the type `double | undefined` forgets which key it is. In the same way, a record loses properties that the type of the entries doesn't declare, and a function gets the label that it needs in `T[K]`. So `values[key]` needs a version for each group of type arguments that convert in the same way, unless the constraints rule out that anything is converted.
- **A mapped type may lack the key.** For `m: { [P in keyof T]: bigint }`, `m[k]` converts to `bigint | undefined`, but not to `bigint`. The same goes for `{ [P in K]: bigint }`, which is a dictionary if `K` is `string`, and for `-?`, which can't make the entries of a dictionary present. The key is certainly there if `K` can only be literals, and the constraint of `T` requires each of them. Without a type for the result, each call gives the exact type: `bigint` for a `T` with a required property.
- **`T[K]` doesn't convert to `Required<T>[K]`**, also if the key is certainly there. Only a value that already has the type does.
- **A mapped type copies only entries that are present**, so `{ [P in keyof D]: D[P] }` is `D`. Inside of another type, as in `{ [P in keyof D]: { v: D[P] } }`, `D[P]` includes `undefined`, as it does for an optional property. Generic code can create such a value with `{ v: t[k] }`, whose type is `{ v: T[K] }`.

```ts
type Boxed<T> = { [P in keyof T]: { v: T[P] } };
const box = <T, K extends keyof T>(t: T, k: K): { v: T[K] } => ({ v: t[k] });
const read = <T, K extends keyof T>(boxed: Boxed<T>, k: K): Boxed<T>[K] => boxed[k];
box<{ [key: string]: string }, string>({}, "b"); // { v: undefined }
```

The result of `box` can't be `Boxed<T>[K]`. For `K = never`, that is `never`, but `{ v: T[K] }` is a record with a property of type `never`. With the parameter `k: K`, nobody can call `box<T, never>`. But `(t: T, keys: K[]) => keys.map(k => t[k])` can be called with `[]`, and gives a `[]`, which is no value of `{ [P in keyof T]: T[P][] }[never]`. The rule doesn't look at the parameters, so it is the same for both. `read` returns a value that already has the type.

With a known key, a read has the type of the content. So `boxed.name` and `boxed["name"]` have the type `{ v: T["name"] }`, which doesn't convert to `Boxed<T>["name"]`, just as `product.size` doesn't convert to `T["size"]`. A function that returns it names the type of the content. A mapped type that always has the key accepts new values, as `{ [P in K | "a"]: double }["a"]` does.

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
- A comparison is a test like any other. After `v !== undefined`, a `v: T` has the type `Unmatched<T, undefined>`, and after `v !== undefined && v !== null` or in `v ?? other` the type `Unmatched<T, undefined | null>`, whatever the order of the tests, and also if `match` makes some of them. A test that can't be true isn't mentioned: for `T extends string | undefined`, `v ?? other` has the type `Unmatched<T, undefined>`, and it converts to `string`. More tests rule out more, so `Unmatched<T, undefined | null>` converts to `Unmatched<T, undefined>`.
- TypeScript uses `T & {}` for this. Here, `{}` accepts only records and dictionaries everywhere, so `T & {}` stands for the values of `T` that are records or dictionaries. It is `never` for a string, a number, an array, a function and a class, and `{ a: 1 }` for `string | { a: 1 }`. A `v: T` converts to it only if the constraint proves that `T` is a record.
- It isn't `Exclude<T, Q>`, which goes by TypeScript's assignability: a `string` is assignable to `{}`, but doesn't fit it.

Other tests, on functions or on `T` itself, may need several versions of the function. So may a conversion such as `T | { x: 1; y: 2 }` to `T | { x: 1 }`, where a value that belongs to `T` stays whole, and one that gives a function of type `T` a label. Types that give the same answers share one. A literal that joins functions, as `[...x, ...y]` with `X extends (F | G)[]`, or `x ?? y` for any `X` and `Y`, needs versions too, because the type arguments decide which labels they get:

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

**Conversions are sound.** If `v : S` and `S ≤ T`, then the result has type `T`. The value belongs to some `Pᵢ`, which converts to at least one `Qⱼ`. Which one it becomes doesn't matter here, so the rules for that only decide what a value keeps. Converting to a plain type gives exactly its declared properties, each with the right type by induction. "Recursive types" below says on what.

**Reads are sound.** The value belongs to one member, so the property has the type that this member declares, or is missing where it is optional. With a key that isn't known, the property is one that a record declares, or an entry of a dictionary, which can be missing, or a known key, whose value is converted to the type of the entries. With a generic key, the version for `T` and `K` does the same. A read from a `T` with a known key converts the value to the type that the constraint declares, which every type argument allows. And no value is created for `T`, `T["a"]` or `keyof T` unless it has this type for every type argument.

**Known keys are sound.** A value under a key is only `undefined` if the key is missing, or if the type of the entries mentions `undefined`. So after `d.a !== undefined`, the key `a` is present and its value isn't `undefined`, which is what the narrowed type of `d` says. Values never change, so this stays true in closures and copies. The value is the same one, also for a record around `d`.

**Narrowing is sound**, also for other variables. A test never removes the member that the value belongs to, because that member has a value with this outcome: the value itself. In `const { x, y } = c`, both variables come from the same member, so a test on `y` may narrow `x`. The same applies to parameters typed by a union of tuples.

These are proof sketches, not a mechanised proof. A throwaway random model with literals, records, arrays, functions and unions found no false type in 590,000 conversions and 4.3 million tests on destructured variables. The models are in `.scratch/ts-static/models/`.

## Exclusive members

Two plain types are **exclusive** when no value belongs to both:

- they are of different kinds, such as two nominal types, or are different literals
- they are records, and one requires a property `p` that the other doesn't declare, or declares with a type whose members are all exclusive with those of its own

Two function types are never exclusive for JavaScript, because it can't see their types.

## Recursive types

A type can refer to itself, as `Json` does, also in the parameter of a function. A name means the same as its definition, so such a type is an infinite tree. This section says what the rules above mean for these trees, and why they are still sound. Three facts are enough:

1. **Definitions are guarded.** Following names leads to a literal, record, array, function or nominal type, or a union of them, after finitely many steps. `type A = A | string` is an error.
2. **Data is finite.** A value can only contain values that existed before it, because it can't be changed and `this` can't be used as a whole while a value is created. `const a: Loop = { next: a }` is an error, and reaching `a` early through a function is a panic. A function counts as a leaf of size 1: what it refers to isn't part of it.
3. **A function carries its current type.** Whether a function has a type is decided by comparing two types, never by looking into the function.

### Definitions

**Typing** (`v : T`) and **fit** are defined by induction on the size of `v`. Each rule goes from a record or array to its parts, or compares types at a leaf, and by fact 1 it meets only finitely many names in between.

**Conversion** (`≤`) can't be defined by induction, because types don't end. Call a set `R` of pairs of types **consistent** when every pair in it is allowed by a rule under "Conversion" whose own conditions are again pairs in `R`. Then `S ≤ T` when some consistent set contains `(S, T)`. In other words, `≤` is the largest consistent set, and a pair may rely on itself:

```ts
type Tree = { value: double; label: string; kids: Tree[]; visit: (t: Bare) => Tree };
type Slim = { value: double; kids: Slim[]; visit: (t: Tree) => Slim };
type Bare = { value: double; kids: Bare[] };
```

`Tree ≤ Slim` holds because of the consistent set with the pairs `Tree ≤ Slim`, `Tree[] ≤ Slim[]`, `Tree ≤ Bare`, `Tree[] ≤ Bare[]`, the two function types, and `double ≤ double`. The largest set exists, because no rule requires that a pair is *not* in `R`: the union of consistent sets is consistent. Parameters turn a pair around, but still require it. Which member a value becomes ("the first") does depend on what isn't in `≤`, so it is defined afterwards, with `≤` fixed.

Two types are the same, two types are exclusive, and all values of `P` fit `Q`, in the same way: by the largest relation that the rules allow.

**The result of a conversion** is defined by induction on the size of `v`. A record or array converts its parts, and a function becomes a leaf that remembers the conversion for later. So every conversion ends, also between types that never do.

### Conversions are sound

> If `v : S` and `S ≤ T`, then converting `v` ends, and the result has type `T`.

By induction on the size of `v`. It belongs to a first member `P` of `S`, or to a part of `P` if `P` is split. As `≤` is consistent, some member of `T` takes this member or part. Let `Q` be `P` itself if it is a member of `T`, and otherwise the first one that takes it.

- **Literals and nominal types:** the table under "Conversion" gives a value of type `Q`.
- **Records:** the result has exactly the properties that `Q` declares and `v` has. A property that `Q` requires is required in `P`, so `v` has it. Each has type `P.p` with `P.p ≤ Q.p`, and is smaller than `v`, so its result has type `Q.p`.
- **Dictionaries:** a known key that `Q` requires is required or known in `P`, so `v` has it. A record only takes known keys of a dictionary, which `v` has as well. The value under every other key has the type of the entries in `P`, or of a property of `P`, which converts to the type of the entries in `Q`.
- **Arrays:** the same for each element.
- **Functions:** the result has the current type `Q`, so it has type `Q`. That it keeps the promise of this type is shown next.

The proof uses only that `≤` is consistent, not that it is the largest such set. So a compiler may accept fewer pairs, as long as every pair it accepts relies only on accepted pairs.

### Programs are sound

A function has type `(T₁) => T₂` by definition, so this has to be worth something. Call a function **honest** when it is

- written in the program, and its body was checked: with a parameter of type `T₁`, every `return` gives a `T₂`; or
- the result of converting an honest function of type `(S₁) => S₂`, with `T₁ ≤ S₁` and `S₂ ≤ T₂`; or
- part of the library, which we trust.

> In a running program, every value has the type of its expression and every function is honest. So if a call of a function of type `(T₁) => T₂` returns, the result has type `T₂`.

By induction on the number of steps the program has made, not on types or values. Each step keeps both statements true:

- **Creating** a function, or converting one, gives an honest one by definition.
- **Calling a written function** continues with its body, which was checked for every `T₁`. The constants it refers to have their declared types, or reading them is a panic.
- **Calling a converted function** with `a : T₁` makes three steps. Converting `a` gives an `S₁`. The original is honest, so if it returns, it gives an `S₂`. Converting that gives a `T₂`. Both conversions are sound by the first theorem.
- **Reading, comparing and matching** are covered by "Why types stay true" and "Matching". Their arguments go by induction on `v`, so they hold for recursive types as well.

This is why a type may refer to itself in a parameter, as in `type Self = (f: Self) => bigint`: nothing is defined by what a function returns. Such a type allows programs that never end, also without a function that calls itself. The theorem says nothing about them, except that they never produce a false value.

A type without values, such as `type Loop = { next: Loop }`, does no harm either. More conversions from it are allowed than seem reasonable, but there is nothing to convert.

### What the compiler has to do

If a type has finitely many different parts, there are finitely many pairs. The compiler assumes the pair it is checking, follows the rules, and drops the assumption if a condition fails. What remains is a consistent set.

A generic type can have endlessly many parts, as `type N<T> = { v: T; n?: N<T[]> }`. The theorems still hold, but the search for a set may not end. The compiler must never accept a pair because it is tired of looking: the set wouldn't be consistent, and a value could have a false type at the depth where the search stopped. It must not refuse one for this reason either, because the first member of a union that takes a value is defined by the members before it that don't. "Types that grow" says what it does instead.

### What this doesn't show

- It is a proof on paper for the rules, not for the compiler, and it isn't mechanised.
- Generic code is covered as if its type arguments were written out. That sharing versions keeps this is a separate claim.
- Running out of memory or stack is a panic. It can happen in a conversion of very deep data.

Model 10 tests both theorems and fit on random recursive types with functions. It found no false type in 3.6 million conversions, 1.1 million calls and 8 million matched values. With pairs accepted after one level, it fails at once.

## Types that grow

A generic type can contain ever larger versions of itself, as `type N<T> = { v: T; n?: N<T[]> }` contains `N<T[]>`, `N<T[][]>` and so on. The theorems above hold for such types too, but a search through their parts never ends. This section says what the compiler can still find out, and how.

There is one idea behind all of it. A program has finitely many declarations, and what is asked about a growing type depends only on its type arguments. So the compiler doesn't search the parts. It computes, once for each declaration, **what the answer requires of the type arguments**. Nothing may depend on how many levels were looked at, so no limit ever stands for an answer.

The model `16-conditions.mjs` tests conditions and conversions as described here. "What the compiler does today" lists where the compiler does less.

### Which types grow

Draw an arrow from a type parameter `T` to a type parameter `U` wherever `T` occurs in a type argument for `U`. The arrow is **long** if `T` is inside of a record, list, function or generic type there, and short if it is the type argument itself or a member of a union. A type parameter **grows** if it can be reached from a circle of arrows with a long one.

| Declaration | Arrows in a circle | Grows |
| --- | --- | --- |
| `type P<T> = { v: T; n?: P<T> }` | `T` to `T`, short | no |
| `type Swap<A, B> = { v: A; n?: Swap<B, A> }` | `A` to `B` to `A`, short | no |
| `type M<T> = { v: T; n?: M<T \| null> }` | `T` to `T`, short | no, `null` is only added once |
| `type N<T> = { v: T; n?: N<T[]> }` | `T` to `T`, long | yes |
| `type L<T> = { v: T; n?: L<string[]> }` | none | no, although a type is put into a list |

A parameter that doesn't grow takes finitely many values, which can be listed: they are unions of finitely many members, without repetition. The compiler writes them out, as if there were a declaration for each. So the rest of this section is only about parameters that grow, and a type **grows** if it uses one.

### Conditions

The **condition** of a pair of declarations says for which type arguments one converts to the other. It is built from **requirements**, which compare a type parameter with a type, by "and" and "or". For `type O<T> = { v: T; w: string; n?: O<T[]> }`, the condition of `O<S> ≤ N<T>` is `S ≤ T`.

The compiler finds the conditions of all pairs that it meets in rounds. It starts with "yes" for each pair. In each round, it compares the two bodies by the rules under "Conversion":

- A comparison with a type parameter becomes a requirement
- Every other one is taken apart, until only requirements, "yes" and "no" are left. A source that is a union gives an "and", a target that is one an "or".
- A nested use of two declarations gets the condition of that pair from the round before, with the type arguments filled in. What this gives is taken apart as well, so `S[] ≤ T[]` becomes `S ≤ T`.

It ends when a round changes nothing. For example:

```ts
type From<A, B> = { v: A; w: string; n?: From<B, A[]> };
type To<C, D> = { v: C; n?: To<D, C[]> };
```

| Round | `v` requires | `n` requires | Condition of `From<A, B> ≤ To<C, D>` |
| --- | --- | --- | --- |
| 1 | `A ≤ C` | nothing yet | `A ≤ C` |
| 2 | `A ≤ C` | `B ≤ D` | `A ≤ C` and `B ≤ D` |
| 3 | `A ≤ C` | `B ≤ D` and `A[] ≤ C[]`, which is `A ≤ C` | the same, so this is the result |

Each round looks one level deeper: after `k` rounds, the condition says whether there is a difference within `k` levels. Three facts follow.

1. **A condition that a round doesn't change is exact.** The next round would start from the same conditions, so it changes nothing either, and neither does any later one. So the condition holds exactly if there is no difference on any level, and that is what `≤` means: a type has finitely many members to choose from, so a choice that works down to every level also works for all of them. The condition decides both "yes" and "no".
2. **"No" is final in every round.** A difference stays a difference, whatever is below. So a pair can be refused although its condition still changes.
3. **A stricter condition can prove "yes".** Take any conditions, for each pair one. If each of them implies what a round makes of them, then all pairs of types that meet them form a consistent set. So these types convert. The other direction doesn't hold: types that don't meet a stricter condition can still convert.

The third fact helps where the exact condition never settles. For `type V<T> = { v: T | { i: T }; n?: V<T | { i: T }> }` as the source and the target, `S ≤ T | { i: T }` leads to ever larger requirements, but the stricter `S ≤ T` supports itself. To find such a condition, the compiler requires that one member of a union takes the source for all type arguments, and tries the most similar one.

A record that has to be split needs one more step, because its parts can go to different members. With `Kⱼ` and `Xⱼ` for the types in member `j`, `{ kind: K; x: X }` converts to a union of such records if for every set `J` of members, `K` converts to the union of the `Kⱼ` in `J`, or `X` to some `Xⱼ` outside of `J`. This is a condition like any other. A missing optional property counts as one more literal.

### When there is always an answer

> If one of the two types doesn't grow, the rounds end.

Each requirement then compares a type parameter with a part of the type that doesn't grow, or with a union of such parts. There are finitely many, so there are finitely many requirements, and finitely many conditions that can be built from them. Each round only makes a condition stricter, so at some point it stays the same.

Questions about a single type are answered in the same way, with requirements about one parameter:

| Question | Starts with | Requirement |
| --- | --- | --- |
| Does it convert to a type `R` that doesn't grow, or `R` to it? | yes | `T ≤ R′` or `R′ ≤ T`, for the parts `R′` of `R` |
| Does a value fit `R`, or do all of them? | yes | the same for `T` |
| Does it only contain data, as `===` requires? | yes | `T` only contains data |
| Can it contain a function? | no | `T` can contain one |
| Is there a union in which a function needs a label? | no | what `T` adds to the unions in which it is a member |
| Does it satisfy a constraint, without a literal that becomes a number, or a record for a dictionary? | yes | the same for `T` |

"Starts with" follows from the question. If one difference on some level is enough for "no", it starts with "yes", and the other way round. Two questions that differ in one rule are two questions: whether a type argument satisfies a constraint can't be read from how its values are converted, because a record that becomes a dictionary changes no value.

**If both types grow, there needn't be an answer.** DeYoung et al. prove that no algorithm decides this for all types, so requirements can become ever larger. The compiler stops after a fixed number of requirements or rounds, tries a stricter condition, and otherwise calls the comparison **undecided**. In the model, this happens in about one of 1,300 random pairs, and in none if one type doesn't grow.

### What "undecided" means

"Undecided" is neither "yes" nor "no". Which of the two would do harm depends on the question, so each place that asks has to say what it needs:

| Question | Needs | If undecided |
| --- | --- | --- |
| Is this conversion allowed? Does this type argument satisfy its constraint? | yes | error 18200 or 18267 |
| Which member takes the value? Is a member of this union lost? Which handler is chosen? | "yes" for this member and "no" for those before it | error 18200 or 18285 |
| Would a later member of a union keep something that is lost? | "no" | error 18200 |
| Which result does a conditional type have? | yes or no | an error where the type is used, unless both results are the same type |
| Can `===` compare these values? | that there is no function | error 18265 |
| Is one version right for all type arguments? | that no label changes | another version, or error 18242 or 18266 |
| Is this handler never reached? | yes, for an error | no error. The program is right, only less helpful. |

A new question belongs in this table before it is built.

### The code of a conversion

A condition says that a conversion is allowed, but not what it does. Each level can need other code, and there are endlessly many levels. In `N<{ p: 1; q: 2 }>` to `N<{ p: 1 }>`, the first one drops `q` from a record, the second one from each record of a list, the next one from each record of a list of lists.

The levels differ only in the conversions of the type arguments. So there is one function for each pair of declarations, which **receives these conversions as arguments**, and passes larger ones to itself:

```js
const convertN = (v, convertT) => ({ v: convertT(v.v), ...(Object.hasOwn(v, "n") && { n: convertN(v.n, list => list.map(convertT)) }) });
convertN(value, v => ({ p: v.p }));
```

- **What is passed:** a conversion for each part of the two bodies, or of a level below, whose code depends on the type arguments. These parts are found in the same way as the requirements of a condition. If a part is a union and the type arguments decide which member takes the value, the conversion to the whole union is passed. So the choice is made where the types are known, and the function doesn't need a version for each member.
- **A test which member a value belongs to** is passed in the same way if it depends on the type arguments
- **Why it is right:** by induction on the size of the value. The function does the same as the conversion of the bodies with the type arguments filled in, and what it passes on is the conversion of the larger type arguments.
- **When it is possible:** whenever the parts that have to be passed are finitely many. In the model, this was so for every conversion that is allowed.

Nothing is passed where it isn't needed. **A conversion that changes nothing disappears in everything that is built from it**: if `S` to `T` changes nothing, neither does `S[]` to `T[]`. That a whole conversion changes nothing is a question like those above, which starts with "yes". Then no code is emitted. And if an argument would be the same on every level, it is written into the function. Such a conversion is **steady**, as `O<"a">` to `N<string>`, where each level only drops `w`.

### Functions that call themselves with larger types

A generic function that calls itself with a larger type, as `nest` does under "Generic code", is a declaration that grows. What it asks about its type arguments are its tests and conversions, and two type arguments share a version if all questions have the same answers. So a condition is again enough where the number of answers is finite:

> If a function, and every function that it calls, only compares its type parameters with types that don't mention one, finitely many versions are enough.

The answers for a larger type follow from those for the type argument, and there are finitely many combinations. `size` below asks whether `T` fits `(() => string)[]`, and for `[v]`, whether an element, which is a `T`, fits `() => string`. For `[[v]]`, no element can. So it needs a version for the first level, one for the second, and one for all others:

```ts
const size = <T>(v: T, n: bigint): string =>
    n === 0 ? match(v, (names: (() => string)[]) => "functions", rest => "other") : size([v], n - 1);
```

`count`, in "Generic code", isn't covered. It tests a value for `T` itself, so its code contains a test of `T`, which grows. The same goes for a function that converts to or from `T` in a way that changes a value. As for conversions, one function that receives the test as an argument would be enough: `count` would pass the test for `{ inner: T }` to itself, which is built from the one for `T`. This is **proposed**, and only for functions whose versions never end. The others keep their versions, which are faster and can be read more easily. What an argument can't replace is a decision of the compiler, such as whether a function gets a label.

### Types that are computed

All of this relies on one property: filling in a type argument puts it into its places, and changes nothing around it. Conditional types, `T["x"]` and mapped types look *into* the type argument. They can take away what another level has added, and choose by what they find. With both, the declarations of types can compute anything, so not even a question about a single type can always be answered. So what is computed from a type parameter that grows is only covered where the look inside is a question from the table above:

- **A condition `T extends R ? X : Y`, where `R` has no type parameter, no `infer` and doesn't grow:** it asks whether the values of `T` fit `R`, like a handler of `match`. For each member of `T`, all of them fit, none do, or it depends on the value, so this is one more question with finitely many answers. It is answered first, and the declaration counts as one for each answer. In `type Never<T> = { v: T extends { never: "ever" } ? bigint : string; n?: Never<T[]> }`, the answer is "no" for every list, so `Never<string>` converts to `{ v: string; … }` on all levels.
- **A computed type that is only a type argument from outside**, as in `N<T["x"]>` for a `T` of the function around it, is the same on every level. It counts as one more type without known parts.
- Everything else is undecided

### What the compiler does today

The compiler has parts of this. All of its answers are right, but it doesn't always find one:

- **Conversions and constraints:** it looks for a stricter condition, which consists of requirements that all have to hold, with one member chosen for each union (`staticproofs.go`). Instead of writing out the parameters that don't grow, it repeats the proof with the type arguments of the source, and then of the target, kept as they are. "No" comes from a separate search for a difference, on up to 40 levels.
- **Emitted conversions:** those that are steady compile (`staticgrowing.go`), and those whose levels are soon the same type on both sides. Others, whose levels need different code, are error 18200.
- **Functions, labels and `===`:** one search through the declarations finds the function types, unions, classes and open types that occur, and each question uses what it needs (`surveyTypes`). It doesn't look at which type argument has a function, or whether `kind` tells the members of a union apart. For `===`, the fields of each class have to be data too, but not its methods, and a type parameter of the code around the types has to be data by its constraint. Two different types, such as `N<double>` and `N<3>`, are error 18265, because each level compares its numbers in another way.
- **Versions:** it leaves the type argument open on each deeper level, and stops after 50 versions. This finds the versions of `nest`, but not those of `size`.
- **Computed types:** a condition or another computed type in a declaration makes every question undecided
- **Conditional types:** an undecided condition still counts as "no" (ticket 142)

## Consequences for the compiler

- **Unions keep their written order.** TypeScript sorts the members, so that `A | B` and `B | A` are the same type. With `static` they are different types that convert to each other without a copy, unless labels of functions have to change. Only keywords such as `undefined`, `string` and `boolean` have no position, because no conversion depends on it. `double` and `bigint` have one. An inferred union has the order in which its parts appear in the source, and narrowing keeps the order of the declared type.
- **Most comparisons are a plain `===`.** Only objects, arrays, two `double` values that can be `NaN`, and literals next to several types of numbers need more. Reads and spreads need no emitted code, unless a function needs a label.
- **Finding the member of a value** needs a test only if two members of the source convert differently. Data shows it by its contents. A function can't, so the index of its current type is stored with it as a label when it enters a union in which only its type tells two members apart (ADR 0007). The label is then part of the contents.

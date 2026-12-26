# ts-static and research on type systems

ts-static is a language that parses as TypeScript, but whose types are meant to be sound. Values are immutable and have no identity, and conversions can change them: a value converted to a record type loses the properties that the type doesn't declare. This document describes what may interest researchers in type systems and language design, and which problems are open. `type-theory.md` has the full rules.

Three ideas seem to be new:

1. **Ordered unions.** Members can overlap and the first one that fits is chosen, but it is a type error if a later member would keep something that is lost, and if a declared union has an order in which a member can never be the best choice.
2. **Versions shared by answers.** A generic function that tests types is compiled once for all type arguments that give its tests the same answers. This also covers some polymorphic recursion.
3. **Labels only where needed.** Functions can be matched by their type, although only those in ambiguous unions carry anything at runtime.

A fourth section is about recursive generic types. There, our method is that of *parametric subtyping* (DeYoung, Mordido, Pfenning and Das), and only the combination with ordered unions raises new questions.

"New" means that we found nothing earlier as of 2026-12-25. The soundness arguments are proofs on paper, supported by random tests, and not mechanised. They are about the rules: the compiler still has known bugs, see `unsound-rules.md`. Sources marked † are cited from memory. The rules with well-known precedents are under "Notes".

## 1. Ordered unions

A value whose type is a member of the union stays whole. Otherwise it becomes the first member that its static type converts to, and keeps exactly the properties of that member. It is an error if a later member that could also take it would keep something that is lost:

```ts
const a: { x: 1; y: 2; z: 3 } = { x: 1, y: 2, z: 3 };
const b: { x: 1; y: 2 } | { x: 1 } = a; // { x: 1, y: 2 }
const c: { x: 1 } | { y: 2 } = a;       // error, because the second member would keep `y`
```

### Between disjointness and first match

If the members of an untagged union overlap, something has to decide which one a value becomes. We found two usual answers:

| Approach | Examples | Overlapping members |
| --- | --- | --- |
| Forbid the ambiguity | λu (Rehman et al.), Ceylon, Algol 68, Whiley | rejected, or an error where a value is converted |
| Take the first match | Avro, Zod, Serde, Pydantic | accepted, and the programmer has to get the order right. Pydantic's documentation calls the results "surprising". |

ts-static allows the overlap and checks the order. A union is an error when a later member converts to an earlier one, unless both are primitive and the value stays the same:

```ts
type Animal = { name: string };
type Dog = { name: string; bark: string };
type Good = Dog | Animal;
type Bad = Animal | Dog; // error: Dog has to come first
```

A union that is only inferred, or that a type argument creates, can have such an order. A value whose type is a member stays whole there too, because this rule comes before the order. Algol 68 has the closest rule for declared unions: it forbids "incestuous" unions, in which one member can be coerced to another, but in both orders.

### Narrowing without tags

A value has no undeclared properties, so a property that is present belongs to the chosen member. Narrowing by properties is therefore sound without a tag in the data, also across variables that were destructured together:

```ts
const f = (c: { x: 1; y?: "s" } | { y: 2; x?: "t" }) => {
    const { x, y } = c;
    if (y === 2) {
        // x: "t" | undefined
    }
};
const d: { x: 1; z: 3 } = { x: 1, z: 3 };
f(d); // { x: 1 }
```

TypeScript narrows in the same way, but there `y: 2` could still be in the value without being in its type.

### What it costs

**Conversion is neither transitive nor coherent.** `{ x: bigint; y: bigint }` converts to `{ x: bigint }`, and that to `{ x: bigint; y?: string }`, but the first doesn't convert to the last. Where both paths exist, they can differ: `{ x, y }` converted to `{ x; y?: string }` keeps `y`, but loses it on the way through `{ x }`. So a type annotation can change what a program prints. Coherence is usually required (Breazu-Tannen et al.†). We give it up on purpose, as λi and CDuce do.

**Disjoint values aren't enough for overloads.** No value belongs to both `{ x: 1 }` and `{ y: 2 }`, because each requires a property that the other doesn't declare. But a call *converts* its argument, and `{ x: 1, y: 2 }` converts to both. The same holds for `bigint` and `double` with the literal `3`. For a related reason, Rehman et al. define disjointness by common subtypes and not by common values. We choose the signature by the rules for unions, so `{ x: 1, y: 2 }` is an error here and `3` takes the first one. We need disjoint values only to check the body of an overloaded function and to narrow by its result.

**Adding a member at the end isn't always harmless.** One would expect that it never changes a result, because earlier members win. This fails when a record is split by a union of literals, as TypeScript does for discriminated unions:

```ts
type P = { kind: "a" | "b"; x: double };
type Two = { kind: "a" } | { kind: "b" };
type Three = { kind: "a" } | { kind: "b" } | { kind: "a" | "b"; x: double };
const p = (v: P): P => v;
const two: Two = p({ kind: "a", x: 1.0 }); // { kind: "a" }
const three: Three = p({ kind: "a", x: 1.0 }); // { kind: "a", x: 1 }
```

In `Two`, no member takes a `P` whole, so it is split. In `Three`, the new member takes it. What does hold: a new last member never changes the result for a type that some member took whole before.

## 2. Versions shared by answers

Generic functions in ts-static can test types, as in intensional type analysis (Harper and Morrisett). They behave as if their type arguments were written out, but no types are passed at runtime. So a function may have to be compiled several times, and the question is how often.

.NET and Go share code between type arguments with the same memory layout. We share it between type arguments for which every type test and conversion in the function gives the same answer. That can be enough for polymorphic recursion:

```ts
const show = <T>(v: T): string => match(v, (s: string) => s, (f: () => string) => f(), rest => "other");
const nest = <T>(v: T, n: bigint): string => n === 0 ? show(v) : nest({ inner: v }, n - 1);
```

`nest` uses the types `T`, `{ inner: T }`, `{ inner: { inner: T } }` and so on. All but the first are records, for which `show` gives the same answer, so two versions are enough. The compiler finds this by leaving `T` open in `{ inner: T }`: no answer depends on it.

Featherweight Go conservatively rejects programs that need endlessly many instances, and Lutze et al. detect them as cyclic flow. Both count type arguments, not answers. This function has no finite set of versions for us either, and is an error:

```ts
const count = <T>(j: Json, n: bigint): bigint =>
    match(j, (x: T) => n, rest => count<{ inner: T }>(rest, n + 1));
```

**Open:** we have no theorem that sharing keeps the behaviour, only random comparisons with specialised functions. We also don't know whether it can be decided that finitely many versions are enough. The compiler gives up after 50, which hides the question. Partial evaluation† has similar techniques and is the most likely place for earlier work.

## 3. Labels only where needed

JavaScript can't tell a `() => string` from a `() => double`, but `match` can test for them:

```ts
const run = (u: (() => string) | (() => double)): string =>
    match(u, (f: () => string) => f(), (g: () => double) => "number");
```

Known systems store a type with every function (CDuce, Swift), or can't tell functions in a union apart (TypeScript, λu). Here, a function gets a label when it enters a union in which nothing else tells its member apart. The label is the index of a member. All types are compared at compile time, and other functions carry nothing.

The price is that an index is only valid in one union, so moving to another can need a new wrapper.

The label stands for the type that the function was **last converted to**, as in Swift, and not for the type it was written with, as in CDuce. This also keeps the soundness proof simple when types refer to themselves in parameters, as in `type Self = (f: Self) => bigint`. A function has a type by comparison with its current type and not by its behaviour, so induction on the steps of the program is enough, and no logical relation is needed.

## 4. Recursive generic types

A generic type can contain ever larger versions of itself:

```ts
type N<T> = { v: T; n?: N<T[]> };
type O<T> = { v: T; w: string; n?: O<T[]> };
```

Whether `O<S>` converts to `N<T>` leads to `O<S[]>` and `N<T[]>`, then to `O<S[][]>` and `N<T[][]>`, and so on. No pair repeats, so assuming the pairs that are being checked doesn't end the search.

**This can't be decided in general.** DeYoung et al. prove it for records and recursive type constructors, by a reduction from the simulation of processes. Their proof needs only records with required properties, for which our conversion has the same rule. So every compiler for such a language has to reject some correct programs, or accept wrong ones. TypeScript accepts them, by assuming that types are related once they are nested deeply enough.

**Parametric subtyping** is their decidable fragment. For each pair of type constructors, it derives the most general rule whose premises only relate the parameters, here "`O<S> ≤ N<T>` if `S ≤ T`". The rules are found by saturation: the premises of a nested pair are added to those of the pair around it, until nothing changes. This is sound and complete for the fragment, and always ends.

We check type arguments against constraints in the same way, with two differences:

- **Premises can relate a parameter to any type.** Their fragment has no rule for `intlist ≤ list<T>`, whose premise would be `int ≤ T`. Ours accepts it, and also their example of a stack that tracks its own shape, `rstack ≤ stack`, which they give as a correct subtyping outside the fragment. The price is that saturation may not end, so we need a limit, and an error for "undecided". If the proof for all type arguments fails, we try again with the arguments of one side kept as they are. This proves `A<[]> ≤ N<string[]>` for `type A<S> = { v: S; n?: A<S> }`, where only one side grows.
- **Unions and optional properties.** They leave unions to future work. For us, a parameter compared with a union can meet the requirement in several ways. We take the first, which is sound but incomplete.

### What specialisation adds

In parametric subtyping, the rules *define* the relation. With `t<A> = [A, 1]` and `u<B> = [1, B]`, `t<1>` isn't a subtype of `u<1>`, although both are `[1, 1]`. In ts-static, a generic type means the same as its written-out form, so `t<1>` has to convert to `u<1>`. The rules are only a way to prove what the written-out types already determine. Where they fail, the answer is therefore "undecided" and never "no", and the undecidability can't be avoided by choosing another definition.

### What ordered unions add

**"Undecided" is not a safe answer.** For subtyping alone, a compiler can treat it as "no". But the first member that a type converts to is also defined by the members *before* it, to which it does *not* convert. The same holds for the errors about the order of a union, and about a later member that would keep more. If "undecided" counts as "no" there, a value silently becomes a later member. So these places need the answer "no", and have to report an error otherwise. We prove it by a difference within a limited number of levels. Among 12,000 random pairs, 333 were undecided without this search, and all of them differ. With it, and with proofs that keep one side, about one pair in 10,000 stays undecided.

**A proof of `≤` doesn't determine the conversion.** Read as code, a parametric rule is a function that receives the conversions of the type arguments and returns the conversion of the whole. That would compile a conversion between growing types to finitely many functions. But with `type M<T> = { p: string } | T`, the chosen member can depend on the type argument:

| Conversion | Result |
| --- | --- |
| `{ p: "a"; q: bigint }` to `M<{ p: string; q: bigint }>` | the first member, which is an error because the second one would keep `q` |
| `{ p: { p: "a"; q: bigint }; q: bigint }` to `M<{ p: { p: string; q: bigint }; q: bigint }>` | the second member, so `q` is kept |

So one function for each pair of types isn't enough. We compile the case where it is: a conversion is **steady** if every level needs the same code, which becomes one function that calls itself. This is saturation once more, with conversions in the place of premises: a parameter gets the conversion of the first level, and each nested pair has to need the same one. See "The code of a conversion" in [type-theory.md](type-theory.md). Among random pairs of growing types that convert, about 95 % are steady, although `O<{ p: string; q: string }>` to `N<{ p: string }>` isn't.

For the others, a function receives the conversions of the type arguments, and passes larger ones to itself. This is the parametric rule read as code, after all. What makes it work with ordered unions is that a parameter isn't always a pair of type arguments: for `{ p: string } | T`, the conversion to the whole union is passed, and the member was chosen where it was built. Among 10,500 conversions of a random model, 5 % need this, because each level drops something from a larger type, and all others are steady except for 25. The compiler doesn't do it yet.

### One method for all questions

"Types that grow" in [type-theory.md](type-theory.md) describes proofs, differences, searches for functions and versions as one method: compute from the declarations what an answer requires of the type arguments, in rounds, until a round changes nothing. Each part of it has a precedent:

- **Which types grow:** Kennedy and Pierce study class declarations from whose supertypes endlessly many types can be reached. The .NET standard† forbids them, with the same test: a graph of type parameters, and a circle with an edge that puts a parameter inside of another type. We use the test to find out which parameters can be written out, and forbid nothing.
- **Questions about one type:** a declaration is a function from types to types, and the parts of a growing type are a tree that such functions generate, a recursion scheme. Aehlig shows that a finite automaton which only has to avoid failure can be decided on such trees, by computing with finitely many meanings instead of the trees. "Does it convert to this type, which doesn't grow?" is such an automaton. So a comparison with a type that doesn't grow can always be decided, and DeYoung et al. need two types that grow for their proof.
- **Whether two growing types are the same** can be decided as well (Das et al.), but the known procedure takes doubly exponential time. They use an incomplete one, too.
- **Rounds that start with "yes"** are the usual way to compute a largest relation. What the rounds compute here isn't a yes or no, but a condition on the type arguments, as in saturation. Saturation starts with no premises and only adds some. With "or" for unions, a condition that settles is exact, so it also proves "no".

We haven't seen the combination, but each step is standard. In 75,000 random pairs, of which 48,000 have a type that grows, 56 stayed undecided, and none in which one of the types doesn't grow.

## Open problems

- **Sharing versions:** prove that it keeps the behaviour, and find out whether finiteness can be decided. See section 2. There is a fragment: if a function tests only for types without type parameters that don't grow, every test of a type built from `T` reduces to finitely many questions about `T`, so finitely many versions are enough. `nest` is in this fragment, and `count` isn't, because it tests for `T`. See "Functions that call themselves with larger types" in [type-theory.md](type-theory.md). The compiler doesn't use this yet, and no model tests it.
- **Conversions in constant space:** each conversion of a function that can change a value adds a wrapper. Converting one function 32,768 times between `() => { x: double }` and `() => { x: double; y?: string }` overflowed the stack when the result was called. Gradual typing solves this by composing conversions (Herman, Tomb and Flanagan†; Siek, Thiemann and Wadler). Ours can't fail, which makes it easier. But the composed conversion must remember its steps, because going through `{ x }` drops `y`. It becomes urgent when tail calls compile to loops.
- **Mechanisation:** none of the proofs in `type-theory.md` is checked by a machine.

## Notes

### Rules with known precedents

- **Conversions that drop properties:** subtyping as conversion in Breazu-Tannen et al.† and Crary†, and planned for Whiley in 2011. We make the result observable through `===` and printing.
- **First member of a union:** Avro resolves data between two schemas by "the first schema in the reader's union that matches", and ignores undeclared fields. JSON Structure, Zod, Serde (`untagged`) and Pydantic (`left_to_right`) do it at runtime. We do it for every conversion, including functions and generics.
- **Other ways to choose a member:** overload resolution in C++ `std::variant` and C# 15, and the best match, Pydantic's default. Whiley reports an ambiguous coercion. ADR 0004 has our reasons.
- **Splitting records by literals:** TypeScript, pull request 30779. We also split by whether an optional property is missing.
- **Values without identity:** Baker, Whiley, and the shapes of Ballerina
- **Fit by contents:** in Ballerina, a value "looks like" a type if its shape is in the type. There the value stays as it is.
- **`match`:** first match, coverage and a narrowed rest as in XDuce, CDuce and Elixir. Our handlers receive a converted value. Ceylon and λu require disjoint cases instead, but function types are never exclusive for us.
- **Type tests on functions:** in λi, a cast replaces the result type. Swift requires identical parameter and result types: a `() -> String` stored as `() -> Any` is no longer a `() -> String`. We accept every type that the current one converts to.
- **Overloads as intersections:** semantic subtyping (Frisch, Castagna and Benzaken†) and CDuce. They allow overlapping parameters, where the result must have all matching types.
- **Narrowing an argument by the result of a call:** Castagna et al., "Revisiting Occurrence Typing", which also infers the overloads. Typed Racket has stated separately what "true" and "false" prove since 2010.
- **Narrowing one destructured variable by another:** TypeScript 4.6
- **Nominal next to structural types:** Malayeri and Aldrich, Modula-3†. Our nominal types have no subtypes, so the two never mix.
- **`Unmatched<T, Q>`:** the difference `T \ Q` with type variables in CDuce and Elixir, and Xu et al. for records. Ours removes what fits `Q`, not what is a subtype of `Q`.
- **Choosing a member before type arguments are filled in:** C#† and Java† choose overloads in generic code once. Alpuim et al. avoid the question: a type parameter can require that it is disjoint from another type.
- **Generics checked once and compiled per type:** Rust†
- **Constraints as conversions:** Breazu-Tannen et al. translate a bounded type parameter to a function that receives the conversion to the bound. Ours doesn't receive it, so a type argument may only differ from its constraint by properties that are forgotten.
- **Reading a property through a constraint:** with `T extends { size: Size }`, the value has the declared type `Size`, as in Java. In Swift, it has an exact type of its own, the associated type `T.S`. Then a function can return it without another type parameter, but can't compare two of them with `==` or add numbers to one without further constraints. Go has no such reads: a field access on a type parameter is an error. We get the exact type by naming it, as in `<S extends Size>(product: { size: S }): S`.
- **Lower bounds:** Scala's `U >: T` and Java's† `? super T`. We don't need them for functions, because a call converts its arguments, also inside lists.
- **Changing one property of a `T`:** Robinson and Tennent showed in 1988 that bounded quantification can't type it as a function from `T` to `T`, because in their model, such a function can only return its argument. Wand's answer was a type for "all other fields", a row. With us, the result has another type, `Omit<T, "y"> & { y: double }`.
- **Recursive types:** conversion as the largest consistent relation, and an algorithm that assumes the pair it checks, are from Amadio and Cardelli, and Brandt and Henglein†. Types of finite values, defined by induction, are as in CDuce. For ever larger types, see section 4. Soundness by induction on the steps of a program is from Wright and Felleisen†, and Siek, Thiemann and Wadler for gradual typing.
- **Exact literals:** Go's untyped constants and Zig's `comptime_int`

### Smaller variations that may be new

- **A literal type that knows more than its value.** `0.10000000000000000001` has the value of `0.1`, but converts to another `decimal`. Go keeps constants exact only until they are stored in a variable. With us, the exact number stays in the type.
- **Fit with a veto by optional properties.** `{ x: 1, y: 2 }` fits `{ x: bigint }` but not `{ x: bigint; y?: string }`, although `y` could be dropped. Zod and Ballerina also reject it. We haven't seen described that this follows from the conversion rules and makes conversion non-transitive.

### Alternatives that we rejected

- **Always split records first**, and choose the first member for each part. Then adding a member at the end never changes a result. But a member keeps its own values only if `{ kind: "a" } | { kind: "a" | "b"; x: double }` becomes an error, which is allowed today. It isn't enough to report a member that converts to the earlier ones taken together: with `{ kind: string; x: double }` as the third member of `Three`, the result changes as well.
- **Require that no plain type converts to two signatures** of an overloaded function. Then their order wouldn't matter, but overloads for `bigint` and `double` would be errors.

### Extending this comparison

- Include Elixir's set-theoretic type system (Castagna, Duboc and Valim). It has unions, negation (`a and not list()`), narrowing by patterns, and checks for unreachable and missing branches, which is close to `match`.
- Read the papers themselves, not only search results. If a tool can't read a PDF, convert it to text first, on macOS for example with a small Swift script that uses PDFKit.
- Where a language is installed, such as Go or Swift, run the question in it. That was more reliable than its documentation.

## Sources

Sources marked † are cited from memory. The others were opened and checked, some only in part, as noted.

**Papers**

- Aehlig: [A Finite Semantics of Simply-Typed Lambda Terms for Infinite Runs of Automata](https://lmcs.episciences.org/1232), LMCS 2007 (abstract only)
- Alpuim, Oliveira, Shi: [Disjoint Polymorphism](https://i.cs.hku.hk/~bruno/papers/ESOP2017.pdf), ESOP 2017 (abstract only)
- Amadio, Cardelli: [Subtyping Recursive Types](https://microsoft.com/en-us/research/wp-content/uploads/2016/02/srt.a4.pdf), TOPLAS 1993 (abstract only)
- Baker: Equal Rights for Functional Objects, OOPS Messenger 1993 (abstract only)
- Benzaken, Castagna, Frisch: [CDuce: An XML-Centric General-Purpose Language](https://www.irif.fr/~gc/papers/icfp03.pdf), ICFP 2003
- Brandt, Henglein†: Coinductive Axiomatization of Recursive Type Equality and Subtyping, Fundamenta Informaticae 1998
- Breazu-Tannen, Coquand, Gunter, Scedrov†: [Inheritance as Implicit Coercion](https://doi.org/10.1016/0890-5401(91)90055-7), Information and Computation 1991. The translation of bounded type parameters is from their [announcement of 1988](https://seas.upenn.edu/~sweirich/types/archive/1988/msg00119.html), which was read.
- Castagna: [Programming with Union, Intersection, and Negation Types](https://arxiv.org/pdf/2111.03354), 2024. Section 4.2 covers type tests on functions.
- Castagna, Duboc, Valim: [The Design Principles of the Elixir Type System](https://arxiv.org/pdf/2306.06391), 2023
- Castagna, Lanvin, Laurent, Nguyen: [Revisiting Occurrence Typing](https://arxiv.org/pdf/1907.05590), Science of Computer Programming 2022
- Crary†: [Typed Compilation of Inclusive Subtyping](https://doi.org/10.1145/351240.351247), ICFP 2000
- Das, DeYoung, Mordido, Pfenning: [Nested Session Types](https://arxiv.org/abs/2010.06482), ESOP 2021 (abstract and excerpts only)
- DeYoung, Mordido, Pfenning, Das: [Parametric Subtyping for Structural Parametric Polymorphism](https://arxiv.org/pdf/2307.13661), POPL 2024 (without the appendix). Section 2.3 has the proof of undecidability, sections 3 and 5 the fragment and its algorithm.
- Ellis, Zhu, Yoshida, Song: [Generic Go to Go](https://arxiv.org/pdf/2208.06810), 2022
- Frisch, Castagna, Benzaken†: Semantic Subtyping, JACM 2008
- Griesemer et al.: [Featherweight Go](https://arxiv.org/pdf/2005.11710), OOPSLA 2020. Section 5.3 covers programs that need endlessly many versions.
- Harper, Morrisett: [Compiling Polymorphism Using Intensional Type Analysis](https://doi.org/10.1145/199448.199475), POPL 1995 (record only)
- Herman, Tomb, Flanagan†: Space-Efficient Gradual Typing, TFP 2007
- Hosoya, Pierce: [XDuce](https://www.cis.upenn.edu/~bcpierce/papers/xduce-toit.pdf), TOIT 2003 (excerpts only)
- Huang, Oliveira: [A Type-Directed Operational Semantics for a Calculus with a Merge Operator](https://i.cs.hku.hk/~bruno/papers/merge_ecoop2020.pdf), ECOOP 2020. This is λi.
- Kennedy, Syme: [Design and Implementation of Generics for the .NET CLR](https://web.eecs.umich.edu/~bchandra/courses/papers/Kennedy_Generics.pdf), PLDI 2001
- Kennedy, Pierce: [On Decidability of Nominal Subtyping with Variance](https://repository.upenn.edu/cis_papers/671/), FOOL/WOOD 2007 (abstract only)
- Lutze, Schuster, Brachthäuser: [The Simple Essence of Monomorphization](https://se.cs.uni-tuebingen.de/publications/lutze25simple/), OOPSLA 2025 (excerpts only)
- Malayeri, Aldrich: [Integrating Nominal and Structural Subtyping](https://doi.org/10.1007/978-3-540-70592-5_12), ECOOP 2008 (abstract only)
- Rehman, Huang, Xie, Oliveira: [Union Types with Disjoint Switches](https://doi.org/10.4230/LIPIcs.ECOOP.2022.25), ECOOP 2022. This is λu, and also describes Ceylon.
- Robinson, Tennent: [Bounded quantification and record-update problems](https://www.seas.upenn.edu/~sweirich/types/archive/1988/msg00148.html), and the [answer by Wand](https://www.seas.upenn.edu/~sweirich/types/archive/1988/msg00150.html), Types mailing list 1988
- Siek, Thiemann, Wadler: [Blame and Coercion](https://homepages.inf.ed.ac.uk/wadler/papers/coercions-jfp/coercions-jfp.pdf), JFP
- Tobin-Hochstadt, Felleisen: [Logical Types for Untyped Languages](https://www2.ccs.neu.edu/racket/pubs/icfp10-thf.pdf), ICFP 2010
- Wright, Felleisen†: A Syntactic Approach to Type Soundness, Information and Computation 1994
- Xu, Huang, Oliveira: [Making a Type Difference](https://i.cs.hku.hk/~bruno/papers/popl23making.pdf), POPL 2023

**Languages and formats**

- Algol 68: [Incestuous Union](https://jemarch.net/a68-jargon/Incestuous-Union.html), which quotes section 4.7.1 of the Revised Report
- Avro: [Schema Resolution](https://avro.apache.org/docs/1.11.1/specification/#schema-resolution)
- Ballerina: [Language Specification 2024R1](https://ballerina.io/spec/lang/2024R1/)
- C++: [`std::variant`](https://en.cppreference.com/w/cpp/utility/variant/variant)
- C# 15: [Unions](https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/proposals/csharp-15.0/unions)
- Go: [Specification](https://go.dev/ref/spec#Constants), and the design for [sharing by memory layout](https://go.googlesource.com/proposal/+/HEAD/design/generics-implementation-gcshape.md) (excerpts only)
- JSON Structure: [Why Union Order Matters](https://json-structure.org/2026/09/14/why-union-order-matters.html)
- Pydantic: [Unions](https://docs.pydantic.dev/latest/concepts/unions/)
- Serde: [Enum representations](https://serde.rs/enum-representations.html)
- Java 11 and Go: the examples about constraints were run. Go: [issue 51576](https://golang.org/issue/51576) (search result only)
- Scala: [Lower Type Bounds](https://docs.scala-lang.org/tour/lower-type-bounds.html) (search result only)
- Swift: [Dynamic Casting](https://github.com/swiftlang/swift/blob/main/docs/DynamicCasting.md#functions). The example was also run, and so was the one about associated types.
- TypeScript: [pull request 30779](https://github.com/microsoft/TypeScript/pull/30779), [release notes of 4.6](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-6.html)
- Whiley: [Implicit Coercions in Whiley](https://whileydave.com/2011/07/21/implicit-coercions-in-whiley/), and [Language Specification](https://whiley.org/pdfs/WhileyLanguageSpec.pdf), section 9.6.4
- Zig: [Language Reference](https://ziglang.org/documentation/master/)
- Zod: [Unions](https://zod.dev/api)

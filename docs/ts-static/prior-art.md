# Prior art of the ts-static type theory

This compares the rules in `type-theory.md` with the literature and with other languages, as of 2026-12-24. It lists what the comparison says against our rules, where each rule was done before, and what seems to be new.

Sources marked † are cited from memory. All others were opened and checked. "New" means that we found nothing earlier, which is weaker than knowing that nothing exists.

## Summary

- Most rules have a close precedent. The central one, converting to the first member that fits and dropping undeclared properties, is how Avro has resolved schemas for years.
- Two statements in `type-theory.md` were false and are corrected. One cost is still open. As far as we can tell, none of them makes a type false.
- Three ideas seem to be new: the order-sensitive check that makes "first member" safe, labels only where static types can't be told apart, and sharing versions of generic functions by the answers of their type tests.

## Problems found

### Adding a member at the end can change a result

"Members that lose their own values" and ADR 0004 used to say that it never does. This fails when a record is split by a union of literals, because a new member can take the record whole:

```ts
type P = { kind: "a" | "b"; x: double };
type Two = { kind: "a" } | { kind: "b" };
type Three = { kind: "a" } | { kind: "b" } | { kind: "a" | "b"; x: double };
const p = (v: P): P => v;
const two: Two = p({ kind: "a", x: 1.0 }); // { kind: "a" }
const three: Three = p({ kind: "a", x: 1.0 }); // { kind: "a", x: 1 }
```

The compiler accepts this and prints these results. Model 5 can't find it, because its conversions don't split records. Model 10 does.

**Decided:** the statement is limited to types that some member took whole before, which changes no behaviour. The alternative was to always split first, and choose the first member for each part. Then the statement holds. But a member keeps its own values only if `{ kind: "a" } | { kind: "a" | "b"; x: double }` becomes an error, which is allowed today.

Reporting a member that converts to the earlier ones taken together isn't enough: with `{ kind: string; x: double }` as the third member, the result changes as well.

### An argument can fit several overloads

"Overloaded functions" used to say that an argument of a plain type fits at most one signature, because the parameter types are exclusive. But exclusive means that no *value belongs* to both types, while a call *converts* its argument:

| Parameter types | Exclusive | Argument that converts to both |
| --- | --- | --- |
| `{ x: 1 }` and `{ y: 2 }` | yes, each requires a property that the other doesn't declare | `{ x: 1, y: 2 }` |
| `bigint` and `double` | yes, different nominal types | `3` |

So the order of the signatures matters, or the call is ambiguous. Rehman et al. define disjoint types by their common *subtypes*, not their common values, for this reason. With conversions, the counterpart is: no plain type converts to both.

**Decided:** the first signature that the argument converts to is chosen, as for unions. This keeps overloads for `bigint` and `double`. The alternative was to require that no plain type converts to both, which makes both rows of the table errors. Creating a function and narrowing by its result still need exclusive types.

### Wrappers of functions can pile up

Each conversion of a function that can change a value adds a wrapper, and nothing removes one. A program that converted the same function 32,768 times between `() => { x: double }` and `() => { x: double; y?: string }` overflowed the stack when it called the result.

This is a known problem of contracts and gradual typing. Herman, Tomb and Flanagan† solved it by storing a composed conversion instead of a chain, and Siek, Thiemann and Wadler give a version that is ready to implement. Ours would be easier, because no conversion can fail. The composed one must keep all steps: going through `{ x }` drops `y`, which the direct conversion wouldn't.

It matters most from milestone 3 on, when tail calls become loops that can run without limit.

### Recursive types weren't covered

`type-theory.md` now has a section with two theorems. Its parts are all known:

- **Conversion as the largest consistent relation**, and an algorithm that assumes the pair it checks: Amadio and Cardelli, Brandt and Henglein†
- **Types of finite values**, defined by induction although the types are infinite: semantic subtyping, as in CDuce
- **Soundness by induction on the steps of a program**, with converted functions as values that carry their types: Wright and Felleisen†, and Siek, Thiemann and Wadler for gradual typing. A logical relation, as an earlier version of this document suggested, isn't needed, because a function has a type by its label and not by its behaviour.

### The result depends on the path

`{ x, y }` converted to `{ x; y?: string }` keeps `y`, but loses it on the way through `{ x }`. The literature calls the opposite *coherence* and usually requires it (Breazu-Tannen et al.†). We give it up on purpose. `type-theory.md` says so for `≤`, but not the consequence: adding a type annotation can change what a program prints. λi and CDuce accept the same.

## Prior art by rule

| Rule | Earlier work | Difference |
| --- | --- | --- |
| A conversion drops undeclared properties | Subtyping as conversion: Breazu-Tannen et al.†, Crary†. Whiley planned `{int x, int y}` to `{int y}` in 2011. | None in the idea. We make the result observable through `===` and printing. |
| A union value becomes the first member that its type converts to | **Avro**: "The first schema in the reader's union that matches", also for each member of a union, with undeclared fields ignored. At runtime: Zod, Serde (`untagged`), Pydantic (`left_to_right`), JSON Structure. | Avro resolves data between two schemas. We do it for every conversion in a language, including functions and generics. |
| A later member that converts to an earlier one is an error | **Algol 68** forbids "incestuous" unions, in which one member can be coerced to another. | Algol 68 forbids both orders. We allow `Dog \| Animal`. |
| Alternatives to the first member | Whiley reports an ambiguous coercion. C++ `std::variant` and C# 15 choose by overload resolution, and Pydantic by default the best match. | ADR 0004 considered and rejected both kinds. |
| Records are split by unions of literals | TypeScript (pull request 30779) | We also split by whether an optional property is missing. |
| Values have no identity, and `===` compares contents | Baker, "Equal Rights for Functional Objects"; Whiley; Ballerina's shapes | None |
| A value fits a type by its contents | **Ballerina**: a value "looks like" a type if its shape is in the type. | There the value stays as it is. Ours loses its undeclared properties. |
| `match` takes the first handler that fits, checks that all cases are covered, and narrows the rest | XDuce and CDuce, with the remaining type computed as a difference; Elixir | Our handler receives a converted value. |
| Alternative to the first handler | Ceylon and Rehman et al. require disjoint cases, so that their order doesn't matter. | We need the order, as function types are never exclusive. |
| Functions are matched by a type stored with them | CDuce tests the type that a function was written with. In λi, a cast replaces the result type. **Swift** goes by the type it was last converted to: a `() -> String` stored as `() -> Any` is no longer a `() -> String`. | Swift requires identical parameter and result types. We accept every type that the current one converts to. |
| Overloads as intersections, checked for each signature | Semantic subtyping (Frisch, Castagna and Benzaken†), CDuce | They allow overlapping parameters, where the result must have all matching types. |
| Testing the result of an overloaded function narrows its argument | **Castagna et al., "Revisiting Occurrence Typing"**, which also infers these overloads | None in the idea. Typed Racket has stated separately what "true" and "false" prove since 2010. |
| Narrowing one destructured variable by another | TypeScript 4.6 | We can state it as sound, because a value belongs to one member. |
| Nominal types next to structural ones | Malayeri and Aldrich, Modula-3† | Ours have no subtypes, so the two never mix. |
| `Unmatched<T, Q>` | The difference `T \ Q` with type variables in CDuce and Elixir; Xu et al. for records | It removes what fits `Q`, not what is a subtype of `Q`. |
| The member is chosen before type arguments are filled in | C#† and Java† choose overloads in generic code once. Alpuim et al. avoid the question: a type parameter can require that it is disjoint from another type. | None in the idea |
| Generics behave as if written out, but are checked once | Rust† | We allow type tests in them, as intensional type analysis does (Harper and Morrisett). |
| Exact literals that convert if the value can be represented | Go's untyped constants, Zig's `comptime_int` | See "Smaller variations". |

## What seems to be new

### Order as a checked part of the type

Systems that take the first member leave its dangers to the programmer. Pydantic's documentation calls the results "surprising", and Zod's shows an option that silently strips a property. Languages that care about ambiguity forbid the overlap instead, as Algol 68, Whiley and Ceylon do.

We found no system between the two: overlaps are allowed, the order decides, and exactly those orders are errors in which a member would lose its own values. Because a value then has only the properties of one member, the usual narrowing is sound without tags in the data.

### Labels only where static types can't be told apart

Known systems store a type with every function (CDuce, Swift), or can't tell functions in a union apart (TypeScript, λu). We store the index of a member, only on functions that enter a union in which nothing else decides. All comparisons of types happen at compile time.

The price is that an index is only valid in one union, so moving to another one can need a new wrapper.

### Versions shared by the answers of type tests

.NET and Go share code between type arguments with the same memory layout. We share it if every type test and conversion in the function gives the same answer.

This also accepts some functions that call themselves with ever larger types, such as `nest`. Featherweight Go rejects all of these by a conservative check, and Lutze et al. as cyclic flow. We found no precise description of our approach. Partial evaluation† has similar techniques, and is the most likely place for an earlier one.

What is missing is a theorem. We don't know whether it can be decided that finitely many versions are enough, and the limit of 50 hides the question.

### Smaller variations

- **A literal type that knows more than its value.** `0.10000000000000000001` has the value of `0.1`, but converts to another `decimal`. Go keeps constants exact too, but only until they are stored in a variable. With us, the exact number stays in the type.
- **Fit with a veto by optional properties.** `{ x: 1, y: 2 }` fits `{ x: bigint }` but not `{ x: bigint; y?: string }`, although `y` could be dropped. Zod and Ballerina also reject it. That it follows from the conversion rules, and makes `≤` non-transitive, is the part we haven't seen described.

Each of these is small. What is most distinctive is the combination: exact values, ordered unions and no runtime types, in a language that parses as TypeScript.

## Extending this comparison

- Include Elixir's set-theoretic type system (Castagna, Duboc and Valim, see "Sources"). It has unions, negation (`a and not list()`), narrowing by patterns, and checks for unreachable and missing branches, which is close to `match`.
- Read the papers themselves, not only search results. If a tool can't read a PDF, convert it to text first, on macOS for example with a small Swift script that uses PDFKit.
- Where a language is installed, such as Go or Swift, run the question in it. That was more reliable than its documentation.

## Sources

**Papers**

- Alpuim, Oliveira, Shi: [Disjoint Polymorphism](https://i.cs.hku.hk/~bruno/papers/ESOP2017.pdf), ESOP 2017 (abstract only)
- Amadio, Cardelli: [Subtyping Recursive Types](https://microsoft.com/en-us/research/wp-content/uploads/2016/02/srt.a4.pdf), TOPLAS 1993 (abstract only)
- Baker: Equal Rights for Functional Objects, OOPS Messenger 1993 (abstract only)
- Benzaken, Castagna, Frisch: [CDuce: An XML-Centric General-Purpose Language](https://www.irif.fr/~gc/papers/icfp03.pdf), ICFP 2003
- Brandt, Henglein†: Coinductive Axiomatization of Recursive Type Equality and Subtyping, Fundamenta Informaticae 1998
- Breazu-Tannen, Coquand, Gunter, Scedrov†: [Inheritance as Implicit Coercion](https://doi.org/10.1016/0890-5401(91)90055-7), Information and Computation 1991
- Castagna: [Programming with Union, Intersection, and Negation Types](https://arxiv.org/pdf/2111.03354), 2024. Section 4.2 covers type tests on functions.
- Castagna, Duboc, Valim: [The Design Principles of the Elixir Type System](https://arxiv.org/pdf/2306.06391), 2023
- Castagna, Lanvin, Laurent, Nguyen: [Revisiting Occurrence Typing](https://arxiv.org/pdf/1907.05590), Science of Computer Programming 2022
- Crary†: [Typed Compilation of Inclusive Subtyping](https://doi.org/10.1145/351240.351247), ICFP 2000
- Ellis, Zhu, Yoshida, Song: [Generic Go to Go](https://arxiv.org/pdf/2208.06810), 2022
- Frisch, Castagna, Benzaken†: Semantic Subtyping, JACM 2008
- Griesemer et al.: [Featherweight Go](https://arxiv.org/pdf/2005.11710), OOPSLA 2020. Section 5.3 covers programs that need endlessly many versions.
- Harper, Morrisett: [Compiling Polymorphism Using Intensional Type Analysis](https://doi.org/10.1145/199448.199475), POPL 1995 (record only)
- Herman, Tomb, Flanagan†: Space-Efficient Gradual Typing, TFP 2007
- Hosoya, Pierce: [XDuce](https://www.cis.upenn.edu/~bcpierce/papers/xduce-toit.pdf), TOIT 2003 (excerpts only)
- Huang, Oliveira: [A Type-Directed Operational Semantics for a Calculus with a Merge Operator](https://i.cs.hku.hk/~bruno/papers/merge_ecoop2020.pdf), ECOOP 2020. This is λi.
- Kennedy, Syme: [Design and Implementation of Generics for the .NET CLR](https://web.eecs.umich.edu/~bchandra/courses/papers/Kennedy_Generics.pdf), PLDI 2001
- Lutze, Schuster, Brachthäuser: [The Simple Essence of Monomorphization](https://se.cs.uni-tuebingen.de/publications/lutze25simple/), OOPSLA 2025 (excerpts only)
- Malayeri, Aldrich: [Integrating Nominal and Structural Subtyping](https://doi.org/10.1007/978-3-540-70592-5_12), ECOOP 2008 (abstract only)
- Rehman, Huang, Xie, Oliveira: [Union Types with Disjoint Switches](https://doi.org/10.4230/LIPIcs.ECOOP.2022.25), ECOOP 2022. This is λu, and also describes Ceylon.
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
- Swift: [Dynamic Casting](https://github.com/swiftlang/swift/blob/main/docs/DynamicCasting.md#functions). The example was also run.
- TypeScript: [pull request 30779](https://github.com/microsoft/TypeScript/pull/30779), [release notes of 4.6](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-6.html)
- Whiley: [Implicit Coercions in Whiley](https://whileydave.com/2011/07/21/implicit-coercions-in-whiley/), and [Language Specification](https://whiley.org/pdfs/WhileyLanguageSpec.pdf), section 9.6.4
- Zig: [Language Reference](https://ziglang.org/documentation/master/)
- Zod: [Unions](https://zod.dev/api)

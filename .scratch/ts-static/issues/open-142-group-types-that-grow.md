# Types that grow

Status: ready-for-agent
Kind: group
Priority: normal. Step 1 is high, because a rule isn't checked.
Blocked by: 136 (conditional types that ask about fit) for step 4 only

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Types that grow", prior art section 4, tickets 71, 74 and 94, and the tickets in the table below

This ticket covers the whole topic. A new problem with types that grow is added here, not in a ticket of its own, as long as this one is open.

## Problem

**Since ticket 152** (2026-12-26): program 2 compiles, because `{ p: string; q: bigint }` is a member of the union and stays whole. The other programs are still errors, so step 3 is needed for program 1 and for `N<{ p: 1; q: 2 }>` to `N<{ p: 1 }>`.

The compiler has several searches for types that grow, each with limits of its own, and each covers a part. These programs are right, but errors. In each of them, only finitely many levels differ:

```ts
// 1. The first level drops `q`, and all others change nothing: error 18200
type Row<S, T> = { v: S; n?: Row<T, T[]> };
type Line<S, T> = { v: S; n?: Line<T, T[]> };
const line = (row: Row<{ p: 1; q: 2 }, 3>): Line<{ p: 1 }, 3> => row;

// 2. Only the first level is taken by `{ p: string }`: error 18200
type Texts<T> = { v: T; n?: Texts<T[]> };
type Marked<T> = { v: { p: string } | T; n?: Marked<T[]> };
const mark = (texts: Texts<{ p: string; q: bigint }>): Marked<{ p: string; q: bigint }> => texts;

// 3. No list has a `never`, so `v` is a `string` on every level: errors 18267, 18200, and 2589 without a place
type Never<T> = { v: T extends { never: "ever" } ? bigint : string; n?: Never<T[]> };
type Strings<T> = { v: string; n?: Strings<T[]> };
type Needs<X extends Strings<string>> = [X];
type Checked = Needs<Never<string>>;
const strings = (x: Never<string>): Strings<string> => x;

// 4. Three versions are enough: error 18242
const size = <T>(v: T, n: bigint): string =>
    n === 0 ? match(v, (names: (() => string)[]) => "functions", rest => "other") : size([v], n - 1);
```

Checked on 2026-12-26 with 248acafb9a, while another change to `equality.go` had begun.

Since ticket 135, a comparison can also need versions for ever larger types. This is error 18242, because every level compares a larger type:

```ts
// 5. Before, one version was right for every type argument
const nest = <T extends Data, U extends Data>(a: T, b: U, depth: bigint): boolean => a === b || depth > 0 && nest([a], [b], depth - 1);
```

Each version compares lists of another depth, whose innermost elements widen or not. Only a comparison that is passed as an argument could cover it, as in step 7. A `T` next to a fixed `double` is no problem, because a list never equals one.

## Decided

By the user on 2026-12-26:

- All steps are built, not only the conditions, so that the topic is covered once
- The method is the one in the type theory, "Types that grow"
- Step 3 passes conversions as arguments, which reverses a decision of ticket 71. There is one function for each pair of declarations, instead of one for each kind of level.
- **What can't be decided after these steps is an error, never a silent "no".** So a conditional type whose condition is undecided is an error where the type is used, which names the two types. If the condition only appears when a call fills in `T`, the error is at the call.
  - The same holds for `[T] extends [Q]`, `infer`, `Exclude` and `Extract`, and for conditions inside of other types
  - No error if both results are the same type, and none while `T` is unknown in a generic function: the condition stays open there
  - Rejected: both results, because `"texts" | "other"` would also mean that the answer depends on the value (ticket 134), and because it accepts wrong values where the type is a parameter. Leaving the type open, because the error would appear far from the cause.

- **Where versions would never end, a function receives the test as a hidden argument** (steps 6 and 7), and the conversion that belongs to it, and passes a larger one to itself. Everywhere else, versions stay.
  - Such a function can't be stored while it is generic, as today (error 18241). An argument doesn't help, because the caller only sees the type, which doesn't say what the function asks about `T`. Descriptions of types at runtime could, see ticket 39.
  - A label can't be replaced by an argument, so a function that needs another one on each level stays an error
  - Rejected: hidden arguments for all generic functions, which are slower, and leaving the error. A program can still pass a test of its own.

## Steps

| Step | What | Files | Programs |
| --- | --- | --- | --- |
| 1 | Find out which type parameters grow by the circles of type parameters. Conditions with "and" and "or", computed in rounds. A stricter condition and the search for a difference only help where the rounds don't settle, see "The third step". Whether a type argument satisfies a constraint is a question of its own. | `staticproofs.go` | tickets 122 and 133 |
| 2 | All other searches use the same list of growing parameters and the same table of what "undecided" means, instead of a type nested 5 times (`maxNestedInstantiations`). `kind` tells members of a union apart. A computed type that is only a type argument from outside is a type without known parts. | `labels.go`, `equality.go`, `fits.go` | tickets 46 and 131 |
| 3 | Conversions between types that grow receive the conversions of the type arguments. No code if nothing changes, and no arguments if they are the same on every level. | `staticgrowing.go`, `transformers/tstransforms/conversions.go` | programs 1 and 2, `N<{ p: 1; q: 2 }>` to `N<{ p: 1 }>` |
| 4 | Conditions `T extends R` with a fixed `R` in a type that grows. Every other computed type gives an error with a place. | `staticproofs.go`, `labels.go`, `versions.go` | program 3, ticket 95 |
| 5 | Versions by answers | `versions.go` | program 4 |
| 6 | A function that tests a value for a `T` that grows receives the test and its conversion. After step 3. | `versions.go`, `match.go`, `transformers/tstransforms/conversions.go` | `count` in the type theory |
| 7 | `===` between growing types that compare their numbers differently, and between ever larger `T` and `U`, receives the comparison of the type arguments. After step 3. | `equality.go`, `versions.go` | program 5, `History<double>` with `History<3>` (error 18265) |

Each step can be committed on its own. The tickets in the table keep their programs, causes and "Done when" lists, and are closed with their step.

## The third step

```ts
type History<S> = { value: S; previous?: History<S | { changed: S }> };
```

Almost all pairs that model 16 leaves undecided grow through such a union. The rule "`S` converts to `S'`" proves them, because it also holds one level down. The model's search for a stricter condition misses it in some pairs: a parameter that doesn't grow was already replaced by its type argument, so no rule can mention it.

Tried on 2026-12-26 in a copy of model 16. If the first two steps fail, all type parameters stay open, and each pair of declarations gets a set of rules "one parameter of the source converts to one of the target", in either direction. There are finitely many sets, and smaller ones are tried first. If each set implies what the bodies need, and the type arguments meet the first one, the answer is a proven "yes". Of 24,000 random pairs, 1 was undecided instead of 22. Four of the 21 new answers could be checked by writing the types out, and the others were too large.

Step 1 adds this to the compiler and to model 16, and corrects the numbers in the type theory.

## Where else arguments could replace versions

Explored on 2026-12-26. The rule that follows: use an argument where the number of versions has no end, and nowhere else.

| Place | With arguments | Result |
| --- | --- | --- |
| Tests of a growing `T`, `===` between growing types | programs compile that no number of versions covers | steps 6 and 7 |
| Generic classes, not designed yet | `new Box<X>()` knows the type argument, and the methods don't. The instance could keep the conversions that its methods need. Versions can't do this, unless each type argument gives a class of its own. | consider it when classes get type parameters |
| An argument after a spread that needs another conversion for each place (error 18279) | no hidden argument, but a similar idea: the emitted code chooses one of several known conversions by the length of the spread | a separate question, not part of this ticket |
| Generic functions with several versions | no program more, but slower. In a small measurement, converting 200,000 records took 2.4 times as long with 6 types that share a function, and 1.5 times with one. | no |
| Generic functions of other files | no copies and no hidden exports such as `__prefix`. But which arguments a function needs still follows from its body, so files depend on each other as today. 22 of the static tests have versions at all. | no |
| Storing a function that is still generic (error 18241) | doesn't help: the type `<T>(v: T) => string` doesn't say which arguments the function behind it needs, and the call has to pass them. That needs a description of the type at runtime (ADR 0006). | no |
| Conversions of the same type with other type arguments, such as `Tree<A>` and `Tree<B>` | less code, slower, and harder to read | no |
| Labels of functions | a label is a number that the compiler writes at a place. No conversion of a type argument contains it. | no |

## Stays an error

- Two growing types whose comparison stays undecided. No algorithm can decide all of them. In model 16, it is one random pair in 1,300, and about one in 24,000 with the third step.
- `T["x"]`, `infer` and mapped types over the keys of a parameter that grows, inside of a declaration
- A function that needs another label on each level

## Done when

- [ ] The five programs and `count` compile, with printed output, and so does `N<{ p: 1; q: 2 }>` to `N<{ p: 1 }>`
- [ ] The "Done when" lists of tickets 46, 95, 122, 131 and 133 are met
- [ ] Every limit in the searches ends in the answer that the table of the type theory gives, and a comment says so
- [ ] No undecided question is answered silently. Each row of that table has a test, also for conditional types.
- [ ] Error 2589 never appears for a type that grows, also not without a place
- [ ] Models 14 and 15 find no difference, and model 14 leaves no pair undecided in which one type doesn't grow
- [ ] A model covers versions of functions that call themselves with larger types, and conditional types
- [ ] Records that are split are covered by model 16
- [ ] "What the compiler does today" in the type theory is gone, or lists only what "Stays an error" does

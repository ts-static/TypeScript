# Types that grow

Status: needs-triage
Priority: normal. Step 1 is high, because a rule isn't checked.
Blocked by: 134 (conditional types and `match`) for step 4 only

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Types that grow", prior art section 4, tickets 71, 74 and 94, and the tickets in the table below

This ticket covers the whole topic. A new problem with types that grow is added here, not in a ticket of its own, as long as this one is open.

## Problem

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

## Decided

By the user on 2026-12-26:

- All steps are built, not only the conditions, so that the topic is covered once
- The method is the one in the type theory, "Types that grow"

## Steps

| Step | What | Files | Programs |
| --- | --- | --- | --- |
| 1 | Find out which type parameters grow by the circles of type parameters. Conditions with "and" and "or", computed in rounds. A stricter condition and the search for a difference only help where the rounds don't settle. Whether a type argument satisfies a constraint is a question of its own. | `staticproofs.go` | tickets 122 and 133 |
| 2 | All other searches use the same list of growing parameters and the same table of what "undecided" means, instead of a type nested 5 times (`maxNestedInstantiations`). `kind` tells members of a union apart. A computed type that is only a type argument from outside is a type without known parts. | `labels.go`, `equality.go`, `fits.go` | tickets 46 and 131 |
| 3 | Conversions whose levels need different code | `staticgrowing.go` | programs 1 and 2 |
| 4 | Conditions `T extends R` with a fixed `R` in a type that grows. Every other computed type gives an error with a place. | `staticproofs.go`, `labels.go`, `versions.go` | program 3, ticket 95 |
| 5 | Versions by answers | `versions.go` | program 4 |

Each step can be committed on its own. The tickets in the table keep their programs, causes and "Done when" lists, and are closed with their step.

## Proposed

- **Step 3 passes conversions as arguments**, which the user rejected for now in ticket 71. One function for each pair of declarations and choice of members receives the conversions of the type arguments, and passes larger ones to itself. This would replace several kinds of levels as a mechanism, and also cover `N<{ p: 1; q: 2 }>` to `N<{ p: 1 }>`. In model 16, 1,248 of 24,800 conversions need this, and only 79 have several kinds of levels. Without it, these stay error 18200. A conversion that changes nothing still emits no code, and a steady one no arguments. It isn't tested in a model yet: that comes first.
- **An undecided condition of a conditional type is an error**, by the table under "What \"undecided\" means". Today it counts as false, so the program is about another type.

## Stays an error

- Two growing types whose comparison stays undecided. No algorithm can decide all of them. In model 16, it is one random pair in 1,300.
- `T["x"]`, `infer` and mapped types over the keys of a parameter that grows, inside of a declaration
- A function that tests a value for a growing type parameter itself, such as `count`

## Done when

- [ ] The four programs compile, with printed output
- [ ] The "Done when" lists of tickets 46, 95, 122, 131 and 133 are met
- [ ] Every limit in the searches ends in the answer that the table of the type theory gives, and a comment says so
- [ ] Error 2589 never appears for a type that grows, also not without a place
- [ ] Models 14 and 15 find no difference, and model 14 leaves no pair undecided in which one type doesn't grow
- [ ] A model covers versions of functions that call themselves with larger types, and conditional types
- [ ] Records that are split are covered by model 16
- [ ] "What the compiler does today" in the type theory is gone, or lists only what "Stays an error" does

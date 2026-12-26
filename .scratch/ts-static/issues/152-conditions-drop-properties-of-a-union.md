# `?:`, `??` and `match` drop properties although all types are the same

Status: needs-info
Effect: data gets lost without an error, also outside of generic code
Milestone: 1b
Blocked by: the review of one decision, see "To review first"

Spec: `.scratch/ts-static/spec.md`, ADR 0006
Read: type theory "Members that lose their own values", ADR 0004, comments of ticket 07, ticket 144

## Problem

```ts
type User = { name: string; email: string } | { name: string };
const pick = (b: boolean, u: User, v: User): User => b ? u : v;
const orElse = (u: User | undefined, v: User): User => u ?? v;
const known = (u: User | null, v: User): User => match(u, (n: null) => v, rest => rest);
const ann: User = { name: "Ann", email: "ann@example.org" };
const bob: User = { name: "Bob" };
console.log(pick(true, ann, bob), orElse(ann, bob), known(ann, bob));
const same = (b: boolean, u: User, v: User): User => { if (b) return u; return v; };
console.log(same(true, ann, bob));
```

`pick`, `orElse` and `known` give `{ name: "Ann" }`, without the `email`. `same` keeps it. All values and results have the type `User`, but the type of `b ? u : v` is inferred, and an inferred union is reduced to `{ name: string }`.

Also seen at 6547f4e2c5, where `admin` has `rights`:

```ts
type Admin = { name: string; rights: string[] };
type Guest = { name: string };
type User = Admin | Guest;
const orNull = (b: boolean, u: User) => b ? u : null; // has the type `Guest | null`, and drops `rights`
const both = (u: User, v: User) => [u, v]; // a `Guest[]`, which drops `rights`
const one = (u: User) => [u]; // a `User[]`, which keeps `rights`
```

Two rules of the type theory contradict each other here: "a union that nobody wrote is reduced instead" and "a value whose type is a member of the union always stays whole". The union in `User` was written.

## Decided

By the user on 2026-12-26. This no longer waits for conditional types, because none of the programs has a type parameter.

- **An inferred union drops nothing.** `?:`, `??`, lists, several `return`s, `match` and spreads give the union of all types, in the order of the code, and only identical types are merged. TypeScript drops a type that is assignable to another one, which only makes types shorter there. Here, the value is converted, so its properties are deleted.
  - `b ? guest : admin` is a `Guest | Admin`, and `b ? "x" : {}` a `string | {}` (ticket 146)
  - Types that convert to each other stay too: `{ x: bigint; y?: string } | { x: bigint; z?: string }`
  - It gives the same as the generic function `<S, T>(b: boolean, left: S, right: T): S | T`, which keeps all properties today
  - Functions stay too, so `b ? short : long` with `() => string` and `(name: string) => string` gets labels (ADR 0007)
  - So do literals: `1 | bigint` and `"a" | string` keep the literal, without an exception for the base type. This probably fixes ticket 167.
- **To review, see below: a value whose type is itself a member of a union stays whole**, even if an earlier member could take it. Only an identical type counts. The type theory promises this for allowed unions, and now it holds for all. So a `Dog` converted to `OrDog<Animal>` stays a `Dog`, which reverses a sentence of ADR 0004.
- **Errors 18219 and 18220 stay as they are for declared types and parameters**, including those of handlers. A return type may be such a union, also if it is written, because it has to be possible to write down what the compiler infers.
- **An error if a new value would lose something.** With the return type `A | B`, a returned `{ x: 1, z: "z" }` is exactly neither, and becomes an `A`, which comes first. It is an error at the `return` if a later member converts to an earlier one, and would keep everything that the earlier one keeps, and more.
  - The same applies wherever a value is converted to such a union, as in `const later: typeof people = boss`
  - The message suggests to leave out the return type, or to give the value the type `B` first
  - `{ x: 1 }` is fine, because nothing is lost. `{ x: 1, y: "y", z: "z" }` still becomes an `A`, because no member keeps both.
  - Unions that are allowed as declared types never cause this error
  - If a parameter decides which member it is, a conditional type says so, and each `return` is converted to its own branch (tickets 134 and 136)
  - Rejected: to lose `z` silently, to take the member that keeps more, which ADR 0004 rejected, and to accept only values whose type is a member
- The type of a variable is a declared type, so `const v: A | B = …` is error 18220. A return type inside of a declared type is a return type: `type Make = () => A | B` is allowed.
- `?:` keeps getting a type of its own, before it is converted to the expected type. Rejected: converting each branch directly to the expected type, as `return` does.
- A type parameter is still inferred as one type: `pair(guest, admin)` with `<T>(a: T, b: T)` takes `T = Guest`
- Rejected: an order with the larger type first, a warning, dropping members only between different operands, and dropping literals and functions whose values stay the same

Reverses:

- "A union that nobody wrote is reduced instead: `[animal, dog]` has the type `Animal[]`" in the type theory
- **Ticket 144:** a spread no longer converts to one type of the property. In `{ ...{ value: named }, ...change }`, `value` is a `Named | Point`. Most of `staticspread.go` goes away, and probably the first error of ticket 147.
- **Ticket 161:** `b ? options : phone` stays allowed and whole, instead of error 2559

Known disadvantages:

- An editor can show a type that can't be written as a parameter or a declared type
- For `one: 1` and `count: bigint`, `b ? one : count` is a `1 | bigint`. Converted to `double | bigint`, a `count` of 1 becomes `1.0`, because its contents count as the literal (tickets 134 and 166), and a `count` of 2 stays a `bigint`. With `if` and `return`, both stay.

Found with model 17 (ticket 51) on 2026-12-26, in functions that aren't generic too.

## Parts

These bugs have the same cause, or probably the same, see "Bugs" in `docs/agents/ts-static.md`. They are done together with this ticket.

| Ticket | Problem | Cause |
| --- | --- | --- |
| 146 | A text next to `{}` is an error if the type is inferred | from its text |
| 147 | Spreads that would have to be converted by the value of another part, or have a method | from its text |
| 167 | A literal in a named union becomes a `double` if `bigint` is added | from its text |
| 177 | The type of a constant forgets a record next to an empty one | from its text |
| 183 | `v ?? w` has the type `{}` for a text | from its text |

## To review first

The user wants to review this rule before anything is built (2026-12-26): "A value whose type is itself a member of a union stays whole, even if an earlier member could take it." It doesn't sound right yet. The user hasn't said why, so ask.

With `type A = { x: bigint; y?: string }`, `type B = { x: bigint; z?: string }` and a `b: B`, the rule decides three cases, which could also have different answers:

| Case | Today | With the rule |
| --- | --- | --- |
| The parts of an inferred union: `c ? a : b`, `[a, b]` | loses `z` | whole. Dropping nothing needs this in some form. |
| A `return b` with the written return type `A \| B` | error 18220 at the type | whole |
| A later conversion: `const again: typeof either = b`, or a `Dog` to `OrDog<Animal>` | loses `z`, and becomes an `Animal` (ADR 0004) | whole |

Doubts about the rule:

- It depends on the type being exactly the same. A `B` stays whole, but `{ x: 1, z: "z" }` with the type `{ x: bigint; z: string }` doesn't, although it is a `B` too. So an annotation in between changes the result.
- It is an exception to "the first member that takes it", so the order counts in one case and not in the other
- What "the same type" means: two declarations with the same content, literals such as `1` next to `bigint`, and a `T` that is filled in later

Alternatives to compare:

- Only the parts of an inferred union stay whole, because there the member is known from the place in the code. Every later conversion goes by the first member, and is an error if it loses something.
- The rule as it is
- The first member that keeps the most, which ADR 0004 rejected
- No exception: a conversion that loses something in such a union is always an error, also for a `B`

The error for new values, under "Decided", depends on the answer.

## Combinations

- Generic code: a `T` next to other types, `OrDog<Animal>`, and a union that a type argument creates. `<S, T>(b: boolean, left: S, right: T): S | T` and the same function written for its types give the same.
- Reads and patterns on members that convert to each other, such as `{ width?: double } | {}` (ticket 192)
- Conversions of such a union to a written one, and to a record with all properties
- Functions: labels that `?:`, `??`, lists and spreads need now, also in versions
- Literals next to their base type, in conversions, `===` and `match` (tickets 134 and 166)
- Narrowing after an assignment, which has to agree with "a type that is a member stays whole" (tickets 154 and 187)
- Recursive types, types that grow, classes, dictionaries, tuples and template strings
- `.d.ts` files: a return type that is such a union must not be an error there
- Long lists of different records: compile time, and the length of types in errors

## Done when

- [ ] Every ticket under "Parts" is resolved, or moved if it has another cause
- [ ] The type theory, ADR 0004 and the spec say what was decided
- [ ] No program above loses a property, with tests for `?:`, `??`, lists, several `return`s, `match`, spreads and `rest => rest`, and with functions and literals
- [ ] Each combination has a test, or a sentence that says why it can't be affected
- [ ] A written return type can be such a union, and a parameter, a handler and a declared type can't
- [ ] The error for new values has a test for `return`, an inferred type, literals, and values that lose nothing
- [ ] The playground's tour has the new behavior in "Change only some properties", which was written for ticket 144
- [ ] `usesOfUnionOrder` lists each remaining use of `UnionReductionSubtype` with a reason
- [ ] `losesMembers` in `17-generic-bodies.mjs` excludes only what stays, and the model finds no difference

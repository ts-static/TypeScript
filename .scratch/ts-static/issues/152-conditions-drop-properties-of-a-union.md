# `?:`, `??` and `match` drop properties although all types are the same

Status: needs-info
Priority: high, data gets lost without an error, also outside of generic code
Milestone: 1b
Blocked by: the question under "Open"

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
- **A value whose type is itself a member of a union stays whole**, even if an earlier member could take it. Only an identical type counts. The type theory promises this for allowed unions, and now it holds for all. So a `Dog` converted to `OrDog<Animal>` stays a `Dog`, which reverses a sentence of ADR 0004.
- **Errors 18219 and 18220 stay as they are for declared types and parameters**, including those of handlers. A return type may be such a union, also if it is written, because it has to be possible to write down what the compiler infers.
- `?:` keeps getting a type of its own, before it is converted to the expected type. Rejected: converting each branch directly to the expected type, as `return` does.
- A type parameter is still inferred as one type: `pair(guest, admin)` with `<T>(a: T, b: T)` takes `T = Guest`
- Rejected: an order with the larger type first, a warning, dropping members only between different operands, and dropping literals and functions whose values stay the same

Reverses:

- "A union that nobody wrote is reduced instead: `[animal, dog]` has the type `Animal[]`" in the type theory
- **Ticket 144:** a spread no longer converts to one type of the property. In `{ ...{ value: named }, ...change }`, `value` is a `Named | Point`. Most of `staticspread.go` goes away, and probably the first error of ticket 147.
- **Ticket 161:** `b ? options : phone` stays allowed and whole, instead of error 2559

Known disadvantages:

- An editor can show a type that can't be written as a parameter or a declared type
- For `one: 1` and `count: bigint`, `b ? one : count` is a `1 | bigint`. Converted to `double | bigint`, a `count` of 1 becomes `1.0`, because its contents count as the literal (ticket 134), and a `count` of 2 stays a `bigint`. With `if` and `return`, both stay.

## Open

What happens if a value is converted to such a union, but its type isn't a member? With the return type `A | B`, a returned `{ x: 1, z: "z" }` becomes an `A` and loses `z`. And whether the type of a variable counts as a declared type.

Found with model 17 (ticket 51) on 2026-12-26, in functions that aren't generic too.

## Done when

- [ ] The type theory, ADR 0004 and the spec say what was decided
- [ ] No program above loses a property, with tests for `?:`, `??`, lists, several `return`s, `match`, spreads and `rest => rest`, and with functions and literals
- [ ] A written return type can be such a union, and a parameter, a handler and a declared type can't
- [ ] `usesOfUnionOrder` lists each remaining use of `UnionReductionSubtype` with a reason
- [ ] `losesMembers` in `17-generic-bodies.mjs` excludes only what stays, and the model finds no difference

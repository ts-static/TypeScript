# `?:`, `??` and `match` drop properties although all types are the same

Status: done
Effect: data gets lost without an error, also outside of generic code
Milestone: 1b
Blocked by: none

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
- **Three rules for a conversion to a union** (decided in the review, see "Review"):
  1. A value that already belongs to a member of the expected type stays as it is, so a `Dog` converted to `OrDog<Animal>` stays a `Dog`, which reverses a sentence of ADR 0004. The same holds for each member of a joined value, as from `Person | Company` to `Person | Company | null`.
  2. Otherwise, the first member that takes the value wins
  3. It is an error if a later member that could also take it would keep something that is lost
- **Errors 18219 and 18220 stay as they are for declared types and parameters**, including those of handlers. A return type may be such a union, also if it is written, because it has to be possible to write down what the compiler infers.
- **Rule 3 holds for every union**, also for one that can be declared, and wherever a value meets it: variables, parameters, elements, results, and functions that are converted. With `type Draft = { title: string } | { title?: string; id: bigint }`, a `{ title: "Go", id: 7 }` is an error, and fine with the members swapped.
  - `{ x: 1, y: "y", z: "z" }` as `A | B` is an error too, because each member keeps something that the other one loses
  - The message names the later member and what is lost, and suggests to give the value this type first, or to swap the members
  - A plain type as the target is clear intent and can drop properties. `3` still becomes a `double` in `double | bigint`, because no property is lost.
  - If a parameter decides which member it is, a conditional type says so, and each `return` is converted to its own branch (tickets 134 and 136)
  - If it is undecided for a type that grows, it is an error
  - A call of an overloaded function follows the same rules for its argument (ticket 17)
  - Stays an exception: `<T>(v: T, dog: Dog): T | Animal => dog` loses the `breed` also for `T = Dog`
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
- For `one: 1` and `count: bigint`, `b ? one : count` is a `1 | bigint`. Converted to `double | bigint`, a `count` of 1 becomes `1.0`, because its contents count as the literal (tickets 134 and 166), and a `count` of 2 stays a `bigint`. With `if` and `return`, both stay. Ticket 207 solves this.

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

## Review

Decided by the user on 2026-12-26: the three rules above. `docs/ts-static/member-choice.md` has the programs, with today's results and the decided ones. `node .scratch/ts-static/members.mjs` runs them.

A model with flat records and three members (5 million cases) found no loss that another member avoids, no two orders that give different results without an error, and no detour that changes a result. A new last member can cause an error, and only changes a result without one if it is exactly the type of the value.

Rejected:

- An error at the call of a generic function such as `either`, and with it that inferred unions must have a safe order or are ordered by the compiler
- To take the member that keeps more, without an error
- To allow only declarations whose order can't lose anything
- One merged record instead of the union
- An error whenever members would give different values, because `Dog | Animal` would refuse a `{ name, breed, age }`, and an error for every dropped property

What a **function** loses, decided by the user on 2026-12-26: a property of its result that no longer arrives, a property of an argument that it no longer receives, or a way to call it, if callers can no longer pass something that a later member would allow. So `() => "silent"` is an error for `((name: string) => string) | ((count: bigint) => string)`, and the developer names the member.

Stays as today in this ticket, and wasn't discussed further: a `T` whose constraint is a union (ticket 202), and a union that `match` goes through by contents, see "Open questions" in the collection.

Findings F1 to F3 came up on the way.

### Later tickets

- **Ticket 207:** a value whose contents fit several members of its union carries a label in a wrapper. Until then, the first member that the contents fit counts, as today.
- **Ticket 208:** generic functions that test a `T` can be stored

### Where to start

- `usesOfUnionOrder` in `checker/staticunions_test.go` lists the places that reduce a union: `checkArrayLiteral`, `checkBinaryLikeExpression`, `checkConditionalExpression`, `getReturnTypeFromBody`, `resolveMatchCall`, `getWidenedTypeWithContext`, `getSpreadType` and `joinSpreadTypes`. The three places that infer a type argument stay as they are, because a `T` is still one type.
- `firstMatch` in `checker/conversions.go` chooses the member, so rules 1 and 3 belong there. It already reports an undecided comparison. `chooseInVersion` chooses in generic code.
- Rule 3 is an error at the conversion, so it needs a new message, as `plan.fail` reports the others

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

- [x] Every ticket under "Parts" is resolved, or moved if it has another cause
- [x] The type theory, ADR 0004 and the spec say what was decided
- [x] No program above loses a property, with tests for `?:`, `??`, lists, several `return`s, `match`, spreads and `rest => rest`, and with functions and literals
- [x] Each combination has a test, or a sentence that says why it can't be affected
- [x] A written return type can be such a union, and a parameter, a handler and a declared type can't
- [x] The error of rule 3 has a test for `return`, declared and inferred unions, parameters, functions that are passed on, literals, and values that lose nothing
- [x] `docs/ts-static/member-choice.md` shows no difference between today and the decided results, except for sections 3.3, 8.4, 11.4 and 11.5, which other tickets change
- [x] The playground's tour has the new behavior in "Change only some properties", which was written for ticket 144
- [x] `usesOfUnionOrder` lists each remaining use of `UnionReductionSubtype` with a reason
- [x] `losesMembers` in `17-generic-bodies.mjs` excludes only what stays, and the model finds no difference

## Result

- **Where:** `firstMatch` in `checker/conversions.go` has rules 1 and 2, `checker/staticmembers.go` has rule 3, with error 18299
- **Existing test programs with the new error:** 7. They are `staticDictionaries`, `staticLabelReads`, `staticMatchContents`, `staticUnionConversion`, `staticUnionOrder`, `staticUnionOrderFiles` and `staticUnionOverlaps`. They now name the member, or have the error as a test.
- **Parts:** all are resolved, and so are 185, 192 and 195. Ticket 191 is still there, has another cause, and stays in 203. The first program of 161 is fixed, the second isn't.
- **Findings:** F2 and F3 are fixed. F1 stays, with a note about what a fix has to solve first. F4 and F5 are new.
- **Identical types** are merged also if one is an intersection, such as `{ x: bigint } & { y: string }` and `{ x: bigint; y: string }`
- **An intersection of functions**, which a joined value gives for a call, becomes one function whose parameters are unions (`joinFunctionTypes`)
- **`undefined` that is left out** for an optional property isn't a loss
- **A method** in a literal can't have a label, so it is error 18304 if a later spread may replace it (ticket 147)
- **`member-choice.md`, section 2.5** said that the first member wins if each one keeps something else. That contradicted rule 3 and "Decided" above, so it is an error now.

Combinations and their tests:

| Combination | Test |
| --- | --- |
| Generic code | `staticJoinedUnions` (`either`), `staticMemberChoice`, `staticJoinedPlaces` ("versions") |
| Reads and patterns on members that convert to each other | `staticJoinedPlaces` ("reads") |
| Conversions to a written union, and to a record with all properties | `staticMemberChoice`, `staticUnionConversion` |
| Labels of functions | `staticUnionMembers`, `staticJoinedPlaces` ("labels" and "versions") |
| Literals in conversions, `===` and `match` | `staticJoinedPlaces` ("literals") |
| Narrowing after an assignment | `staticJoinedPlaces` ("narrowing") |
| Recursive types, types that grow, classes, dictionaries, tuples and template strings | `staticJoinedPlaces` |
| `.d.ts` files | `staticJoinedUnionsDeclaration`, `staticJoinedKeysDeclaration`. A `.d.ts` file can't be an input in static code. |
| Long lists | Measured: 1,000 different records take 0.52 s, before 0.74 s, and the error for them is as long as before |

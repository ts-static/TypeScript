# `?:`, `??` and `match` drop properties although all types are the same

Status: needs-info
Priority: normal, postponed by the user
Milestone: 4, with the tickets that block it
Blocked by: 136, 137 and 138 (conditional types, see 134)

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

## Postponed

By the user on 2026-12-26: the question waits until conditional types are built, because the answer will change with them.

## Question

Should a member that comes from a written union stay when it meets the same union again? Possible answers:

- **Yes:** two operands with the same declared type give that type, and an inferred union is only reduced if the reduction isn't undone by a written union in it
- **No:** only the contradiction in the documents is removed, and `b ? u : v` stays an operation that can drop properties

Proposed by the coordinating agent, not decided: members of a written union don't replace each other, only members of different operands do.

Ticket 144 decided for spreads that a value converts to the type of the property, "as `?:`, `??` and lists do already", so a change here affects it.

Found with model 17 (ticket 51) on 2026-12-26, in functions that aren't generic too.

## Done when

- [ ] The question is decided, and the type theory says it
- [ ] The program prints what was decided, with a test, also for lists, spreads of a union and `rest => rest`
- [ ] `losesMembers` in `17-generic-bodies.mjs` excludes only what stays, and the model finds no difference

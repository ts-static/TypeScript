# Traits for classes, and classes in `Printable`

Status: needs-triage
Kind: feature
Milestone: 1b
Blocked by: 27

Spec: `.scratch/ts-static/spec.md`, ADR 0008
Read: spec "Nominal types", "`match`" and "Standard library", ADR 0008

A trait is a type for "a value of some class that has these methods". Only classes have traits, never records, arrays or functions. Design this together with "specific errors" in ticket 24, which is the strongest use.

## Traits

A sketch from the discussion on 2026-12-25. Nothing here is decided except that traits are only for nominal types.

```ts
interface Failure { describe(): string }

class NotFound implements Failure {
    constructor(public path: string) {}
    describe(): string { return `${this.path} not found`; }
}

const show = (v: Config | Failure) => match(v,
    (n: NotFound) => n.path,
    (f: Failure) => f.describe(),
    config => "ok");
```

- **Syntax:** `interface` is an error today (ticket 42), so it is free to declare a trait, while `type` stays structural. `implements` is an error until this ticket (ticket 27), so giving it a meaning breaks no program.
- **Implementation:** it is written in the class, so there is only one. A trait has no fields and no code of its own.
- **Conversion:** a `NotFound` that becomes a `Failure` stays the same value, and only the methods of `Failure` are visible. `match` can still find the `NotFound`.
- **Unions:** `NotFound | Failure` is allowed, and the reverse order is an error, like `Dog | Animal`
- **Constraints:** `<T extends Failure>(v: T)` accepts every class with this trait

Uses among the planned tickets: a common type for "any error" if each error is a class (ticket 24), and partly decoding (ticket 39), where records would still need something else. Equality (ticket 08) and the ordering of decimals (ticket 38) don't need traits.

### Why not for structural types

They have no declaration that a trait could belong to. With one implementation for `{ x: double }` and another for `{ x: double; y: double }`, a conversion would silently change which one applies.

### Open

- How `match` recognises a trait at runtime, also if the class is in another file
- A value of a trait has members that its type doesn't mention, and belongs to its class and to the trait. ADR 0008 and the glossary say that every value has exactly one kind, and that classes have no subtypes. Both need new wording.
- Whether `Error`, `decimal`, `string` and the other types of the library can have traits. Their classes aren't in the program, so `implements` can't be written there.
- Whether a trait can extend another one, or have type parameters

## Classes in `Printable`

Moved here from ticket 27. Until this is built, `console.log(email)` is an error for a class of the program.

Decided by the user on 2026-12-24: `console.log` prints private fields, because it is for debugging. Every class has to convert to `Printable` for this (ticket 16), although a class doesn't convert to a record.

- `Printable` in `lib.static.d.ts` lists `Error` and `decimal` by name. The compiler has to accept every class of the program there, also inside records and arrays, and with fields that `Printable` wouldn't accept, such as functions. No class should need an `implements` for it.
- `Printable` has to show that it contains classes. Programs can use the type, and this `match` counts as complete today, so its last handler has no test and would receive an `Email` as a record:

  ```ts
  (p: Printable) => match(p, (e: Error) => …, …, (r: { [key: string]: Printable }) => …)
  ```

- **Proposed, not decided:** one more member that stands for every class of the program, such as a trait `AnyClass` that every class has by itself. `(e: Email) => …` takes only emails from it, so a `match` needs a last handler without a type for the other classes. Programs see the name in errors, but can't write it.

### How a class is printed

- Node.js already prints `Email { domain: 'a.at', … }`, also for a class that extends another one, and ignores `toString`
- The playground's `run.worker.ts` prints values itself. It shows an object with a prototype as an `Error` if it has a `message`, and otherwise with `String(value)`, which gives `[object Object]` for a class of the program.
- **Proposed by the user:** the hidden base class (ticket 27) has a method that prints `<class name> { <fields> }`, which the playground can use. It has to format nested values itself. A symbol as its name would keep it apart from a `toString` that a class declares.

## `Data` as an ordinary type

Moved here from ticket 08. `Data`, everything that `===` can compare, can only be a constraint until this is built (error 18264). To decide: whether `Data` can also be the type of a parameter, an element or a property. It has the same difficulty as `Printable`: a value of this type can be of any class, which the type doesn't list, so a `match` on it needs a last handler for the other classes.

## Done when

- [ ] The user has decided the open points above, and the spec, ADR 0008 and the glossary say so
- [ ] Traits have tests for conversions, `match`, unions and constraints, also across files
- [ ] `console.log` accepts and prints every class, also inside records and arrays, and with private fields and functions as fields
- [ ] A `match` on a `Printable` that doesn't cover classes is an error
- [ ] It is decided whether `Data` can be used as an ordinary type
- [ ] The playground prints classes

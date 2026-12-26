# Conditional types that describe the result of a `match`

Status: resolved
Milestone: 1b for tickets 138 and 17, 4 for tickets 136 and 137
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Fit", "Overloaded functions", "Matching" and "Generic code", ADR 0005 and 0006, tickets 17, 30 and 61

## Problem

```ts
type Order = { id: bigint; status: "open" | "paid" };
type Letter<T> = T extends { status: "paid" } ? "receipt" : "reminder";

const letter = <T extends Order>(order: T): Letter<T> =>
    match(order, (_: { status: "paid" }) => "receipt", _ => "reminder"); // error 2322
```

Nothing connects the handlers to the condition. Connecting them alone would give a false type: `Letter<Order>` is `"reminder"`, but the `match` returns `"receipt"` for a paid `Order`.

## Decided

By the user on 2026-12-26:

- A condition `T extends Q ? X : Y` on a type parameter asks what a handler `(_: Q) => …` asks. For each member of `T`, the result is `X` if all its values fit `Q`, `Y` if none do, and `X | Y` if it depends on the value.
- Each handler is checked only against its own branch, and several handlers correspond to a chain of conditions in the same order
- The condition is `never` for `T = never`. That is no problem in a `match`, because a handler only runs if there is a value. Outside of a `match`, the strict rule of ticket 61 stays.
- `[T] extends [Q]` still asks about the whole type
- The literal `3` fits `double`, which reverses a decision of ticket 30. The type decides, as for functions: a `bigint` with the value 3 doesn't fit. So whatever converts to a type also fits it, without an exception.
  - The same holds for `decimal`, which the literals `3` and `0.1` fit, and inside of records and arrays: `{ left: 8 }` fits `{ left: double }`, and `{ left: bigint }` doesn't
  - The first handler that fits wins, so after `(b: bigint) => …`, a handler for `double` is never reached by a `3`
  - In a union with both, such as `{ x: 3 } | { x: bigint }`, a value with the contents `3` counts as the literal
  - `<T>(v: T) => match(v, (_: double) => …, …)` needs two versions, for `T = 3` and `T = bigint`, so it can't be stored while it is generic (ADR 0006)
  - Rejected: every `bigint` that a `double` can hold exactly fits. Then a `match` on `double | bigint` would send small and large ones to different handlers.
  - `{ x: 3 }` in a variable still has the type `{ x: bigint }` (ticket 23)
- A `match` on a value whose type is a type parameter gets the conditional type by itself, with one branch per handler:

  ```ts
  const orZero = <T>(v: T) => match(v, (_: undefined) => 0.0, rest => rest); // T extends undefined ? 0.0 : T
  const name: string = orZero<string>("a"); // error today
  ```

  - Handlers with the same result type give just that type
  - Inside the generic function, the result converts to the union of all handlers
  - An annotation still counts: `: string` gives a `string`, and with a conditional type, each handler is checked against its branch
  - What `rest` receives is `T` without the members that always fit the earlier handlers
  - A `match` on any other value gives a union, also on `order.status`, whose type comes from the constraint. `<S extends "open" | "paid">(order: { status: S }) => …` names the type.
  - Accepted: an exact result such as `"receipt"` can be too narrow as the start value of a `fold`. Ticket 23 is about that. Hovers and errors can show longer types.
  - Rejected: only with an annotation, because each `match` would be written twice, as a type and as code
- The signatures of an overloaded function are read like handlers: a later one only speaks about the values that the earlier ones don't take. Their parameter types can overlap, which reverses the spec, the type theory and ticket 17.

  ```ts
  type Paid = { status: "paid" };
  type Order = { status: "open" | "paid" };
  const letter: ((order: Paid) => "receipt") & ((order: Order) => "reminder") =
      order => match(order, (_: Paid) => "receipt", _ => "reminder");
  ```

  - A call takes the first signature that its argument converts to, and converts the argument. If an earlier signature can take the converted argument for some values, the result includes that one's result: `letter(order)` with `order: Order` is `"receipt" | "reminder"`.
  - So `letter` doesn't convert to `(order: Order) => "reminder"`, only to `(order: Order) => "receipt" | "reminder"`
  - At each `return`, the result must convert to the result of the signature that takes the value
  - A signature that no value can reach is an error, such as `Order` before `Paid`
  - Accepted: with signatures for `string[]` and `double[]`, a call with a `double[]` includes the result of the first, because the list can be empty
  - Signatures that differ only in the type of a function parameter stay an error for now
  - Rejected: exclusive parameter types, and signatures that are each true on their own, where the second one of `letter` would have to repeat `"receipt"`
- An overloaded function has a body for each signature. Functions with the same name, directly after each other, are one overloaded function, and a call runs the first body whose parameters the arguments fit:

  ```ts
  function area({ radius }: Circle) { return 3.14 * radius * radius; }
  function area({ side }: Square) { return side * side; }
  ```

  - This replaces TypeScript's list of signatures with a shared body, which stays an error
  - Each body is checked against its own signature only, and its result type can be inferred
  - With several parameters, all of them decide together
  - A function that is never reached is an error, such as an accidental duplicate, and so is one with the same name further away in the file
  - Inside a body, the name means the whole overloaded function
  - Methods of classes can do the same
  - The type is still an intersection of function types, and an arrow function with such a type has a single body, usually a `match`
  - Accepted: two signatures with the same body, such as `return xs[0]` for `string[]` and `double[]`, repeat it, or become one generic function
  - Rejected: only a shared body, because each case would be written twice, as a signature and as a handler
- A comparison of a parameter with `null`, `undefined` or a literal settles the result type like a handler for that value, in `if`, `? :`, `&&` and `||`, and with any number of `return`s:

  ```ts
  const orNone = <T>(v: T) => v === undefined ? "none" : v; // T extends undefined ? "none" : T
  const isFilled = (v: string | undefined) => v !== undefined && v !== "";
  // ((v: undefined) => false) & ((v: "") => false) & ((v: string) => true)
  ```

  - A generic function gets a conditional type. Any other function that returns a `boolean` gets inferred overloads, and testing its result narrows the argument. Other results stay a union.
  - `: boolean` switches the inference off
  - `(x: string) => x === "a"` narrows too, which reverses a point of ticket 17
  - Another condition leaves the result open: for `v !== undefined && v.length > 3`, `undefined` gives `false` and `string` gives `boolean`
  - `order.status === "paid"` settles the same as a handler for `{ status: "paid" }`
  - Written predicates such as `x is string` stay removed, and `xs.filter(isDefined)` still returns the type of the list
  - Accepted: the body of such a function becomes part of its type, so changing it can cause errors in callers
  - Rejected: only functions with a single `return` that return a `boolean`, as for TypeScript's predicates
- A handler can have type parameters, as the counterpart of `infer`:

  ```ts
  const unwrap = <T>(v: T) => match(v, <U>(box: { value: U }) => box.value, rest => rest);
  // T extends { value: infer U } ? U : T
  ```

  - The body has to be right for every `U`
  - A union is taken member by member: for a `string[] | double[]`, `U` is `string` or `double`, and the result is the union of both
  - The type decides what `U` is, not the contents. For an empty `double[]`, it is `double`.
  - A constraint also tests the contents: `<U extends string>(xs: U[])` takes only lists in which everything is a `string`, like `(xs: string[])`, but keeps a more exact type
  - `<U>(v: U) => …` takes everything, so later handlers are never reached
  - `<R>(f: () => R) => f()` works, and may need several versions (ADR 0006)
  - `<T>(v: T | T[]): T[] => match(v, <U>(xs: U[]) => xs, one => [one])` is an error, because `T` can be a list itself. `(xs: T[]) => xs` is right.
  - Signatures with type parameters in overloads aren't part of this
  - Rejected: `infer` only in types, because a generic function then can't ask whether a value is a list

## Steps

1. Ticket 138: whatever converts to a type also fits it, such as `3` to `double`
2. Ticket 136: conditional types ask whether a value fits, and `match` and comparisons give them. Needs 138.
3. Ticket 17: overloads, read like handlers, and inferred for functions that return a `boolean`. Needs 93 and 138.
4. Ticket 137: handlers with type parameters. Needs 136.

This ticket has the decisions, and the others say what to build.

## To update when this is built

"Disjoint values aren't enough for overloads" in `prior-art.md`, and "Overloads as intersections" there.

"Fit" in `GLOSSARY.md`, ADR 0005 and the type theory, where the exception for literals goes away, and "Matching" and "Generic code" there. `withoutConvertedNumbers` in `checker/fits.go` implements the exception.

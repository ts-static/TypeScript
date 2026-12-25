# Overloaded functions

Status: needs-triage
Milestone: 1b
Blocked by: 13, 14

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Overloaded functions" and "Exclusive members", spec "Type system"

## What to build

A function can have several types at once, written as overloads or as an intersection of function types. The rules are under "Overloaded functions" in `docs/ts-static/type-theory.md`.

- The parameter types of the signatures must be exclusive, otherwise it is an error. One ordinary JavaScript function is then enough.
- An argument can convert to several signatures, such as `{ x: 1, y: 2 }` to `{ x: 1 }` and `{ y: 2 }`, or `3` to `bigint` and `double`. The first one is chosen. A signature whose parameter type converts to that of an earlier one is an error, as in a union.
- Check the implementation against every signature: at each `return`, the result must convert to the result type of every signature that can still reach it
- A call picks the first signature for each member of the argument's type, and its type is the union of their results. TypeScript rejects such a call when the argument is a union.
- Converting to an intersection of functions, and from one
- Infer overloads for functions that return a `boolean`, such as `(x: string | undefined) => x !== undefined`, which gets the type `((x: undefined) => false) & ((x: string) => true)`. Testing the result of a call narrows its argument.

Ticket 02 reports "Overloads are not supported yet" (`checkOverloads`, `checkInterface` and `checkTypeNode` in `checker/staticrules.go`) and switches off the predicates that TypeScript infers (`getTypePredicateFromBody`). This ticket replaces both. Written `x is T` predicates stay errors.

**Open**, for the user to decide before building: whether inference should be limited to functions with a single `return`, as TypeScript limits its predicates.

Not part of this ticket: `xs.filter(isDefined)` returning an array of the narrowed type. Its result type has to be computed from the callback's type, which belongs in milestone 4.

Ticket 93 gives conversions and `match` one way to test which member a value belongs to. Overloads should use it, so build 93 first.

## Done when

- [ ] `f(x: string): string; f(x: double): double` rejects an implementation that returns a `double` for a `string`
- [ ] `f(v)` with `v: string | double` has type `string | double`
- [ ] Overloads whose parameter types aren't exclusive are an error
- [ ] With `f(x: double): "d"; f(x: bigint): "b"`, `f(3)` is `"d"`, and `"b"` in the other order
- [ ] `{ x: 1 }` before `{ x: 1; y: 2 }` is an error, and allowed in the other order
- [ ] `isDefined(v) ? v : "none"` narrows `v`, and so does `x !== undefined && x !== ""` in the true branch only
- [ ] `(x: string) => x === "a"` compiles and doesn't narrow
- [ ] A comparison that finds no end is an error that says so, as `isEndlessComparison` does since ticket 74

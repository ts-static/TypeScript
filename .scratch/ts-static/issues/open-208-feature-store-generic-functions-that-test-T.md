# Generic functions that test a `T` can be stored

Status: ready-for-agent
Kind: feature
Effect: an error for correct programs
Milestone: 1b
Blocked by: 207

Spec: `.scratch/ts-static/spec.md`
Read: ADR 0006, ticket 207, error 18241 in `checker/versions.go`

## Problem

```ts
const show = <T>(v: T) => match(v, (f: () => string) => f(), _ => "other");
const tools = { show }; // error 18241
```

Its behavior depends on `T`, so a call by name uses a version. A stored function has none.

## Decided

Decided by the user on 2026-12-26: **types are never described at runtime.** A stored generic function that tests a `T` works with indices too. The caller wraps each value of type `T` that it passes, and the label is the answer to the function's tests, such as the index of the handler. A value that comes back is unwrapped.

- The compiler tracks internally which tests a stored function makes. Types and errors don't show it, and a written `<T>(v: T) => string` accepts such a function. Rejected: overload signatures that show the tests.
- **Proposed** for how the compiler tracks it: the tests are a hidden part of the function's type. A written type on a variable or a result keeps what is known about the value. For a parameter such as `f: <T>(v: T) => string`, they count as one more type argument, so a function that is called by name gets a version for them, also from another file (ADR 0006). Where functions with different tests meet, the type has the tests of all of them.
- Error 18241 then stays only where the compiler can't know the tests, as for a stored function that receives a stored generic function. A `.d.ts` file has to contain them in some form.
- In a prototype, the answers were right for values, lists, callbacks that return a `T`, type arguments that are labelled unions, and two joined functions with different tests
- Not covered: a test *against* `T`, as in `match(json, (x: T) => …)`, `values[key]`, and calls with ever larger types
- Rejected: a description of the type argument as a hidden argument

## Combinations

- Values of type `T` in lists, records and callbacks, which enter and leave the function
- Type arguments that are labelled unions (ticket 207)
- Functions with different tests that meet in `?:`, a list or a record, also in recursive types
- Written types, parameters, results, other files and `.d.ts` files
- `===` with a `double`, `decimal` or `U`, which depends on whether a literal is in the type argument
- Functions that call other generic functions, or themselves

## Done when

- [ ] `tools.show(() => "hi")` gives `"hi"`, and `tools.show(() => 1.5)` gives `"other"`, also with a written type `<T>(v: T) => string`
- [ ] Two functions with different tests can be joined and called
- [ ] A function that receives `show` as a parameter works, also in another file
- [ ] No type is described at runtime, and nothing about the tests appears in types or errors
- [ ] It is decided what happens with a test against `T`, as in `match(json, (x: T) => …)`, and with `values[key]`
- [ ] Error 18241 remains only where the compiler can't know the tests

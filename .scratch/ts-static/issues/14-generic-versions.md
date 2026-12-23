# Versions of generic functions

Status: ready-for-agent
Milestone: 1
Blocked by: 13, 15

Spec: `.scratch/ts-static/spec.md`

## What to build

Generic functions behave as if specialised, see ADR 0006.

- Emit several versions only where the answer depends on `T` and contents can't show it: labels for functions of type `T`, as in `T | (() => string)` with `T = () => double` (ADR 0007), function patterns, and conversions such as `T | { x: 1; y: 2 }` to `T | { x: 1 }`, where a value that fits `T` stays whole
- Group types by behaviour, not one version per type. Two types share a version when every test in the body, and in the functions it calls, has the same answer.
- Check each body once, for every possible `T`
- Report an error when a function that needs several versions is stored or passed while still generic
- Report an error when recursion with growing types needs ever more versions

Ticket 07 reports "depends on a type parameter" where the result differs between type arguments. It records where conversions happen (`checker/conversionwalker.go`) separately from how to convert (`checker/conversions.go`), so a version can plan the same places again with `T` filled in. This ticket replaces those errors, including the one for calling `v.f(o)` when only a constraint describes `f`, and the one from ticket 20 for type arguments that create a union whose functions need labels.

Also open, found in ticket 07: `{ y: 5, ...v }` with `v: T` has type `{ y: … } & T`, which is false when `T` has its own `y`.

Found in ticket 02: `{ ...v }` with `v: T` has type `T`, which is false when `T` is a primitive or an array. `<T>(v: T): T => ({ ...v })` turns `"abc"` into `{ 0: "a", 1: "b", 2: "c" }`, still typed as a `string`.

The same goes for a constraint that is an array: `{ ...v }` with `v: T` and `T extends double[]` has type `T`, so it has a `length` that doesn't exist at runtime. Error 18226 reports arrays that are spread into an object, but doesn't look at constraints (`containsArray` in `checker/staticrules.go`).

Ticket 15 reports handlers whose answer depends on a type parameter as not supported yet. This ticket replaces that error.

Open: for `T | U` with `T = Animal` and `U = Dog`, a later member converts to an earlier one only once the type arguments are known (ADR 0004). An error at the call is the simplest rule.

Open: how to detect the last case. A limit on the number of versions is the simplest way.

Decided in ticket 19: the member that a conversion chooses in the target doesn't depend on type arguments. The first one that the source converts to in the generic body counts. Conversions such as `T | { x: 1; y: 2 }` to `T | { x: 1 }` stay errors only because the member of the source has to be found, which depends on `T`.

## Done when

- [ ] Spreading a value of type `T` never gives a false type, see the three cases above. An error is enough.
- [ ] `T | { x: 1; y: 2 }` to `T | { x: 1 }` gives the same result as writing `T` out
- [ ] A handler can match `T`, also in a function that is used with several types
- [ ] A generic function that only tests data is emitted once
- [ ] `xs.map(show)` works when `show` needs several versions, and storing `show` while generic is an error
- [ ] `nest`, which calls itself with `{ inner: T }` and calls `show`, compiles
- [ ] `count`, which calls itself with `{ inner: T }` and matches `Json` against `T`, is an error (both are in `docs/ts-static/type-theory.md`)

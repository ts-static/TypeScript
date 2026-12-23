# Versions of generic functions

Status: resolved
Milestone: 1
Blocked by: 13, 30

Spec: `.scratch/ts-static/spec.md`

## What to build

Generic functions behave as if specialised, see ADR 0006.

- Emit several versions only where the answer depends on `T` and contents can't show it: labels for functions of type `T`, as in `T | (() => string)` with `T = () => double` (ADR 0007), function patterns, and conversions such as `T | { x: 1; y: 2 }` to `T | { x: 1 }`, where a value that fits `T` stays whole
- Group types by behaviour, not one version per type. Two types share a version when every test in the body, and in the functions it calls, has the same answer.
- Check each body once, for every possible `T`
- Report an error when a function that needs several versions is stored or passed while still generic
- Report an error when recursion with growing types needs ever more versions

Ticket 07 reports "depends on a type parameter" where the result differs between type arguments. It records where conversions happen (`checker/conversionwalker.go`) separately from how to convert (`checker/conversions.go`), so a version can plan the same places again with `T` filled in. This ticket replaces those errors, including the one for calling `v.f(o)` when only a constraint describes `f`, and the one from ticket 20 for type arguments that create a union whose functions need labels.

The spreads of a `T` are now ticket 33, and versions across files ticket 34. Until 34, using an imported function that needs several versions is an error.

Ticket 30 reports handlers whose answer depends on a type parameter as not supported yet. This ticket replaces that error.

Decided: `T | U` with `T = Animal` and `U = Dog` is no error at the call. No type becomes false: a `Dog` returned as `U` stays whole and has type `Animal | Dog`, and a `Dog` passed as `T | U` becomes an `Animal`, as `type-theory.md` says for `OrDog<Animal>`.

Decided: recursion with growing types is checked with the inner type left open. If no answer depends on it, one version covers all deeper types, so `nest` needs two versions. A limit on the number of types alone would reject `nest`, and a limit on versions alone would never end, because `nest` uses endlessly many types. If the answers keep depending on the inner type, as in `count`, a fixed limit gives the error.

Decided in ticket 19: the member that a conversion chooses in the target doesn't depend on type arguments. The first one that the source converts to in the generic body counts. Conversions such as `T | { x: 1; y: 2 }` to `T | { x: 1 }` stay errors only because the member of the source has to be found, which depends on `T`.

## Done when

- [x] Using an imported function that needs several versions is an error (ticket 34)
- [x] `T | U` with `T = Animal` and `U = Dog` has a test
- [x] `T | { x: 1; y: 2 }` to `T | { x: 1 }` gives the same result as writing `T` out
- [x] A handler can match `T`, also in a function that is used with several types
- [x] A generic function that only tests data is emitted once
- [x] `xs.map(show)` works when `show` needs several versions, and storing `show` while generic is an error
- [x] `nest`, which calls itself with `{ inner: T }` and calls `show`, compiles
- [x] `count`, which calls itself with `{ inner: T }` and matches `Json` against `T`, is an error (both are in `docs/ts-static/type-theory.md`)

## Answer

The conversion walker records every place whose emitted code depends on type arguments as a step of the generic function, and every reference to a generic function as a use. `checker/versions.go` evaluates the steps for the type arguments of each use, groups the results that emit the same code, and reports the errors. `checker/versionplans.go` records the steps and plans conversions with `T` filled in. The transform emits a function once per version: the first one keeps its name, the others are called `show_1` and so on.

- A function is settled if no step depends on type parameters that are left open. Then one version is right for every type argument. This also decides whether it may be stored, and why `nest` ends.
- An unused function without a version that is right for every `T` is emitted with an empty body.
- New errors are 18241 to 18245. 18243, for a function of another file, ends with ticket 34. 18245 is permanent: `T extends { x: 1 }` to `{ x: 1; y?: string }`, where `T` can declare `y` with another type.
- A type argument for which there is no test, such as `` `a${string}` ``, is an error at the first use that needs it.
- Fixed on the way: `f<double>` as a value was read as a type, a `match` on `Json` with a handler for `T` crashed, and what `match` leaves of a record kept `T` after type arguments were filled in.
- Compared with functions written out by hand for each type: 3,302 random calls of `match` and 6,266 random conversions had no wrong result. The generator is not part of the repo.

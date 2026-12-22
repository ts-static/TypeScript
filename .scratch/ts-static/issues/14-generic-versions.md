# Versions of generic functions

Status: ready-for-agent
Milestone: 1
Blocked by: 13

Spec: `.scratch/ts-static/spec.md`

## What to build

Generic functions behave as if specialised, see ADR 0006.

- Emit several versions only where the answer depends on `T` and contents can't show it: labels, function patterns, and conversions such as `T | { x: 1; y: 2 }` to `T | { x: 1 }`, where a value that fits `T` stays whole
- Group types by behaviour, not one version per type. Two types share a version when every test in the body, and in the functions it calls, has the same answer.
- Check each body once, for every possible `T`
- Report an error when a function that needs several versions is stored or passed while still generic
- Report an error when recursion with growing types needs ever more versions

Open: how to detect the last case. A limit on the number of versions is the simplest way.

## Done when

- [ ] `T | { x: 1; y: 2 }` to `T | { x: 1 }` gives the same result as writing `T` out
- [ ] A generic function that only tests data is emitted once
- [ ] `xs.map(show)` works when `show` needs several versions, and storing `show` while generic is an error
- [ ] `nest`, which calls itself with `{ inner: T }` and calls `show`, compiles
- [ ] `count`, which calls itself with `{ inner: T }` and matches `Json` against `T`, is an error (both are in `docs/ts-static/type-theory.md`)

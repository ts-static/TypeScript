# Generics behave as if specialised at compile time

A generic function behaves as if it had been written out for each concrete type it is used with. The compiler emits several versions only where the behaviour differs and contents can't show which one applies, and shares one version otherwise. The body is still checked only once, for every possible `T`, so errors appear in the function and not at its callers.

## Considered Options

- **Check each version separately, as C++ templates do**: accepts more programs, but a change inside a function can break distant callers.
- **Pass a description of `T` at runtime**: supports every program, but adds hidden arguments and type tests that depend on them. It could later lift the restrictions below.
- **Ban stored generic functions**: more predictable than the rule below, but rejects harmless ones.

## Consequences

The member of a union that a conversion chooses is an exception: it is decided once in the generic function, before `T` is known (ADR 0004). `T | Dog` made from a `Dog` is a `Dog` for every `T`.

Two kinds of program type-check but are errors when versions are created:

- a function that needs several versions is stored or passed while still generic, as in `const tools: { show: <T>(v: T) => string } = { show }`
- a function calls itself with ever larger types, and each of them really needs another version

Adding a function pattern to a generic function can therefore cause an error where that function is stored.

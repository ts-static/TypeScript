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

Whether one version is right can also depend on the parts of a type, which never end in `type P<T> = { v: T; n?: P<[T, T]> }`. The compiler never accepts such a type because it is tired of looking. It looks at the declarations instead, of which there are finitely many: nothing can need a label (ADR 0007) if no union has several members that aren't primitive, or if there is no function, also not in the type arguments. If this shows nothing, a function that is used by its name gets a version for these type arguments. It is an error for a function that is a value, and where the parts are computed, as by `Omit`.

A read `values[key]` with a `K extends keyof T` is such a function: `T` can be a dictionary with a known key, whose value is converted for some `K` and not for others. So `{ get: <T, K extends keyof T>(values: T, key: K) => values[key] }` is an error, while `get` as a function with a name works for all types. An error at the calls that need a conversion was rejected, because inside of another generic function it would appear far from the cause.

Adding a function pattern to a generic function can therefore cause an error where that function is stored. So can a comparison of a `T` with a `double`, a `decimal` or a `U`, because a literal in the type argument counts as one in `===`: `<T extends Data>(item: T, n: double) => item === n` is true for `1` and `1.0` if `T` is `1`, and false if it is `bigint`. That a value of type `T` never counts as a literal was the rule before. It needed no versions, but the same comparison gave another result in a generic function.

## Versions across files

A file emits its own copy of each version that it needs of a function from another file. So what is emitted for a file depends on the files that it imports, but never on those that import it, and checkers that work in parallel don't have to exchange types. A function for which one version is right is imported as usual.

A copy can refer to something that the other file doesn't export. The other file exports it under a hidden name:

```js
// a.js
const prefix = "f: ";
export { prefix as __prefix };

// b.js
import { __prefix } from "./a.js";
function show_1(v) { return (f => __prefix + f())(v); }
```

Whether a function can need copies follows from the function itself, so the file can decide what to export without knowing who imports it.

### Considered Options

- **A pass over the whole program**, which tells each file which versions the others need: emits every version only once, but a new call in one file changes the output of another, and types would have to pass between checkers
- **Pass the tests and conversions as arguments**: keeps the body in one place, but needs a second way to emit every conversion, and each test becomes a call. Conversions between types that grow are an exception, because no number of versions is enough for them, see "Types that grow" in `docs/ts-static/type-theory.md`.
- **Emit every version where the function is defined**: impossible, because there can be endlessly many, as for a `match` against `T`

### Consequences

- Two files that need the same version each contain it, and source maps don't cover the copies
- The hidden exports are visible to JavaScript that imports the file
- A file depends on the bodies of the functions that it imports, not only on their types. After a change, an incremental build emits every file that imports the changed one, directly or indirectly.
- A module can't be used as a value, as in `const { show } = module`, if it exports a function that needs several versions. This would store the function while it is still generic.

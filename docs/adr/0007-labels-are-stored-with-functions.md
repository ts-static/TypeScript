# Labels are stored with functions

JavaScript can't tell `() => string` from `() => double`. So a function gets a label when it enters a union in which only its type tells two members apart. The label is the index of its current type among the function types at that place in the union. It is stored on a wrapper, because the original function may be used at another type elsewhere.

```js
const label = (f, index) => Object.defineProperty((...args) => f(...args), "label", { value: index });

// f: (() => string) | (() => double)
const f = label(() => 1.5, 1);
```

The label is part of the contents of a value, like a property of a record. Finding the member of a value is therefore the same for data and functions, and parameters, results, records and arrays need nothing extra. Data has no label, because its contents already show a member that it fits. In a union that joins values, such as `b ? whole : part`, that isn't always the member that the value came from. Ticket 207 changes this with labels for data.

Types decide where a function gets a label, not whether something tests it. A function outside such a union has none, or one that is never read.

## Considered Options

- **Separate variables next to the functions**, which an earlier version of this ADR chose. A label could often be a constant and be removed by later passes. But it changed the signatures of functions, and needed parallel labels for records and arrays, and rules for exports, destructuring, rest parameters, narrowing and reordered unions. Built-in functions such as `map` would have lost it, and every type argument with a label was an error.
- **The type itself instead of an index**: stays right in every union. But a type needs the same text in every file however it is written, which is hard for recursive types, and the texts can be long.
- **A label on every function**: needs no rule for where labels are, but every function would pay for it.
- **An interpreter that keeps types with its values**: simpler for generic code, but slow.
- **Labels only where the program tests them**: emits less, but needs a pass over the whole program before any file is emitted, and a change in one file could change the output of others.

## Consequences

Entering such a union costs a wrapper, and each call through it an extra call. Records and arrays that contain the function are copied. Programs without these unions pay nothing.

An index belongs to one union. If the function moves to a union in which its type has another index, it gets a new wrapper, and records and arrays around it are copied. So `A | B` to `B | A` emits code if functions need labels. Adding a member at the end usually keeps all indices, so this should be rare.

Reading can also be an entry. In `{ k: "a"; f: () => string } | { k: "b"; f: () => double }`, `k` decides and `f` has no label, so a variable that holds only `f` gets one from `k`.

Nobody can observe the wrapper, because comparing functions with `===` is an error.

Generic code doesn't know the type of a function that it receives as a `T`, so it can't label it. If filling in type arguments creates such a union, as in `T | (() => string)` with `T = () => double`, the function gets a version that does (ADR 0006). The same applies where values of type parameters join, as in `[...x, ...y]` and `x ?? y`. This is an error for a generic function that was stored, because its versions aren't known where it is called. A type argument that is such a union itself is no problem where `T` stands alone, because its functions already have the right labels.

# Function labels are separate variables

JavaScript can't tell `() => string` from `() => double`. Where the compiler has to know at runtime which member of a union a function belongs to, it emits a second variable next to the function, the label. A label is the index of the member in the union that is the static type at that place. The function itself is unchanged.

```js
// f: (() => string) | (() => double)
const f = () => 1.5;
const f$ = 1;
```

Types decide where labels are: every parameter, result, property and element has one if its type is a union with members that only a function tells apart. A variable has one only if it is used. A parameter gets its label as a second parameter, and a function with such a result returns both. The label of a property or element is part of the label of the outer value. Data never needs a label of its own, because contents show which member it belongs to.

This replaces the wrapper objects of ADR 0005.

## Considered Options

- **A hidden property on the function or on a wrapper**: needs no extra parameters, but later passes can't remove or simplify it without changing the value itself.
- **An interpreter that keeps types with its values**: simpler for generic code, but slow, and a native backend would still need labels.
- **Labels only where the program uses them**: emits less, but needs a pass over the whole program before any file is emitted, and a change in one file could change the output of others.

## Consequences

Some labels are never used. In return, each file is compiled on its own.

A label that is known at compile time is a constant. The emitted signature of a function depends on its types, so converting a function can need a wrapper only for labels. Built-in JavaScript functions don't know about labels, so library functions such as `map` are compiled like other ts-static code. Until ticket 14 creates versions of generic functions, a type argument that needs a label is an error.

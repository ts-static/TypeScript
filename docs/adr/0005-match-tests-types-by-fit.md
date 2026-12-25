# `match` tests types by fit, and functions carry labels in unions

`match(value, ...handlers)` returns the result of the first handler whose parameter type the value fits. A value fits a type when it could be converted to it: data is judged by its contents, and a function by its current type, which is the type it was last converted to. The exception is a literal that converts to another value: the `bigint` `3` converts to the `double` `3.0` but doesn't fit `double`, and no literal fits `decimal`. JavaScript can't tell `() => string` from `() => double`, so a function in a union carries a label for its current type wherever contents can't decide (ADR 0007). The compiler knows the type behind every label and every tested type, so it compares function types at compile time, and the emitted test only looks at the label.

`unknown` is removed, because matching on it would need a type description on every value converted to it. `switch` is removed, because `match` covers it and also returns a value.

`match` is also the only way to test the kind of a value: there is no `typeof`, `instanceof` or `Array.isArray`. Only comparisons with `null`, `undefined` and literals narrow a variable in `if`.

## Considered Options

- **Match a function by the type it was created with**: a function converted from `() => { x; y }` to `() => { x }` would match the first type but return no `y`. Returning the original function instead would bring back a dropped property, which contradicts ADR 0002.
- **Match exactly**: a `() => double` would not match `() => double | string`, although it can be used as one.
- **Let `{ x: 1, y: 2 }` match `{ x: 1; y?: string }` by dropping `y`**: sound, but a config with a wrongly typed optional property would match and silently lose it.
- **`typeof`**: its `"object"` covers `null`, arrays, records and every class, `"double"` isn't a JavaScript name, and a string can't name a class.
- **`instanceof` with every nominal type**, as in `v instanceof string`: one form for all kinds and allows early returns, but it is a second way to ask what `match` answers.
- **`is<T>(value)` as part of the language**: a library function that uses `match` can do the same (ticket 24).
- **Patterns in `switch`**: `case ({ radius }: Circle) => {}:` parses, but duplicates `match` without returning a value.

## Consequences

A handler can't return from the function around it, so `if (config instanceof Error) return config;` becomes a `match` with the rest of the function in a handler. Several steps that can fail nest, unless a library function chains them.

Annotating a variable can change what matches: `() => 1.0` stored as `() => double` no longer matches `() => 1.0`. A function in such a union needs a label, which costs a wrapper; programs without these unions pay nothing. Collections of mixed values must list their types as a union.

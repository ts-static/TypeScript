# `match` tests types by fit, and functions carry labels in unions

`match(value, ...handlers)` returns the result of the first handler whose parameter type the value fits. A value fits a type when it could be converted to it: data is judged by its contents, and a function by its current type, which is the type it was last converted to. JavaScript can't tell `() => string` from `() => double`, so a function in a union carries a label for its current type wherever contents can't decide (ADR 0007). The compiler knows the type behind every label and every tested type, so it compares function types at compile time, and the emitted test only looks at the label.

`unknown` is removed, because matching on it would need a type description on every value converted to it. `switch` is removed, because `match` covers it and also returns a value.

## Considered Options

- **Match a function by the type it was created with**: a function converted from `() => { x; y }` to `() => { x }` would match the first type but return no `y`. Returning the original function instead would bring back a dropped property, which contradicts ADR 0002.
- **Match exactly**: a `() => double` would not match `() => double | string`, although it can be used as one.
- **Let `{ x: 1, y: 2 }` match `{ x: 1; y?: string }` by dropping `y`**: sound, but a config with a wrongly typed optional property would match and silently lose it.
- **`is<T>(value)`, which narrows the variable**: allows early returns, but the variable would lose properties inside the branch, and nothing requires every member to be covered. It can be added later.
- **Patterns in `switch`**: `case ({ radius }: Circle) => {}:` parses, but duplicates `match` without returning a value.

## Consequences

Annotating a variable can change what matches: `() => 1.0` stored as `() => double` no longer matches `() => 1.0`. A function in such a union needs a label, which costs a wrapper; programs without these unions pay nothing. Collections of mixed values must list their types as a union.

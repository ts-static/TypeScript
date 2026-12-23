# Whole-number literals are `bigint`, and `number` is called `double`

A numeric literal without a decimal point or exponent is a `bigint`, and array indexes and `length` are `bigint`. `number` is renamed to `double`, which includes `NaN` and `Infinity` as in JavaScript. A `bigint` converts to `double` implicitly only when every value it can have is proven to be exactly representable, and `/` always means `double` division.

## Considered Options

- **Make `NaN` and `Infinity` separate members of a union**, which an earlier version of this ADR chose. Invalid results would be handled like any other error, but nearly every result of arithmetic would need a test before use. Types stay true without it, so it is postponed to an optional milestone (ticket 06).
- **Throw when an operation produces `NaN` or `Infinity`**: keeps arithmetic types simple, but needs a check after every operation.
- **Return `bigint | undefined` from `%` and `**` on `bigint`**: shows that they can fail, but `i % size` would need a test even where `size` can't be zero, because there are no range proofs yet. JavaScript's exception is a panic, so no type becomes false.

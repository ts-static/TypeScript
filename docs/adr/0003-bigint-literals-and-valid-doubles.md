# Whole-number literals are `bigint`, and `double` holds only valid numbers

A numeric literal without a decimal point or exponent is a `bigint`, and array indexes and `length` are `bigint`. `number` is renamed to `double`, which excludes `NaN` and `Infinity`; where an operation can produce them they appear as separate members of a union type, so invalid results are handled like any other error. A `bigint` converts to `double` implicitly only when every value it can have is proven to be exactly representable, and `/` always means `double` division.

## Considered Options

- **Throw when an operation produces `NaN` or `Infinity`**: keeps arithmetic types simple, but hides a failure from the type system that every other error exposes.

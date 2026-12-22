# Union values keep one view per matching member

A value converted to a union can match several members that no kind test tells apart, such as `{ x, y }` to `{ x } | { y }`. It keeps a separate view for each of them, and a kind test drops the views that don't pass. No such conversion is an error. `docs/ts-static/type-theory.md` has the full rules.

This replaces the first version of the spec, which made ambiguous conversions an error.

## Considered Options

- **Reject ambiguous conversions**: simple to implement, but it also rejects harmless ones such as `[]` to `string[] | number[]` or `Dog` to `Dog | Animal`.
- **Keep the properties of all matching members in one object**: needs no extra representation, but gives false types. `{ x: 1 } | { y: 2 }` converts to `{ x: 1; y?: "s" } | { y: 2; x?: "t" }`, and after testing `y === 2` the property `x` would still be `1`.
- **As before, but reject conversions where a kept property could conflict**: sound, but it reports an error for a property that the source type doesn't mention.

## Consequences

Unions whose members exclude each other, including the usual discriminated unions, stay ordinary JavaScript values. Other unions may need more than one object at runtime, and code that narrows them. Such a value is one ordinary object with the properties of all its views, plus a hidden list of the views, so reading a property needs no extra code. Only the largest views of data are stored, because a smaller copy adds nothing. Functions keep every view, with labels as described in ADR 0005, and ADR 0006 covers generic code.

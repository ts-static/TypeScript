# Objects are immutable values without identity

Objects and arrays cannot be modified and have no observable identity. Using a value at a type with fewer properties yields a new value with exactly that type's properties (for unions, see ADR 0004), including inside arrays and across function arguments and results, and `===` compares contents. This closes the holes TypeScript has through shared mutable references and through properties the type no longer mentions, and it gives every type a fixed layout for a later native backend.

## Considered Options

- **Keep JavaScript's sharing and reject unsafe programs**: keeps emitted code unchanged, but would ban many harmless spreads, because any value might carry undeclared properties.

## Consequences

Emitted JavaScript depends on types, so ts-static cannot be compiled by erasing type annotations. Conversions and `===` can take time proportional to the size of the value. Local, explicitly marked mutability is planned for later and must not be capturable by closures.

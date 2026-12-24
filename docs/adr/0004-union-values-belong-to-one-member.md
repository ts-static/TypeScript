# A union value belongs to one member, the first that fits

A value can match several members of a union that nothing tells apart, such as `{ x, y }` for `{ x } | { y }`. It becomes the first member that its type converts to, and has exactly the properties of that member. A written union in which a later member converts to an earlier one is an error, because that member would lose its own values: `Dog | Animal` is allowed, `Animal | Dog` is not. `docs/ts-static/type-theory.md` has the full rules.

This is the same rule as for `match`, which takes the first handler that fits and reports one that can't be reached.

## Considered Options

- **Keep a view for every matching member**, which an earlier version of this ADR chose. Then `const { x, y } = c` could give `"a"` and `"b"` for `{ x: "a"; y?: "s" } | { y: "b"; x?: "t" }`, a combination that no member allows. It also needed labels for data, code for every test, and special rules for destructuring, spreading and `===`.
- **Report values that match several members**: a value that fits `A` would no longer always fit `A | B`, so adding a member to a union could cause errors elsewhere.
- **Take the first member, but prefer a later one that keeps more**: allows `Animal | Dog`, but is harder to explain, and adding a member can change results.
- **Report only members that no value can reach**: some members would still lose a part of their own values without an error.

## Consequences

Union values are ordinary JavaScript values, and narrowing works as in TypeScript. Adding a member at the end never changes the result for a value whose type some member took whole before. It can if the type was split by a union of literals, because the new member may take it whole. Reordering a union can change results for values that fit several members. The compiler has to keep the order in which a union was written, which TypeScript doesn't.

The member is chosen with the types known where the conversion is written. So `Dog` becomes an `Animal` in `OrDog<Animal>` (with `type OrDog<T> = T | Dog`), but stays a `Dog` in a generic function that returns it as `T | Dog`, because a `Dog` doesn't convert to `T`, not even with `T extends Animal`.

Unions such as `{ x; y? } | { x; z? }` are errors in either order. They have to be written as one record or be given a discriminant.

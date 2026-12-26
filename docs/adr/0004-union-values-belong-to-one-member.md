# A union value belongs to one member, the first that fits

A value can match several members of a union that nothing tells apart, such as `{ x, y }` for `{ x } | { y }`. A value whose type is a member stays as it is. Any other value becomes the first member that its type converts to, and has exactly the properties of that member. It is an error if a later member would keep something that is lost.

Values are only joined by `?:`, `??`, lists, `match`, several `return`s and spreads: the type is the union of all types, in the order of the code, and nothing is dropped. A declared type or a parameter in which a later member converts to an earlier one is an error: `Dog | Animal` is allowed, `Animal | Dog` is not. A return type can be such a union, because an inferred type can be one too. `docs/ts-static/type-theory.md` has the full rules, and `docs/ts-static/member-choice.md` examples.

This is the same rule as for `match`, which takes the first handler that fits and reports one that can't be reached.

## Considered Options

- **Keep a view for every matching member**, which an earlier version of this ADR chose. Then `const { x, y } = c` could give `"a"` and `"b"` for `{ x: "a"; y?: "s" } | { y: "b"; x?: "t" }`, a combination that no member allows. It also needed labels for data, code for every test, and special rules for destructuring, spreading and `===`.
- **Report values that match several members**: a value that fits `A` would no longer always fit `A | B`, so adding a member to a union could cause errors elsewhere.
- **Take the first member, but prefer a later one that keeps more**: allows `Animal | Dog`, but is harder to explain, and adding a member can change results.
- **Take the first member without an error**, which this ADR chose until 2026-12-26 (ticket 152): `{ title, id }` silently lost its `id` in `{ title } | { title?; id }`, also far away from the union, for example when a function was passed on.
- **Reduce inferred unions**, as TypeScript does and as we did until then: `b ? guest : admin` became a `Guest`. In TypeScript that only makes a type shorter, but here it deleted the `rights` of the admin.
- **An error for every dropped property**: `Dog | Animal` would refuse a `{ name, breed, age }`.
- **An error where an inferred union has an unsafe order**, or let the compiler order it: the error would be at the call of a generic function such as `either`.
- **Report only members that no value can reach**: some members would still lose a part of their own values without an error.

## Consequences

Union values are ordinary JavaScript values, and narrowing works as in TypeScript. Adding a member at the end can cause an error for a value that loses something. Without an error, it only changes the result if the new member is exactly the type of the value, or if the type was split by a union of literals, because the new member may take it whole. Reordering a union can only change the type of a number, or cause or remove an error. The compiler has to keep the order in which a union was written, which TypeScript doesn't.

The member is chosen with the types known where the conversion is written. A `Dog` stays a `Dog` in `OrDog<Animal>` (with `type OrDog<T> = T | Dog`), and also in a generic function that returns it as `T | Dog`, because a `Dog` doesn't convert to `T`, not even with `T extends Animal`. The other way round, `<T>(v: T, dog: Dog): T | Animal => dog` loses the `breed` also for `T = Dog`, without an error.

Declared unions such as `{ x; y? } | { x; z? }` are errors in either order. They have to be written as one record or be given a discriminant.

# Labels for functions

Status: resolved
Milestone: 1
Blocked by: 19
Parent: 13

Spec: `.scratch/ts-static/spec.md`

## What to build

Labels as described in ADR 0007: a function that enters a union in which only its type tells two members apart is wrapped, and the wrapper stores the index of its type.

- Labels where a function enters such a union, by a conversion or by a read
- Conversions that depend on the member a function belongs to test the label. Since ticket 19 they are error 18199, because `getMemberTest` in `checker/conversions.go` finds no test.
- Calling a union of functions converts the arguments to what the called function declares. This replaces error 18201 for unions (`convertArgument` in `checker/conversionwalker.go`). It stays for functions that are known only by a constraint, which is ticket 14.
- A call where filling in type arguments creates such a union is error 18198 until ticket 14

## Done when

- [x] `{ x: 1; f: () => string } | { x: 1; f: () => double }` converts to `{ x: 1; f: () => double } | { x: 1 }`, and only a value of the first member loses `f`
- [x] A union of functions receives an argument with exactly the properties that the called function declares
- [x] `c.f` read from `{ k: "a"; f: () => string } | { k: "b"; f: () => double }` has the right label, also with destructuring, `o[k]` and when iterating over a tuple
- [x] `identity<F | G>(f)` and `[f, g][Symbol.iterator]()` work and keep the labels
- [x] `F | G` to `G | F` changes the labels, also inside arrays, records and function types
- [x] `F | G` to `F | G | H` emits no code, and neither does `A | B` to `B | A` without labels
- [x] Programs without ambiguous unions have no labels

## Design

Below, `F` is `() => string`, `G` is `() => double` and `H` is `() => bigint`. A union is **ambiguous** if only the types of functions tell two of its members apart, so that `getMemberTest` finds no test without labels. `F | G` and `{ x: 1; f: F } | { x: 1; f: G }` are ambiguous, and `F | undefined` and `{ k: "a"; f: F } | { k: "b"; f: G }` are not.

**Where labels are:** in a value of an ambiguous union, every function that is needed to tell its members apart has a label. Types alone decide this, so each file can be compiled on its own. A label anywhere else is ignored, and is replaced when the function enters an ambiguous union again.

**Index:** the label is the index of the function's current type among the function types at its place, in written order. Only the members that are ambiguous with each other, directly or through other members, are counted together. In `{ x: 1; f: F | G } | { x: 1; f: H }`, the types at `f` are `F | G | H`, so 0 and 1 mean the first record and 2 means the second. The index is therefore also right for the type of `v.f`. Other members, such as `undefined`, don't count.

**Entering:** a conversion from a type that doesn't guarantee these labels adds them. This includes parts of a value, so `F[]` to `(F | G)[]` copies the array, and `() => F` to `() => F | G` needs a wrapper that labels the result. If the function needs a wrapper anyway, to convert arguments or results, the same one has the label. If the source already guarantees the labels and all indices stay the same, nothing is emitted.

**Changing the index:** a conversion between ambiguous unions finds the member of the source as usual, and gives the function the index in the target: `v => v.label === 0 ? label(v, 1) : label(v, 0)` for `F | G` to `G | F`. Adding a member at the end changes no index, unless the new member is ambiguous with members that were counted separately before, such as `{ k: string; f: H }` after `{ k: "a"; f: F } | { k: "b"; f: G }`.

**Narrowing:** if a kind test removes a member, the indices of the others can change. The value is then converted from the declared to the narrowed type where it is used. This is rare, because a kind test can't tell `F` from `G`.

**Reading:** a read enters an ambiguous union when the union of the property types is ambiguous, but the members that were read from aren't. The member that contents show gives the label: `label(c.f, c.k === "a" ? 0 : 1)`. If `c.f` already has a label within its member, as in `{ k: "a"; f: F | G } | { k: "b"; f: G | H }`, its index is changed in the same way. After `c.k === "a"`, the type of `c.f` is just `F`, so no label is needed. The same applies to destructuring, `o[k]` and iterating over a tuple.

**Testing:** a label is one more test for `getMemberTest`: `v => v.f.label === 0 ? { x: v.x } : v`. Calls use the same test: `f.label === 0 ? f({ x: o.x }) : f(o)`. `[]` belongs to both members of `F[] | G[]`, so the first one counts, as for data.

**Property:** `label` isn't enumerable, so `console.log(f)` doesn't print it.

**Wrapping again:** a wrapper that only has a label keeps the original function, so that a new label doesn't add another layer.

**Generic code:** `T` can stand for an ambiguous union, because its functions already have the right labels. It is error 18198 if filling in type arguments makes members from different parts of a union in the signature ambiguous, in a way that the generic code couldn't see. Examples are `T | F` with `T = G` or `T = F | G`, because an `F` from the generic code would have no label, and `T | U` with `T = F | G` and `U = G | F`, because the indices differ. A conversion in generic code that has to know whether a value belongs to `T` stays error 18198, as before.

Rejected: labels in separate variables, the type itself as the label, and labels only where the program tests them, see ADR 0007.

## Comments

- Done before the labels: `(kind: …, value: …) => …` converts to `(...args: Pair) => …`, where `Pair` is a union of tuples. The other direction works if no argument has to be converted, and is error 18199 otherwise.
- The first design had labels in separate variables, with a second parameter for a parameter and `[value, label]` for a result. It was dropped on 2026-12-23, because storing the label with the function needs far fewer rules.
- The text of the type as the label was also considered. It never has to change, but recursive types need an algorithm that gives every way of writing a type the same text.
- Done: `checker/labels.go` decides where labels are, and `checker/labelwalker.go` finds the reads that need another label. Such a read converts the value that is read from, so `c.f` becomes `convert(c).f`. A parameter that is a pattern is destructured in the body instead, if it needs that.
- If ambiguous members are arrays, dictionaries or tuples with a rest element, their parts have no fixed place. The function types of all parts are then counted together.
- Each distinct function type has its own index, also if one converts to the other, because a function belongs only to its current type.
- Default values in patterns were not converted before, so `({ c = longer }: { c?: { x: double } }) => c` could return undeclared properties. They are converted now.
- Still error 18199: `(k, h) => …` as a function whose parameters are a union of tuples, if the label of one argument depends on another one. `(...[k, h]) => …` works. The same error is given for `next()` on a union of iterators, because a library method can't be wrapped.
- Model 6 covers functions without parameters with the argument `functions`, and converts every value twice to check the labels. Seeds 1 to 12 with 1500 cases gave no wrong value.

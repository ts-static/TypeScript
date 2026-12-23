# Report union members that lose their own values

Status: resolved
Milestone: 1
Blocked by: 07
Parent: 13

Spec: `.scratch/ts-static/spec.md`

## What to build

- Report a written union in which a later member converts to an earlier one, at the later member. This needs only the order in the source, so it doesn't depend on ticket 19. Unions of primitives, such as `string | "a"`, are not reported.
- Look through type aliases, so `V | Dog` is reported when `V` contains `Animal`
- Convert a value that fits several members wherever the order makes no difference: one of the members is the type itself, or converts to all the others, or all give the same result. Where it does, error 18197 stays until ticket 19.
- Tell members of the source apart by a required property that the other doesn't declare, such as `{ x; a } | { y; b }`

Some unions in the suite become errors, for example `{ name } | { name; bark }` in `staticConversionUnneeded.ts` and `d`, `e` and `optional` in `staticUnionConversion.ts`.

## Done when

- [x] `Animal | Dog`, `{ x } | { x; z }` and `{ x; y? } | { x; z? }` are errors, and `Dog | Animal` is not
- [x] `{ name, bark, age }` to `Dog | Animal` gives a `Dog`
- [x] `{ x; a } | { y; b }` converts to `{ x } | { y }`

## Comments

- The error compares the written parts of a union (`checkUnion` in `checker/staticrules.go`), so the order in which the checker sorts the members doesn't matter. Members with the same structure are not reported.
- A record with a union of literals is compared as a whole, so `{ kind: "a" } | { kind: "a" | "b"; x }` is allowed. A conversion splits such a record only if no member takes it whole.
- Of several members that a value converts to, one that converts to the others must come before them, so the others are ignored. Error 18197 stays where several remain with different results. This now includes `{ x, y }` to `{ x } | { y; x? }`, which was accepted because the second member keeps everything.
- `Object.hasOwn` tells members apart by a property, if no other test does. It is not used for properties that the library declares, because they can be inherited from a prototype.
- Checked with 9,000 random conversions between records. The 3,180 accepted ones gave the first written member for all 38,160 values. The generator is not part of the repo.
- Only the declaration of a generic union is reported. `OrDog<Animal>` with `type OrDog<T> = T | Dog` stays `Animal | Dog`, and a `Dog` stays whole in it. Collapsing it to `Animal` was considered and dropped, because the value returned by a generic function could then have properties that its type doesn't declare.

# Report union members that lose their own values

Status: ready-for-agent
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

- [ ] `Animal | Dog`, `{ x } | { x; z }` and `{ x; y? } | { x; z? }` are errors, and `Dog | Animal` is not
- [ ] `{ name, bark, age }` to `Dog | Animal` gives a `Dog`
- [ ] `{ x; a } | { y; b }` converts to `{ x } | { y }`

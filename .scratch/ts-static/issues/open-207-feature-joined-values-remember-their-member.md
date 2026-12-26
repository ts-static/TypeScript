# A value keeps the member that it came from, with a label in a wrapper

Status: ready-for-agent
Kind: feature
Effect: joining values can change what a later conversion gives
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: ADR 0002, 0006 and 0007, `docs/ts-static/member-choice.md` section 11, ticket 152 "Review"

## Problem

```ts
type Full = { title: string; note: string };
type Part = { title: string; note?: string };
type Target = { title: string; note: string } | { title: string };
const either = <S, T>(first: boolean, left: S, right: T): S | T => first ? left : right;
const whole: Full = { title: "Go", note: "new" };
const part: Part = { title: "Go", note: "new" };
const direct: Target = part; // { title: "Go" }
const joined: Target = either(false, whole, part); // { title: "Go", note: "new" }
```

The contents of `part` also fit `Full`, which comes first in the joined union. In the same way, a `bigint` 1 that is joined with the literal `1` can become the `double` 1.0.

Joining no longer drops anything (ticket 152), but which member a joined value belongs to is still decided by its contents.

## Decided

Decided by the user on 2026-12-26: if a value of a union could belong to several members, it carries a label with its member, and conversions use it. So joining never changes what a later conversion gives.

- The label isn't part of the value. A wrapper contains both, the index of the member and the value. So `===`, `match` on data and `console.log` see only the value, and ADR 0002 stays true. A number or text can have a label too, as in `1 | bigint`.
- Generic code labels an `S | T` with 0 or 1, because the two could overlap. The caller knows the type arguments, and re-indexes the result to its own union as part of the conversion. The same goes for every conversion to another union. This needs no hidden arguments.
- `null` and `undefined` never need a label, and neither does a union whose contents always show the member
- Rejected: that the first member that the contents fit counts, an error at the conversion, a label inside of the value, and a label that names the type
- Changes ADR 0007: data can need a label, and the type decides whether a value is a wrapper. Functions should use the same wrapper instead of a property.
- To be solved: every read, call and test of such a union, also after narrowing, has to go through the wrapper. Stored generic functions that test a `T` have to recognise one. The fields of a class aren't converted, so a generic class has to re-index when a field is read.
- A prototype outside of the compiler, with flat records, literals, `bigint` and type arguments that are unions, found no difference in 400,000 conversions. Without labels, joining changed 5% of them.

## Combinations

- Reads, calls, patterns, `match`, `===` and spreads of such a union, also after narrowing
- Lists, records, tuples, dictionaries and functions that contain one, and results of generic functions with many of them
- Recursive types, types that grow, and generic classes (not supported yet)
- Versions of generic functions, and copies in other files
- `null`, `undefined`, literals next to their base type, and empty lists, which belong to several list types

## Done when

- [ ] The program gives `{ title: "Go" }` twice, and `1 | bigint` keeps a `bigint` 1 on its own and inside of a record
- [ ] `const tools = { either }` works with two function types, instead of error 18244
- [ ] Functions and data use the same wrapper, and unions whose contents show the member have none
- [ ] ADR 0007, the type theory and the collection say what was built
- [ ] A model compares joining first with converting directly

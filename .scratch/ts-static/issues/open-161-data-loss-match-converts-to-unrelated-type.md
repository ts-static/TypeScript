# `match` converts to a type that has nothing in common

Status: ready-for-agent
Kind: data-loss
Effect: data gets lost without an error, also outside of generic code
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`, ADR 0006
Read: type theory "Conversion", "Which member takes a value" and "Matching", ADR 0004

## Problem

**Since ticket 152** (2026-12-26): the first program gives `{ phone: "123" }` twice. `Contact` is still no error, and the second handler still is.

```ts
type Contact = { email?: string } | { phone: string };
const keep = (c: Contact): Contact => match(c, (o: Contact) => o);
const same = (c: Contact): Contact => c;
console.log(keep({ phone: "123" }), same({ phone: "123" }));
```

`keep` gives `{}`, and `same` gives `{ phone: "123" }`.

TypeScript doesn't assign a `{ phone: string }` to a `{ email?: string }`, because they have no property in common (error 2559). So conversions don't consider it either, and `Contact` is no error. `match` goes by fit, where the value belongs to `{ email?: string }`, and drops the phone number. With a handler for each member, there is an error at least:

```ts
type Contact = { email?: string } | { phone: string };
const call = (c: Contact): string => match(c, (o: { email?: string }) => "email", (o: { phone: string }) => o.phone);
```

The second handler is error 18231, "the earlier handlers cover every value".

The type theory doesn't mention the rule about common properties. By its text, a `{ phone: string }` converts to `{ email?: string }`, so `Contact` would be an error, and `{ phone: string } | { email?: string }` the right order.

## Decided

By the user on 2026-12-26:

- **A value fits a type that it has nothing in common with**, if all properties of that type are optional. So `Contact` is error 18219, like every other union in the wrong order, and has to be `{ phone: string } | { email?: string }`. The type theory says this already.
- Error 2559 stays for a direct conversion, where it finds typos. So whatever converts to a type fits it (ticket 134), but a value can fit without converting directly.
- `T extends { email?: string }` gives the same answer as a handler (ticket 136)
- Known disadvantage: `{ street?: string } | { total?: double }` is an error in either order. It needs a `kind`, or one record with both properties.
- An inferred union keeps both: `b ? options : phone` is allowed, and `phone` stays whole (ticket 152, which reversed error 2559 here)
- If a type argument creates such a union, as `{ email?: string } | T` does for `T = { phone: string }`, a value of type `T` stays whole. A direct conversion of a `{ phone: string }` to it is error 2559, because it would become `{}`.
- `{}` still accepts every record
- Rejected: types with nothing in common don't fit. Then properties that a handler doesn't mention would decide whether it runs, and `{}` would fit `{ email?: string }`, but `{ note: "x" }` wouldn't.

Found with model 17 (ticket 51) on 2026-12-26, with the compiler at a617b3311f.

## Parts

These bugs have the same cause, or probably the same, see "Bugs" in `docs/agents/ts-static.md`. They are done together with this ticket.

| Ticket | Problem | Cause |
| --- | --- | --- |
| 160 | `rest` loses properties if another member has only optional ones left | suspected |

## Done when

- [ ] Every ticket under "Parts" is resolved, or moved if it has another cause
- [ ] The type theory says how error 2559 and fit differ
- [ ] Each point under "Decided" has a test
- [ ] No value loses a property in the programs above, with tests for `match`, unions and generic functions
- [ ] Model 17 finds no difference without its exclusion for 161, `isLeftOut("161")`, which is then removed

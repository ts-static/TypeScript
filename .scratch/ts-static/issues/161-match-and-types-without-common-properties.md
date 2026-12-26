# `match` converts to a type that has nothing in common

Status: needs-triage
Priority: high, data gets lost without an error, also outside of generic code
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`, ADR 0006
Read: type theory "Conversion", "Members that lose their own values" and "Matching", ADR 0004

## Problem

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

## Question

- **The union is an error**, as the type theory says now. Error 2559 stays for a direct conversion, or goes. `Contact` has to be written in the other order.
- **Types with nothing in common don't fit either.** Then a value without properties still fits `{ email?: string }`, and whether `match` chooses a handler depends on properties that its type doesn't have.

Found with model 17 (ticket 51) on 2026-12-26, with the compiler at a617b3311f.

## Done when

- [ ] The question is decided, and the type theory says it
- [ ] No value loses a property in the programs above, with tests for `match`, unions and generic functions
- [ ] Model 17 finds no difference without its exclusion for 161, `isLeftOut("161")`, which is then removed

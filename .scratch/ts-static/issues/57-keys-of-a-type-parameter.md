# Keys that a type parameter may not have

Status: ready-for-agent
Priority: high, after ticket 11 and before tickets 51 and 52
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Generic code"

## Problem

```ts
const f = <T extends { a?: bigint; b?: bigint }>(): keyof T => "b";
const r: "a" = f<{ a: 1 }>();
console.log(r); // b
```

TypeScript accepts a key for `keyof T` if the constraint of `T` has it. But a type argument doesn't have to declare an optional property of the constraint. A key that is only covered by an index signature is no problem since ticket 70, because a record no longer satisfies the constraint of a dictionary.

Found by the review of TypeScript's rules (ticket 53) on 2026-12-25 at 45269b19cb. See also `docs/ts-static/unsound-rules.md`.

## Decided

By the user on 2026-12-25, for tickets 48 and 57 together, which replaces the decision to postpone them:

- A value is accepted for a type that depends on `T`, such as `T["a"]` or `keyof T`, only if it fits for every possible `T`
- So only the keys that every member of the constraint requires are accepted, and values of type `keyof T` or of a `K extends keyof T`
- Rejected: to accept no literal at all, which would give up `"a"` for `T extends { a: string }`
- The rule is in `structuredTypeRelatedToWorker` in `checker/relater.go`, in the case for a target with `TypeFlagsIndex`. Explicit type arguments for `K extends keyof T` use the same rule. It also decides whether `{ a: 1 }` converts to `{ [P in keyof T]?: bigint }`, see ticket 58.

## Done when

- [ ] The program is an error
- [ ] A required key still works, also from a constraint that is an intersection
- [ ] A literal as an argument or type argument for `K extends keyof T` inside of the generic function is covered

## Comments

Postponed by the user on 2026-12-25, and decided later on the same day. Ticket 70 solved a second program, with the constraint `{ [key: string]: bigint }`, which this ticket no longer lists.

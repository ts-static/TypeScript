# Keys that a type parameter may not have

Status: needs-triage
Priority: postponed by the user on 2026-12-25
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Generic code"

## Problem

```ts
const f = <T extends { a?: bigint; b?: bigint }>(): keyof T => "b";
const r: "a" = f<{ a: 1 }>();
console.log(r); // b

const g = <T extends { [key: string]: bigint }>(): keyof T => "b";
const s: "a" = g<{ a: 1 }>();
console.log(s); // b
```

TypeScript accepts a key for `keyof T` if the constraint of `T` has it. But a type argument doesn't have to declare an optional property of the constraint, or a key that is only covered by an index signature.

Found by the review of TypeScript's rules (ticket 53) on 2026-12-25 at 45269b19cb. See also `docs/ts-static/unsound-rules.md`.

## Proposed

Nothing here is decided.

- Only the keys of required properties of the constraint are accepted, and values of type `keyof T` or of a `K extends keyof T`
- Simpler alternative: accept no literal at all. It gives up `"a"` for `T extends { a: string }`, which is right.
- The rule is in `structuredTypeRelatedToWorker` in `checker/relater.go`, in the case for a target with `TypeFlagsIndex`. Explicit type arguments for `K extends keyof T` use the same rule.

## Done when

- [ ] Both programs are errors
- [ ] A required key still works, also from a constraint that is an intersection
- [ ] A literal as an argument or type argument for `K extends keyof T` inside of the generic function is covered

## Comments

**Decided** (user, 2026-12-25): postponed. The same rule decides whether `{ a: 1 }` converts to `{ [P in keyof T]?: bigint }`, see ticket 58. The recommendation was to accept only the keys that every member of the constraint requires. Ticket 70 solves the second program, because a record no longer satisfies the constraint of a dictionary.

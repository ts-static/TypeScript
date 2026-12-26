# Keys that a type parameter may not have

Status: resolved
Priority: high, before tickets 51 and 52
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

- [x] The program is an error
- [x] A required key still works, also from a constraint that is an intersection
- [x] A literal as an argument or type argument for `K extends keyof T` inside of the generic function is covered

## Comments

Postponed by the user on 2026-12-25, and decided later on the same day. Ticket 70 solved a second program, with the constraint `{ [key: string]: bigint }`, which this ticket no longer lists.

Done on 2026-12-25, see `getRequiredKeys` in `checker/staticgenerickeys.go`. By the same rule:

- `keyof U` no longer converts to `keyof T` for `T extends U`, because `U` can have optional keys that `T` doesn't declare. Types without generic code had the same bug: a `Keys<{ a?: 1; c: 1 }>` converted to `Keys<{ c: 1 }>` for `type Keys<T> = { key: keyof T }`.
- The keys of a copy such as `{ [P in keyof U]: bigint }` are only required if they are in `U`
- `t[k]` with an optional key still works, as in `<T extends { a?: bigint }, K extends "a">(t: T, k: K) => t[k]`. The type is `unknown` if the type argument doesn't declare the key, so it is never false.

Covered by `staticExactParts` and `staticExactPartsErrors`.

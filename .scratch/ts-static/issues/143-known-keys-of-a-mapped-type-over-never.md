# New values for a known key of a mapped type if `T` is `never`

Status: needs-triage
Priority: high
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Generic code", there also "Generic keys", tickets 96 and 121

## Problem

```ts
type Named = { name: string };
type Flags<T> = { [P in keyof T]: boolean };
const isValid = <T extends Named>(list: T[]): Flags<T>["name"] => true;
const nothing: never = isValid([]); // no error, and nothing is true
```

For `T = never`, `Flags<T>` is `never`, and so is `Flags<T>["name"]`. But a value converts to it if it converts to `boolean`, because the compiler replaces the access by the type of the entries. Ticket 121 changed that only for a generic key, such as `Flags<T>[K]`.

Found with ticket 121 on 2026-12-26, and already there before it.

## Open

Accepting no new value, as for a generic key, was tried in ticket 121. It is one condition in `acceptsNewEntry` in `checker/staticgenerickeys.go`: `getHomomorphicTypeVariable(mappedType) == nil`. But then this read becomes an error too:

```ts
type Form<T> = { [P in keyof T]: { value: T[P] } };
const readName = <T extends Named>(form: Form<T>): Form<T>["name"] => form["name"];
```

The type of `form["name"]` is `{ value: T["name"] }`, so the compiler can't tell a read from a new value. With a generic key, `form[key]` has the type `Form<T>[K]`.

- Proposed: accept no new value, and give `form["name"]` and `form.name` the type `Form<T>["name"]`. It isn't known yet whether that breaks other programs.
- Alternative: accept no new value, and leave the type of the read. Then `readName` has to return `{ value: T["name"] }`.
- A mapped type that isn't over `keyof T`, such as `{ [P in K | "a"]: double }["a"]`, isn't affected, because the key is always there

## Done when

- [ ] `isValid` is an error, also with `form.name`, `?`, `-?` and an alias
- [ ] `readName` compiles, or is an error by a decision

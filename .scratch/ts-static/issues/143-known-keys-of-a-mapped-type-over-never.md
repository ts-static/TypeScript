# New values for a known key of a mapped type if `T` is `never`

Status: done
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

## Decided

By the user on 2026-12-26:

- **No new value converts to it**, as for a generic key (ticket 121). The error suggests the type of the content, such as `Field<T["name"]>` or `boolean`.
- `form.name` and `form["name"]` keep the type of their content. So this read becomes an error, and has to return `{ value: T["name"] }`:

```ts
type Form<T> = { [P in keyof T]: { value: T[P] } };
const readName = <T extends Named>(form: Form<T>): Form<T>["name"] => form["name"];
```

- That matches ticket 48, where `product.size` has the declared type and doesn't convert to `T["size"]`
- A mapped type that isn't over `keyof T`, such as `{ [P in K | "a"]: double }["a"]`, isn't affected, because the key is always there
- Rejected: `form["name"]` gets the type `Form<T>["name"]`, which changes the type of every such read

Tried in ticket 121: it is one condition in `acceptsNewEntry` in `checker/staticgenerickeys.go`, `getHomomorphicTypeVariable(mappedType) == nil`.

## Done when

- [x] `isValid` is an error, also with `form.name`, `?`, `-?` and an alias
- [x] `readName` is an error that suggests `{ value: T["name"] }`, which compiles
- [x] The type theory describes it

## Comments

Done on 2026-12-26, see `getMappedTypeThatCanBeNever` in `checker/staticgenerickeys.go`. Covered by `staticMappedNeverKeys` and `staticMappedNeverKeysErrors`. Follows from the rule:

- `Form<Form<T>>["name"]` and `Flags<T & { age: bigint }>["age"]` accept no new value either, because they are `never` for `T = never`. `Flags<{ [P in K | "a"]: double }>["a"]` does.
- `Form<T>["name"]["value"]` doesn't accept a `T["name"]`
- A value that already has the type still converts to it, also in unions, lists and records. A `T["name"]` converts to `Same<T>["name"]`, and an entry `Wide<T>["name"]` to `Form<T>["name"]`.
- The error suggests a type only if the value converts to it, so there is no suggestion for `Form<Form<T>>["name"]`, as in ticket 121

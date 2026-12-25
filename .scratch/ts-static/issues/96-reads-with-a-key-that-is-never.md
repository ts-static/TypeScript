# A result of type `Sizes[K]` if `K` is `never`

Status: needs-triage
Priority: high
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Generic code", there also "A constraint is an upper bound", ticket 48

## Problem

```ts
type Sizes = { small: double; large: double };
const zero = <K extends keyof Sizes>(keys: K[]): Sizes[K] => 0.0;
const nothing: never = zero([]); // no error, and nothing is 0
```

A value is accepted for `Sizes[K]` if it fits every property. But the inferred type of `[]` makes `K` `never`, and then `Sizes[K]` is `never`, which has no values. `zero<never>([])` does the same. With a parameter `key: K`, it can't happen, because no argument has the type `never`.

Conditional types had the same problem, and there no value converts to one that is `never` for `T = never`, see `convertsToConditional`.

Found with ticket 48 on 2026-12-25, and already there at ccd2e10012. Ticket 48 decided that `0.0` is accepted, and to check a `K` that is `never`.

## Alternatives

- A type argument of `never` is an error, where the result type mentions `Sizes[K]`. `zero([])` needs a type argument then.
- `K` is inferred as its constraint instead of `never`, and an explicit `never` is an error
- No value converts to `Sizes[K]`, which gives up `0.0` everywhere

## Done when

- [ ] Both programs are errors, or have a true type
- [ ] The rule is covered for `{ value: Sizes[K] }`, `Sizes[K][]` and a `K` in another generic function

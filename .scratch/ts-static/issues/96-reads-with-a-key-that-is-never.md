# A result of type `Sizes[K]` if `K` is `never`

Status: resolved
Priority: high
Blocked by: 92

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

## Decided

By the user on 2026-12-25. It replaces the detail of ticket 48 that `0.0` is accepted for `Sizes[K]`:

- `never` stays an ordinary type argument, and still converts to everything, because it is the union without members
- **A new value is accepted for a type only if it fits whatever the type parameters stand for, including `never`.** So no new value is accepted for `Sizes[K]`, as for `T` and `T["a"]`. The same holds for `[double, double][I]` and for a dictionary with a `K extends string`.
- A value that already has the type `Sizes[K]` is accepted, such as `sizes[key]`
- Known disadvantage: `(saved, key: K): Sizes[K] => saved[key] ?? 1.0` needs the result type `double`
- `f(0.0)` is an error in a generic function if `f` expects a `Sizes[K]`. Calls with a known key, such as `set(sizes, "small", 0.5)`, still work.
- Types that have values for `never` too stay as they are: `T[]`, `{ list: T[] }`, `T | "none"`, and `double`
- Rejected: `never` as a type argument is an error. `K` can also become `never` inside of another generic function.
- Rejected: `never` doesn't convert to other types. `cond ? 1 : fail("…")`, a `Result<bigint, never>`, and `return s` after all cases of a union would be errors.

## Done when

- [x] Both programs are errors in `zero`, whose message suggests to write the type of the properties, such as `double`
- [x] The rule is covered for `{ value: Sizes[K] }`, `Sizes[K] | string`, `Sizes[K][]`, tuples, dictionaries, arguments, and a `K` in another generic function
- [x] `sizes[key]` as a result, `===` between `sizes[key]` and a literal, and calls with a known key still work, with printed output
- [x] The types that stay as they are are covered with `never` as a type argument
- [x] `unsound-rules.md` says so, and `zero` in `staticExactParts` is changed

## Comments

Done on 2026-12-26, see `comparesWithConstraint` in `checker/staticgenerickeys.go`. Covered by `staticNeverKeys` and `staticNeverKeysErrors`. Notes:

- A dictionary without known keys isn't affected: `Entries[K]` is `double | undefined` for every `K`, also for `never`, so it has values and accepts new ones. With known keys, as in `{ small: double; [name: string]: double }[K]`, a new value is an error.
- For `Sizes[K] | string`, the error doesn't suggest a type
- `{ [P in K]: double }[K]` still accepts a new value: ticket 121

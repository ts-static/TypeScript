# Generic keys that find a known key of another type

Status: needs-triage
Priority: high, before new features
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Types and values" and "Generic code", tickets 59, 70 and 76

## Problem

```ts
type One = { a: 1; [key: string]: double };
const get = <T, K extends keyof T>(values: T, key: K): T[K] => values[key];
const x: double | undefined = get<One, string>({ a: 1 }, "a");
console.log(x); // 1n

const read = <T extends One, K extends string>(values: T, key: K) => values[key];
const y: double | undefined = read<One, string>({ a: 1 }, "a");
console.log(y); // 1n
```

If the key is any string, it can find the known key `a`, whose value has to be converted to the type of the entries: `1` becomes `1.0`. `values[key]` does this for a key of type `string`, but not for a `K`, because the type argument decides whether the value is converted. With `K = "a"`, the result is a `1`. For `values: One` with a `K extends string`, the read is an error already (18196).

In a pattern, `const { [key]: x } = values` is an error (18274) if the constraint shows that there is such a known key, see `getComputedReader` in `checker/labelwalker.go`. The error suggests `values[key]`, which has this bug. For a `T` without a constraint, as in `get`, the pattern is an error anyway (18246).

Found with ticket 76 on 2026-12-25 at a801d95cf3, and already there before it.

## Open question

Nothing here is decided. The options:

- The function gets a version for each `K` where it matters, as other conversions do that depend on a type parameter (`convertActual` in `checker/versionplans.go`)
- The call is an error if `K` is not a single key and the dictionary has a known key whose value would be converted

## Done when

- [ ] Neither program gives a false type
- [ ] `K = "a"`, `K = string` and a union of keys are covered, also for records in the entries that would lose properties, and for functions that need labels
- [ ] The same in patterns, or the error 18274 doesn't suggest `[]` for them

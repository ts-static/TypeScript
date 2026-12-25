# Generic keys that find a known key of another type

Status: ready-for-agent
Priority: high, before new features
Milestone: 1b
Blocked by: 78, which changes the same code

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

## Decided

By the user on 2026-12-25:

- A generic read gives the same value as the same read written for the actual types. The function gets a version for each `K` where it matters, as other conversions do that depend on a type parameter (`convertActual` in `checker/versionplans.go`).
- The literal keeps its type and value while its type is known, so `K = "a"` gives a `1`. It widens only when the read forgets it: `K = string` gives a `1.0`. Nothing becomes a `bigint` that wasn't one.
- The same applies to known keys whose value would lose properties or needs a label
- Patterns with a generic key that may find such a known key stay an error (18274) for now. The error may suggest `values[key]` once that works.
- Rejected: an error at the call. It rejects sensible programs, and inside another generic function it would have to appear at a call further out.

## Done when

- [ ] Neither program gives a false type
- [ ] `K = "a"`, `K = string` and a union of keys are covered, also for records in the entries that would lose properties, and for functions that need labels
- [ ] The error 18274 for patterns suggests `values[key]` only where it works

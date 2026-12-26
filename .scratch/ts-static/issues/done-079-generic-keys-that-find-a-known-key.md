# Generic keys that find a known key of another type

Status: done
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

- [x] Neither program gives a false type
- [x] `K = "a"`, `K = string` and a union of keys are covered, also for records in the entries that would lose properties, and for functions that need labels
- [x] The error 18274 for patterns suggests `values[key]` only where it works

## Result

- `visitGenericRead` in `checker/staticgenericreads.go` converts the value before anything else uses it, so it has exactly the type `T[K]`. The tests are `staticGenericKnownKeys` and `staticGenericKnownKeysErrors`.
- `values[key]` with `K extends string` for a `values: Prices`, or for a property of a `T`, was an error (18196) and works now. So does a read of functions that need labels, which was an error (18199 or 18241) or gave the wrong label. The latter also happened for a record, as with `{ a: () => bigint; b: () => string }` and `K = "a" | "b"`.
- **Stored functions:** a function with such a read can't be stored or passed any more while it is generic (18241), as in `{ get: <T, K extends keyof T>(values: T, key: K) => values[key] }`, because it needs versions (ADR 0006). It still can if the constraints rule out every conversion: keys with known names for values that are primitive, entries that all have the same type, and mapped types such as `{ [P in keyof T]: bigint }`.
- **Patterns:** `const { [key]: x } = values` is now an error (18274) for every `T` that can have such a known key. With `T extends { a: 1 }` and `K extends keyof T`, it compiled and gave a false type. The error suggests `values[key]`, which works in all of these places.
- Fixed on the way, with the same cause: `v[k]` returned `1n` as a `double` for `v: { a: 1 } & { [key: string]: double }`, also without generic code
- 2,700 random reads through four kinds of generic functions gave the same values as the reads written for the actual types. Before, about 5 % differed.
- Other ways to forget a key were checked, and were right: `T[K]` to `T[keyof T]` or `T[L]`, also inside of a record or array, and `T` to `{ [P in K]: T[P] }`

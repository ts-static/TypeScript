# Patterns with a computed key that may find a known key

Status: done
Priority: low
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Types and values", ticket 70

## Problem

```ts
const f = (v: { a: 1; [key: string]: double }, k: string): double | undefined => {
    const { [k]: x } = v; // error 18199, "not supported yet"
    return x;
};
const g = (v: { a: 1; [key: string]: double }, k: string): double | undefined => v[k]; // works
```

If `k` is `"a"`, the pattern finds the known key, whose value has to be converted to the type of the entries: `1` becomes `1.0`. `v[k]` does this, but patterns don't. Without the error, `x` would be `1n` with the type `double`, which it was before ticket 70. A known key whose value needs no conversion works.

See `checkComputedPattern` in `checker/conversionwalker.go`.

## Result

- `getComputedReader` in `checker/labelwalker.go` converts the known keys in the copy of the value that a pattern reads from. The test is `staticComputedPatterns`.
- The general cause: an element with a computed key ignored the type that its variable has. Two more bugs had it, and are fixed:
  - Functions in the entries got no label, so `match` could choose the wrong handler. This was the case if another property tells the members of a union apart, as in `{ t: "a"; [key: string]: "a" | (() => bigint) } | { t: "b"; [key: string]: "b" | (() => string) }`. A known key with a function was always an error, and works now.
  - In generic code, `v[k]` and the pattern gave `1n` as a `double` for `v: T` with `T extends { a: 1; [key: string]: double }`. Reads are fixed in `getIndexedType` in `checker/conversionwalker.go`.
- Still an error (18274, "not supported yet"), because the pattern would need the value both converted and as it is: `const { a, [k]: x } = v`, and an inner pattern that needs another copy, as for a missing property called `constructor`. `v[k]` works there.
- A generic key can also find a known key, see ticket 79

## Done when

- [x] `f` returns `1.0` for `"a"`, also with a default value and in nested patterns
- [x] The error in `staticDictionariesErrors` is gone, and the program is in `staticDictionaries`

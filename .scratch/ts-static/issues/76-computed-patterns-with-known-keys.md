# Patterns with a computed key that may find a known key

Status: ready-for-agent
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

## Done when

- [ ] `f` returns `1.0` for `"a"`, also with a default value and in nested patterns
- [ ] The error in `staticDictionariesErrors` is gone, and the program is in `staticDictionaries`

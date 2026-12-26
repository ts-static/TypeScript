# A call is an error if a test leaves no value for its type argument

Status: needs-triage
Kind: false-error
Part of: 206, "`match` and tests misjudge which values a `T` can have"
Effect: a right program is an error
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Generic code"

## Problem

**Since ticket 152** (2026-12-26): still there. `orText` returns a `Json | "null"`, so the error names that type.

```ts
type F = (o: { x: 1 }) => string;
type G = (s: string) => string;
const show = (v: F | G): string => match(v, (h: F) => h({ x: 1 }), (h: G) => h(""));
const byTest = <T extends F | G | undefined>(v: T): string => v !== undefined ? show(v) : "none";
const byMatch = <T extends F | G | undefined>(v: T): string => match(v, (u: undefined) => "none", rest => show(rest));
byTest<undefined>(undefined); // error 18199, "Converting type 'undefined' to type 'F | G' is not supported yet"
byMatch<undefined>(undefined); // fine

const orText = <T extends Json>(v: T): Json => v !== null ? v : "null";
orText(null); // error 18199 as well
```

For `T = undefined`, the test leaves no value, so `show(v)` is never called. The version for `T` needs no conversion there.

`actualTypeFinder.getType` in `checker/versionplans.go` finds the type of `v` with the type arguments filled in, and removes the members that the test rules out. If none is left, it returns the type without the test. That fallback is also there for reads whose type isn't found exactly, so removing it needs a check of those.

Found with ticket 109 on 2026-12-26, and already there before it.

## Done when

- [ ] Both calls compile, also with `null`, `??` and a property that is tested
- [ ] A type that wasn't found exactly is still an error

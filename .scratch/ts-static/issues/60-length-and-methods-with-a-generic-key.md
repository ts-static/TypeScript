# `length` and methods that are read with a generic key

Status: done
Priority: high, before new features
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: ADR 0006, spec "Numbers", tickets 05 and 26

## Problem

```ts
const get = <T, K extends keyof T>(t: T, k: K): T[K] => t[k];
const n: bigint = get("abc", "length");
console.log(n, n === 3); // 3 false, not 3n true

class C {
    constructor(private a: string) {}
    m(): string { return this.a; }
}
const m = get(new C("x"), "m");
console.log(m()); // TypeError: Cannot read properties of undefined
```

JavaScript stores `length` as a plain number and methods without their value. Reads by name convert the first and bind the second, but `t[k]` with a type parameter does neither. This isn't a rule of TypeScript, but was found with ticket 59.

Found by the review of TypeScript's rules (ticket 53) on 2026-12-25 at 45269b19cb. See also `docs/ts-static/unsound-rules.md`.

## Decided

With the user on 2026-12-25: `keyof T` is `never` if `T` isn't a record or a dictionary, see ticket 59. So both programs are errors at the call. A key with a literal constraint, as in `<K extends "length">(s: string, k: K) => s[k]`, already works.

- Rejected: versions of the function for a string, an array and a class (ADR 0006), which is more work for a rare use

## Result

- Done with ticket 59, in `staticgenerickeys.go`. The tests are `staticGenericKeys` and `staticGenericKeysErrors`.
- A property that is named by a literal is still read as before, also where `keyof` is `never`: `T["length"]`, `C["v"]` and `"abc"[k]` with `K extends "length"`
- `const { [k]: x } = t` stays error 18246 for a generic `t`, because the pattern can't tell a missing key from an inherited property

## Done when

- [x] The programs work or are errors, also for an array and with `toUpperCase`
- [x] Patterns with a generic computed key, `const { [k]: x } = t`, are covered

# `length` and methods that are read with a generic key

Status: needs-triage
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

## Proposed

Nothing here is decided.

- `t[k]` is an error unless the constraint of `T` proves that it is a record
- Alternative: the function gets versions (ADR 0006) for a string, an array and a class. No program is rejected, but it is more work for a rare use.

## Done when

- [ ] The programs work or are errors, also for an array and with `toUpperCase`
- [ ] Patterns with a generic computed key, `const { [k]: x } = t`, are covered

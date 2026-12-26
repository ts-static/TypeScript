# A whole number stays a `bigint` where `Sizes[K]` is a `double`

Status: resolved
Priority: high
Blocked by: 96, which makes most of these programs errors

Spec: `.scratch/ts-static/spec.md`
Read: spec "Numbers", ticket 48

## Problem

```ts
type Sizes = { small: double; large: double };
const zero = <K extends keyof Sizes>(key: K): Sizes[K] => 0;
const size: double = zero("small");
console.log(size + 0.5); // TypeError: Cannot mix BigInt and other types
```

The literal `0` is accepted, because it converts to `double`. But the conversion isn't emitted, so the value is `0n`. The same happens for `{ value: 0 }` with the type `{ value: Sizes[K] }`, for `[0]`, for `Sizes[K] | string`, and for a parameter `n: 5`. As an argument, `f(0)` for an `f: (v: Sizes[K]) => string` is converted.

The cause is probably `getConvertedNumber` in `checker/staticnumbers.go`, which looks only at members of the target that are numbers themselves. If the properties need different values, as `{ a: double; b: decimal }[K]` does, there has to be an error, as today.

Found with ticket 48 on 2026-12-25, and already there at ccd2e10012.

## Done when

- [x] The program is an error since ticket 96. With `{ [P in K]: double }[K]` as the type, which still accepts new values, it prints 0.5.
- [x] The other places above are covered, also `decimal`
- [x] If ticket 96 makes all of these programs errors, tests show that, and nothing else is left to do

## Comments

Done on 2026-12-26. Ticket 96 makes all programs above errors, which `staticNeverKeysErrors` shows. The same bug was left for mapped types, such as `{ [P in K]: double }[K]`. `getConvertedNumber` in `checker/staticnumbers.go` now looks at what such a type stands for, see `staticMappedKeyNumbers`. It also makes `decimal` work there, which was error 18196.

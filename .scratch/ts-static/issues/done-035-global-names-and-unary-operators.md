# Names of JavaScript globals, `+s`, and bitwise operators

Status: resolved
Priority: high, before new features
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: spec "Numbers"

Both were found during ticket 06 and are still there at a758eeb084.

## Decided

By the user on 2026-12-25:

- `+` and `-` before a value accept only numbers. `+` on a `bigint`, and both on a `decimal` or on a value that can be `undefined`, stay errors.
- A program may use names such as `BigInt` for its own variables, and the emitted code avoids the clash. Rejected: reserving the names.
- All bitwise operators, `~`, `&`, `|`, `^`, `<<`, `>>` and `>>>`, accept only `bigint`. On a `double`, JavaScript drops the fraction, wraps to 32 bits and turns `NaN` into 0: `~5000000000.0` is `-705032705.0`. `>>>` is always an error, because JavaScript doesn't have it for `bigint`. Rejected: leaving them as in JavaScript. This gives up `x | 0`, which `floor` and `round` of ticket 24 replace.
- Until `parseDouble` of ticket 24, a program reads a number with ``match(text, ([n]: `${double}`) => n, _ => undefined)``

## Shadowed globals

```ts
const BigInt = 1;
const s = "abc";
console.log(s.length); // TypeError: BigInt is not a function
```

Emitted code uses the globals `BigInt`, `Number` and `Object`. A declaration of the program with one of these names hides them, at the top level of the file or in any scope around the emitted code.

- Such a program works, because the names aren't reserved in TypeScript
- Check the emitted code and the transform for every other global that they use

## Unary operators on strings

`+s`, `-s` and `~s` compile for an `s: string`, and return a `double` that is `NaN` for most strings.

Booleans and records compile too: `+true` is `1.0`, and `+{ a: 1 }` is `NaN`. All of these become errors.

## Done when

- [x] A test with printed output declares each of these names, at the top level and in a function, and converts values there
- [x] `+`, `-` and `~` have an error case for a string, a boolean and `undefined`
- [x] Every bitwise operator has an error case for a `double`, a `double | bigint` and a `T extends double`, and a test with printed output for `bigint`
- [x] The spec has the three rules under "Numbers"

## Comments

- The bitwise operators were built together with ticket 63, because both change the same operators
- Emitted code needs `Array` too. `GlobalNames` in `transformers/globalnames.go` finds the names that a file declares in any scope. If it declares `BigInt`, the file uses `globalThis.BigInt`, and if it also declares `globalThis`, `(0n).constructor`. Without such a declaration, the emitted code is the same as before.
- With `useDefineForClassFields` and a target before ES2022, classes need `Object.defineProperty`, which uses the same names. The runtime isn't affected, because it has its own file, and its names are imported under names that the program doesn't use.
- `-v` for a `string | bigint` had type `bigint`, although it gives `NaN` for a string. So this was a false type, not only an unexpected result.
- `-u` for a `u: undefined` was already an error, with another message (18048)

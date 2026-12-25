# Names of JavaScript globals, and `+s`

Status: needs-triage
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: spec "Numbers"

Both were found during ticket 06 and are still there at a758eeb084. The user hasn't confirmed the rules below.

## Shadowed globals

```ts
const BigInt = 1;
const s = "abc";
console.log(s.length); // TypeError: BigInt is not a function
```

Emitted code uses the globals `BigInt`, `Number` and `Object`. A declaration of the program with one of these names hides them, at the top level of the file or in any scope around the emitted code.

- Such a program works, or the declaration is an error. Working is better, because the names aren't reserved in TypeScript.
- Check the emitted code and the transform for every other global that they use

## Unary operators on strings

`+s`, `-s` and `~s` compile for an `s: string`, and return a `double` that is `NaN` for most strings.

- `+`, `-` and `~` accept only the numeric types that they are defined for. Everything else is an error.

## Done when

- [ ] A test with printed output declares each of these names, at the top level and in a function, and converts values there
- [ ] `+`, `-` and `~` have an error case for a string, a boolean and `undefined`

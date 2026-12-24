# Typed `console.log`

Status: resolved
Milestone: 1b
Blocked by: 02

Spec: `.scratch/ts-static/spec.md`

## Problem

`console.log` accepted `unknown`, the only place where the type remained. And JavaScript takes the first text as a format, even if it is data: `console.log(user, 5)` with the `user` `"100%d"` printed `1005`.

## What to build

Decided by the user on 2026-12-25:

```ts
type Printable = null | undefined | boolean | bigint | double | decimal | string | Error | Printable[] | { [key: string]: Printable };

log(...values: readonly Printable[]): void;
```

- Functions can't be printed, and neither can records and arrays that contain one, results of type `void`, or a value of a type parameter without `T extends Printable`
- `%` has no special meaning in a text

The earlier idea was that the types of the parameters follow from the first string, as in `console.log("%s is %d", name, age)`. Template literal types can express that, but `` `${name} is ${age}` `` already does the same, and only accepts values with a meaningful text since ticket 43. A placeholder for records would need `Printable` anyway.

## Done when

- [x] A function, also inside a record or array, is an error
- [x] A `%` in any text is printed, also if `console` or `log` is used as a value
- [x] The library no longer mentions `unknown`

## Answer

- `Printable` is a type of the library that programs can use too
- As an expected type, `Printable` has no influence on what an argument is, as before with `unknown`: `console.log([1.5, 2])` prints what a variable with this value holds, and `console.log(add(1.5, 2))` infers the same `T` as without `console.log`
- The runtime has a `console` whose `log` puts `"%s"` in front of a text. The emitted code uses it only if there are several values and the first one can be a text with a `%`, or if `console` is used as a value. All other calls stay as they are.
- In the library, iterators now receive `undefined` instead of `unknown`

`staticConsole` and `staticConsoleErrors` are the tests. Other tests printed functions or `void`, and now call the function or use `match`.

Not covered: classes of the program. A class never converts to a record, so `Printable` needs a rule for them, see ticket 27.

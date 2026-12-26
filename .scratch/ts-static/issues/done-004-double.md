# Rename `number` to `double`

Status: resolved
Milestone: 1
Blocked by: 01

Spec: `.scratch/ts-static/spec.md`

## What to build

`double` is the 64-bit float type. `number` is an error that suggests it.

- Messages, hovers and quick info print `double`
- `typeof x === "double"` narrows and is emitted as `"number"`. `typeof` is allowed only in a comparison, so the string can always be rewritten.

## Done when

- [x] `number` reports an error suggesting `double`
- [x] The kind test works in `if` and conditional expressions, and in the printed output
- [x] No message in the suite prints `number` as a type

## Comments

- `double` is an alias in the library (`type double = number`), so it resolves like any other global type. Its name is reserved for types, also in imports, but a value can be called `double`. The checker's number type prints as `double` when `static` is on.
- `typeof` can only be compared with a string literal. `typeof a === typeof b` and a comparison with a constant are errors. The check (`checker/staticrules.go`) and the rewrite (`tstransforms/conversions.go`) use the same function, `ast.GetLiteralOfTypeofComparison`.
- Messages that contain `number` as fixed text, such as the one for `"a" * 2.0`, have their own versions for ts-static (18215 to 18218).
- The tests write `1.0` where a value must be a `double`, so that ticket 05 doesn't change what they test.
- For ticket 05: `length` and indexes are still `double` in the library. So are `{ length: double }` in `staticConversionUnsupported.ts`, the result of `values.length` in `staticConversionFunctions.ts`, and message 18218 about indexes.
- Not covered: editor completions still offer the keyword `number`.

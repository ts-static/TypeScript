# Names of types that only the compiler needs

Status: resolved
Priority: low
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: spec "Type system" and "Nominal types", tickets 67 and 72

## Problem

```ts
const pattern: RegExp = { a: 1 };
const empty: {} = pattern;
console.log(empty); // {}
const kind = match({ a: 1 }, (r: RegExp) => "regular expression");
console.log(kind); // regular expression
console.log(pattern); // error 2345, 'RegExp' is not assignable to 'Printable'
const flag: Boolean = true; // error 18196, 'true' cannot be converted to 'Boolean' because they are different kinds of values
```

The library declares `Object`, `IArguments`, `RegExp`, `Boolean`, `Number`, `BigInt` and `Symbol` as empty interfaces, because the compiler looks them up. A program can write these names, and each means `{}`, except that some conversions don't accept it, such as the one to `Printable`. No type is false, but the names promise something else. `Function` is an error already (18202), and so are `CallableFunction` and `NewableFunction`.

Found with ticket 67 on 2026-12-25 at 53cd84d0e7.

## Decided

By the user on 2026-12-25:

- `Object`, `String`, `Boolean`, `Number`, `BigInt`, `Symbol`, `RegExp` and `IArguments` are errors when a program uses them as a type, as `Function` already is (18202)
- The message suggests the right type where there is one: `{}` for `Object`, `string`, `boolean`, `double` or `bigint` for `Number`, `bigint` for `BigInt`
- A program can still declare a type with such a name, and use it. The library's own declarations and values with these names aren't affected.
- Rejected: to leave them as they are. `type User = { active: Boolean }` compiles today, and only the value `true` is an error, whose message doesn't point to the cause.

## Done when

- [x] Each name is an error with its suggestion, also inside other types, type arguments, constraints and `extends`
- [x] A type that the program declares with such a name works, in a module and in a script, with printed output
- [x] The spec and the playground describe the rule

## Result

Built on 2026-12-25: `checkLibraryName` in `checker/staticrules.go`, with error 18203, 18202 for the names without a suggestion, and 18292 for `Number`.

- `staticLibraryNamesErrors` has each name, also in other types, type arguments, constraints and `extends`, and as `globalThis.Boolean`. An alias such as `type Flag = Boolean` is an error only where it is declared.
- `staticLibraryNames` declares types with all names in a script, and some in a module, imported, in a function and as a type parameter, with printed output
- A use can have a second error, such as 18196 for a value that doesn't convert to `Boolean`, as with `Function`

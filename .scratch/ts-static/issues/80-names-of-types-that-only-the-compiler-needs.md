# Names of types that only the compiler needs

Status: needs-triage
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

## Open question

Nothing here is decided. The options:

- Each name is an error, which suggests the right type where there is one: `boolean` for `Boolean`, `{}` for `Object`. A program can still declare a type with this name.
- They stay as they are

`String` has the members of a string and isn't empty, but the same question applies to it.

## Done when

- [ ] Decided, and tested

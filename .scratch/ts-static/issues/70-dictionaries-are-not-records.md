# Dictionaries are their own kind of type

Status: ready-for-agent
Priority: high, before new features
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Types and values" and "Conversion", tickets 21, 49 and 64

## Problem

A dictionary, `{ [key: string]: V }`, counts as a record that declares every key as optional. Several false types come from mixing the two, see tickets 49, 57, 59 and 64.

## Decided

By the user on 2026-12-25:

- A type is either a record or a dictionary. This is a difference between types only. Values, JSON, `===` and `match` stay as they are, so `match` can still find a record type in a dictionary by its contents.
- A type with both named properties and an index signature is an error
- A record converts to a dictionary, if its properties do. A dictionary doesn't convert to a record, also not if all properties are optional.
- An object literal with a computed key, or with the spread of a dictionary, is a dictionary. Its entries have the types of all parts of the literal. A key whose type is a single literal is a known name, and doesn't count as computed.
- Rejected: the class `Map` for dictionaries. `match` couldn't decode `Json` with record types any more, JavaScript compares keys that are records by identity, and it needs new syntax and conversions.

```ts
type D = { [key: string]: string };
type Mixed = { a: bigint; [key: string]: bigint };   // error
const d: D = { a: "x" };                             // works
const f = (d: D) => ({ ...d, a: 1 });                // { [key: string]: string | bigint }
const g = (d: D): { a: bigint } => ({ a: 1, ...d }); // error
const h = (d: D): { a?: string } => d;               // error, `match` can do it
```

Also decided:

- A record doesn't satisfy a constraint that is a dictionary. In `f({ a: 1.0 })` with `T extends { [key: string]: double }`, `T` is the dictionary and the argument is converted, as for `f(3)` with `T extends double`.

## Meets

- Constraints, intersections such as `T & D`, mapped types and `Omit` over dictionaries
- Unions with a record and a dictionary, `T | D`, and their order (ticket 21). Reads from them are ticket 66.
- Literals whose expected type is a union with a dictionary, such as `Json`, and `{}`
- Optional properties and entries that are `undefined` (ticket 47)
- Recursive dictionaries such as `Json`, versions of generic functions, equality with an object literal

## Done when

- [ ] The programs above behave as described, with printed output, and so do those of tickets 49 and 64
- [ ] Each point of "Meets" has a test, or a sentence that says why it isn't affected
- [ ] The four tests with mixed types are changed: `staticConversionPlaces`, `staticSpreadGenericErrors`, `staticUncheckedParts`, `staticUnionOverlaps`
- [ ] Models 6, 7 and 13 generate no mixed types
- [ ] `GLOSSARY.md`, the type theory and the spec describe the difference

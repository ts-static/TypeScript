# Dictionaries are their own kind of type

Status: done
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
- **Known keys** (second decision of that day, replaces "a type with both named properties and an index signature is an error"): `{ a: string; [key: string]: string }` is a dictionary that certainly has the key `a`. Known keys are never optional, and their type converts to the type of the entries.
- A record converts to a dictionary, if its properties do. A dictionary converts to a record only if it certainly has every property that the record declares, also the optional ones. So `D` doesn't convert to `{ a?: string }`.
- An object literal with a computed key, or with the spread of a dictionary, is a dictionary. Its entries have the types of all parts of the literal, and it keeps the keys that it certainly has. A key whose type is a single literal is a known name, and doesn't count as computed.
- A record doesn't satisfy a constraint that is or contains a dictionary, such as `Json`, at any depth. An inferred `T` is then a dictionary with the keys of the argument as known keys, so nothing is forgotten.
- A check such as `d.a !== undefined` makes `a` a known key in the type of `d` itself
- Rejected: the class `Map` for dictionaries. `match` couldn't decode `Json` with record types any more, JavaScript compares keys that are records by identity, and it needs new syntax and conversions.

```ts
type D = { [key: string]: string };
type Known = { a: string; [key: string]: string };   // works
type Maybe = { a?: string; [key: string]: string };  // error, a known key is never optional
const d: D = { a: "x" };                             // works
const f = (d: D) => ({ ...d, a: 1 });                // { a: bigint; [key: string]: string | bigint }
const g = (d: D) => ({ a: 1, ...d });                // { a: string | bigint; [key: string]: string | bigint }
const g2 = (d: D): { a: bigint } => ({ a: 1, ...d }); // error
const h = (d: D): { a?: string } => d;               // error, `match` can do it
const i = (v: Known): { a: string } => v;            // works
const j = (v: Known): { a: string; b?: string } => v; // error, b isn't known
const same = <T extends Json>(v: T): T => v;
same({ a: "s" }).a;                                  // string
same<{ a: string }>({ a: "s" });                     // error, a record isn't a dictionary
const needs = (r: { a: string }): string => r.a;
const k = (d: D): string => d.a !== undefined ? needs(d) : "none"; // works
```

The user confirmed these details on the same day:

- `{}` takes every dictionary, also `D`, and drops its entries, because it declares nothing that could be missing
- `===` with `undefined`, in the other branch, `d["a"]`, `&&`, `||` and an early `return` work like `d.a !== undefined`. `d[k]` with a `k` that isn't a literal keeps narrowing only `d[k]`, because the type has no name for the key.
- `const e = d` after the check keeps the known key. A check against a literal, `d.a === "x"`, makes `a` known with the type `"x"`.
- If the type of the entries mentions `undefined`, an entry can be present and `undefined`. The check removes `undefined` from the type of `a`, and a known key can have the type `undefined`.
- A check of a nested read, `v.d.a !== undefined`, narrows `v.d` and also every record around it, so `v` becomes `{ d: { a: string; [key: string]: string } }`. The value of a class can't take part, because its type is nominal.
- An intersection of a record and a dictionary, also after `T` is filled in, is a dictionary with known keys if no property is optional, and an error otherwise

Rejected: narrowing only `v.d`, as TypeScript does for other nested checks. `needsV(v)` would be an error, and need `{ ...v, d: v.d }`.

## Meets

- Constraints, intersections such as `T & D`, mapped types and `Omit` over dictionaries
- Unions with a record and a dictionary, `T | D`, and their order (ticket 21). Reads from them are ticket 66.
- Literals whose expected type is a union with a dictionary, such as `Json`, and `{}`
- Optional properties and entries that are `undefined` (ticket 47)
- Recursive dictionaries such as `Json`, versions of generic functions, equality with an object literal

## Result

- `staticdictionaries.go` has the types of literals, of inferred type arguments and the errors, `staticknownkeys.go` the comparisons. The tests are `staticDictionaries`, `staticKnownKeys` and `staticDictionaryLabels`, and two of them with `Errors`.
- A comparison doesn't change the type of an array, tuple or class around the dictionary, nor a type parameter. For `d: T` with `T extends D`, it narrows only `d.a`.
- Fixed on the way: `v[k]` returned `1n` for a `{ a: 1; [key: string]: double }`, although its type was `double`, and so did the operands of `===` and `??`
- In a pattern, `const { [k]: x } = v` is an error for such a type, see ticket 76
- `staticSpreadGenericErrors` and `staticUnionOverlaps` have no optional known key, so they didn't change

## Done when

- [x] The programs above behave as described, with printed output, and so do those of tickets 49 and 64
- [x] Checks make a key known, with tests for both branches, closures, spreads, constraints and conversions afterwards
- [x] Each point of "Meets" has a test, or a sentence that says why it isn't affected
- [x] The four tests with mixed types are checked, and changed where a known key is optional: `staticConversionPlaces`, `staticSpreadGenericErrors`, `staticUncheckedParts`, `staticUnionOverlaps`
- [x] Models 6, 7 and 13 generate known keys that are never optional, and model 14 uses the rule for constraints
- [x] `GLOSSARY.md`, the type theory and the spec describe the difference

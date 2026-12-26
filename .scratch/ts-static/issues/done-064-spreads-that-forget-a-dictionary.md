# Entries of a dictionary that a later part of an object literal hides

Status: done
Priority: high, before new features
Milestone: 1b
Blocked by: 70

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Types and values", tickets 33 and 49

## Problem

```ts
const f = (d: { [key: string]: string }) => ({ ...d, a: 1 });
const r: { a: bigint } = f({ b: "x" });
console.log(r, r === { a: 1 }); // { b: 'x', a: 1n } false
const s: { a: bigint; b?: bigint } = r;
console.log(s.b); // x

const g = (d: { [key: string]: string }, o: { a?: bigint }): bigint | undefined => ({ ...d, ...o }).a;
console.log(g({ a: "x" }, {})); // x

const h = (k: string) => ({ [k]: "x", ...{ b: 1 } });
const t: { b: bigint } = h("a");
console.log(t); // { a: 'x', b: 1n }
```

A spread keeps the index signature of a dictionary only if both sides have one. So the entries are still in the value, but the type doesn't declare them, and they come back with another type. In `g`, an entry shows through an optional property that is missing. Ticket 49 is the opposite order, in which the dictionary comes last.

Found by the review of TypeScript's rules (ticket 53) on 2026-12-25 at 45269b19cb. See also `docs/ts-static/unsound-rules.md`.

## Decided

By the user on 2026-12-25: a literal with a computed key or the spread of a dictionary is a dictionary that keeps the keys it certainly has, see "Known keys" in ticket 70. In `f` and `h`, the last part is certain, so `r` is `{ a: 1 }` and `t` is `{ b: 1 }`: the conversion to a record drops the other entries, and `s.b` is `undefined`. In `g`, `a` isn't certain, so it returns `bigint | string | undefined`, which is an error.

## Rejected

- The type of the literal keeps the index signature, with the types of all properties: `{ [key: string]: string | bigint; a: bigint }` for `f`. `{ [k]: "x", a: 1 }` already works like this. An optional property that follows gets the types of the entries, so `g` is an error.
- Alternative: an error if a dictionary or a computed key is followed by something other than a dictionary. It gives up `{ ...d, a: 1 }`, which is useful.
- See `getSpreadType` in `checker/checker.go`
- Decide it together with ticket 49, because both are about the type of the same literals

## Done when

- [x] None of the programs gives a false type or leaves an undeclared property in the value
- [x] Tests cover dictionaries and computed keys, before and after records with required and optional properties, and in unions

# `===` with a missing property next to a literal that widens

Status: needs-triage
Priority: low, the wrong results are fixed
Milestone: 1b
Blocked by: 47

Spec: `.scratch/ts-static/spec.md`
Read: ticket 08, type theory "Equality"

## Problem

```ts
const f = (a: string | [{ k: undefined }, 2], b: string | [{}, 2.0]): boolean => a === b;
f([{ k: undefined }, 2], [{}, 2.0]); // false, should be true

const g = (a: [{ k: undefined }, 2], b: [{}, 2.0]): boolean => a === b; // error 2367, "no overlap"
```

A missing property equals `undefined`, and `2` widens to `2.0`. Each of the two alone gives `true`. In a union with another member there is no error, and the result is wrong.

Found by model 13 on 2026-12-25, seed 641830, and still there at 15673808b3. Since ticket 70, model 13 generates other types, so this seed no longer gives the program.

## Where to look

The cause isn't known. Error 2367 also appears for `{ x: { k: 2.0; x: undefined | boolean } }` compared with `{ x: { k: 2.0 } }`, without a literal that widens. So the search for members with common values may take `{ k: undefined }` and `{}` for types without a common value, and leave out the comparison for that member. Start with `getComparison` and `checkStaticEquality` in `checker/equality.go`.

## Cause

Whether a comparison is an error was mixed up with whether two values can be equal. `{ k: undefined }` and `{}` don't declare the same properties, so comparing them is an error. Next to another member of a union it isn't, and the values can be equal. But `getComparison` marked the pair as never equal, so `planComparison` left out all other parts of it, such as the `2` that widens.

A comparison now also remembers whether values can be equal although it is a mistake (`mistaken` in `checker/equality.go`). The same cause gave wrong results in these places, always next to a literal that widens:

- Lists and dictionaries whose elements are never equal, because both can be empty: `[string[], 2]` with `[boolean[], 2.0]`
- A record with a dictionary: `{ p: { x: double }; n: 2 }` with `{ p: { [key: string]: double }; n: 2.0 }`
- A type parameter with a type that it can stand for: `[T, 2]` with `[{ x: double }, 2.0]`

The compiler also overlooked functions next to such parts, so `===` showed whether two of them were the same function. `string | [{ k?: double; run: () => double }]` with `string | [{ run: () => double }]` is now error 18224.

## Open question

The second program is still an error, because the spec says that both sides must declare the same properties. The first version of this ticket wanted it to compile, but no decision says so, and the error doesn't depend on the literal: `{ k: undefined } === {}` is one too. A program that meets this:

```ts
type Draft = { text: string; note?: string };
type Sent = { text: string };
const isUnchanged = (draft: Draft, sent: Sent): boolean => draft === sent; // error 18262
```

| | `{ k: undefined }` with `{}` | `Draft` with `Sent` |
| --- | --- | --- |
| Keep the rule (**proposed**) | error | error |
| A property that is always `undefined` can be left out | allowed | error |
| Every property that can be missing can be left out | allowed | allowed |

If the rule stays, the message should change: 18262 says that the values "are never equal", which is false for these types.

## Done when

- [x] The first program gives `true`
- [x] A test covers records, tuples, arrays and dictionaries: `staticEqualityMissing`, and `staticEqualityMissingErrors` for functions
- [ ] The question above is decided, and the second program follows the decision

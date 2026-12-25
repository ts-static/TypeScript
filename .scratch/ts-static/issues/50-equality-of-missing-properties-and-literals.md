# `===` with a missing property next to a literal that widens

Status: resolved
Priority: medium, the wrong results are fixed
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

## Decided

By the user on 2026-12-25. It replaces the rule "Both sides must declare the same properties" in the spec:

- A property that one side doesn't declare counts as missing there, and a missing property equals `undefined`. The comparison is an error only if the other side always has a value for it, because then the two are never equal.

```ts
type Draft = { text: string; note?: string };
type Sent = { text: string };
const isUnchanged = (draft: Draft, sent: Sent): boolean => draft === sent; // true without a note, false with one
```

- The same holds inside lists, tuples, dictionaries and other records, and so does the second program above
- A required property that can be `undefined` works the same way: `{ text: string; note: string | undefined }` can be compared with `Sent`
- Two different optional properties, `{ text; note? }` and `{ text; remark? }`, can be compared. They are equal if both are missing.
- A dictionary and a record can be compared, also if the record isn't a literal: `{ [key: string]: string }` with `Sent`. They are equal if the dictionary has exactly the entries of the record.
- A required property such as `price: double` that the other side lacks stays error 18262, whose text "never equal" is then right
- Known disadvantage: a misspelled optional property in one of the two types isn't reported by the comparison
- Rejected: to keep the error and only correct its message

## Done when

- [x] The first program gives `true`
- [x] A test covers records, tuples, arrays and dictionaries: `staticEqualityMissing`, and `staticEqualityMissingErrors` for functions
- [x] The programs under "Decided" compile, with printed output for equal and different values, also in generic code
- [x] A function that only one side can have is no error, because it is compared with a missing property. If both sides can have one at the same place, it stays error 18224.
- [x] Model 13 follows the new rule
- [x] The spec, the type theory and the playground describe the new rule

## Result

Built on 2026-12-25 in `compareRecords` of `checker/equality.go`.

- `staticEqualityUndeclared` has the programs under "Decided" and their combinations with lists, tuples, dictionaries, unions, recursive types, classes, generic code, versions and functions, with printed output. `staticEqualityMissingErrors` and `staticEqualityErrors` have the errors.
- A property whose type is a `T` counts as one that can be missing, unless the constraint rules out `undefined`
- Model 13 also checks which pairs of types are an error. It found that a primitive could be compared with a record that has no required property, as in `(p: {}, q: string) => p === q`, although the two are never equal. The cause was TypeScript's rule for comparable types. This is now error 2367.
- As before, any type can be compared with `null` and `undefined`, also in a part, so `{ note?: string }` with `{ note: double }` is no error
- As before, a `T` can't be compared with a record type, also if its constraint declares the same properties: `<T extends Data & Point>(p: T, q: Point) => p === q` is error 2367

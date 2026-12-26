# Overlapping tuples and dictionaries

Status: resolved
Milestone: 1
Blocked by: 19
Parent: 13

Spec: `.scratch/ts-static/spec.md`

## What to build

- Tell members of the source apart that overlap and are tuples or dictionaries, which was error 18199 since ticket 19
- Split a tuple with a union of literals, like a record: `["a" | "b", X]` to `["a", X] | ["b", X]`
- Check that programs whose unions are all exclusive emit no additional code (ticket 13)

## Done when

- [x] Tuples of different lengths, tuples and arrays, dictionaries, and dictionaries and records are told apart
- [x] The model of the emitted conversions covers tuples and dictionaries, and finds no difference except the ones listed below
- [x] No code is emitted for a conversion in which no value can lose a property

## Comments

- The random generator of all models lost precision and repeated itself after 10,466 numbers. Most of the 22,500 conversions checked in ticket 19 were therefore the same ones. It is fixed, and everything found with it is fixed or listed here.
- TypeScript allows two conversions that gave false types, also through a constraint: a dictionary to a record with an optional property of another type (`{ [key: string]: string }` to `{ x?: double }`), and an array to a tuple whose rest element has another type (`double[]` to `[double?, ...string[]]`). With `static`, both are errors now (`propertiesRelatedTo` in `checker/relater.go`).
- Model 6 also checks that nothing is emitted where no value can lose a property.

Not fixed, and not specific to tuples or dictionaries:

- `{ p?: double; q?: undefined }` converts to the union `{ p: double | undefined; r?: "a" } | { p?: "c"; q: double }`, although it doesn't convert to the first member alone. The result can lack the required `p`. Reading it gives `undefined`, which its type allows.
- "If no member takes it whole" isn't checked inside a record: `{ p?: string; r: [] | { r: string | undefined } }` converts to `{ r: [] | { r?: undefined } | { r: string } }` before a later `{ p?: string }`, although only the latter takes it without splitting the inner record. The result has the right type.
- Arrays, strings and functions don't convert to `{}`, but the choice of a member doesn't know that. If `{}` or a record with only optional properties comes first, the conversion is error 18196 or 18199, although a later member would fit.

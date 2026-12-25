# Optional properties accept `undefined` and leave it out

Status: resolved
Milestone: 1
Blocked by: 31

Spec: `.scratch/ts-static/spec.md`
Read: "Fit", "Conversion" and "Equality" in `docs/ts-static/type-theory.md`

## What to build

A missing property and one that is `undefined` were the same to `match`, but not to a conversion. So `{ x: 2.0 }` fitted `{ y: undefined }`, although it doesn't convert to it.

| Property type | `y` is missing | `y` is `undefined` |
| --- | --- | --- |
| `y?: double` | accepted | accepted, and `y` is left out |
| `y: double \| undefined` | not accepted | accepted, and kept |
| `y: undefined` | not accepted | accepted, and kept |

```ts
const f = (s: string, cond: boolean): { note?: string } => ({ note: cond ? s : undefined });
f("s", false);                              // {}

const a = <T>(v: T) => match(v, (q: { y: undefined }) => "undefined", rest => "rest");
a({ x: 2.0 });                              // "rest"

const b: { note: string | undefined } = {}; // error, note is missing

const c = (o: { y?: double }): { y: double } => ({ y: 1.5, ...o });
c({ y: undefined });                        // { y: 1.5 }
```

## Decided on 2026-12-25

1. A missing property doesn't fit `y: undefined`. Every record without `y` fits `y?: T`, for every `T`. `undefined` is accepted for an optional property.
2. This holds for conversions as well as for `match`. The result doesn't have the property.
3. `y?: double | undefined` means the same as `y?: double`. An optional property never contains `undefined`.
4. Dictionaries work the same way: an `undefined` entry is left out.
   Added while building: if the type of the entries mentions `undefined`, they are kept, so `console.log({ y: undefined })` still prints it. If some of the kept and some of the dropped entries would come together in one dictionary, the conversion isn't supported yet.
5. `===` stays as it is. A missing property equals `undefined`.

Simpler alternatives that were rejected:

- `y?: T` is the same as `y: T | undefined`. Then `{ x: double }` fits `{ y: undefined }`, forgotten properties aren't reported, and spreads have to skip `undefined`.
- `undefined` isn't accepted for an optional property. Then `{ note: cond ? s : undefined }` doesn't convert to `{ note?: string }`.

## Done when

- [x] The examples above give these results, also in generic functions, unions, nested records and dictionaries
- [x] No optional property contains `undefined` at runtime, also for `y?: T` with a `T` that includes `undefined`
- [x] A type argument whose property can be `undefined` doesn't satisfy a constraint in which it is optional, because the value isn't converted
- [x] Models 6 and 7 cover the rules
- [x] `spec.md`, `type-theory.md` and the playground are up to date

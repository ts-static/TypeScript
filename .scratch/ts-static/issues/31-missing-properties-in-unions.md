# A missing property chooses no member of a union

Status: resolved
Milestone: 1
Blocked by: 29

Spec: `.scratch/ts-static/spec.md`

## What to build

An ordinary conversion can give a value a wrong type without an error:

```ts
const a = (v: { y?: true }): { y: true } | { x: null; y?: string } => v;
console.log(a({})); // {}, which belongs to neither member
```

By "Conversion" in `docs/ts-static/type-theory.md` this is an error: `{ y?: true }` converts to neither member, and split by `y`, the part without `y` converts to neither.

The cause is `typeRelatedToDiscriminatedType` in `checker/relater.go`, which splits the source by its discriminant properties. With `exactOptionalPropertyTypes`, which `static` implies, the types of an optional property don't include that it is missing, so no member is searched for the part without it. That a member requires a property that is optional in the source isn't noticed either, because the comparison skips this check (`skipOptional`) in the belief that `undefined` is one of the types.

Fix it for `static` only. `match` has its own rules (`fitsByProperty` in `checker/fits.go`, ticket 29).

## Done when

- [x] The example is an error, also inside records and arrays, and next to another discriminant
- [x] Conversions in which some member takes the part without the property are still allowed
- [x] The conversions that are allowed choose the first member that takes the value, also if the property is missing or `undefined`
- [x] No other baseline of `static` gets worse
- [x] `npx hereby test`, `lint` and `check:format` pass

## Comments

- Fixed in `missingDiscriminantsRelatedTo` in `checker/relater.go`. After TypeScript's own comparison, it checks every combination in which an optional discriminant is missing: some member has to accept it, and only this one has to accept the other properties. It applies to all relations except the comparable one. More than 1,000 combinations are an error.
- This also makes the first of the cases that ticket 21 lists as not fixed an error, `{ p?: double; q?: undefined }` to `{ p: double | undefined; r?: "a" } | { p?: "c"; q: double }`.
- Compared with the rule in `type-theory.md` on 24,000 random conversions of records to unions: before, about 170 of every 4,000 were accepted wrongly, now none. No conversion that the rule allows became an error.
- Conversions that are allowed could still give a wrong type, because `checker/conversions.go` chose the wrong member: `(v: { y?: true | "s"; z: string }): { y: true; z: string } | { y?: "s" } => v` converted `{ y: true, z: "z" }` to `{ y: true }`. Fixed here, too:
  - `selectPartTargets` ignored members that require a property that is optional in the source, also for the values that have it.
  - A missing property and `undefined` weren't told apart. `getPresenceTest` tests for the property where only one of them matches. A union that contains `undefined` doesn't mention the missing type, so `getPartTypes` goes by the property's optional flag.
- Compared with a model on 9 random samples of about 1,100 accepted conversions each, with 52,000 values: no wrong type, and always the first member, except where TypeScript rejects a target without a common property (see ticket 29). Model 6 reports the same errors as before.
- Still "not supported yet": a member that takes only some types of a property, and not all of them can be converted to it, such as `{ y?: true }` to `{ y: true } | { y?: string }`.

# `match` with labels and in generic code

Status: resolved
Milestone: 1
Blocked by: 29

Spec: `.scratch/ts-static/spec.md`

## What to build

- Functions fit by their current type, see ADRs 0005 and 0007. A test looks at the label where only the types of functions tell two members apart. Ticket 15 already does this where the existing tests of conversions are enough.
- Functions inside data, such as `{ x: 1; f: () => string } | { x: 1; f: () => double }`
- A function with a label that goes to a handler for the rest may need another index (ADR 0007)
- In generic code, a handler is unreachable only if it is for every `T`
- Tests on contents, such as `(s: string) => …` for a `v: T`, work here. Handlers whose answer depends on a type parameter need versions (ticket 14). Report them as not supported yet.
- Tests that ticket 28 couldn't rewrite, because they match on a type parameter:
  - in `staticBigint.ts`: `const isDouble = <T extends double | string>(v: T): boolean => match(v, (d: double) => true, rest => false)`, where `isDouble(3)` is `true`
  - in `staticDouble.ts`: the same with `T extends double | string | boolean | undefined` and the `match` in the default value of a parameter, `(v: T, result: boolean = match(v, …)): boolean => result`, for `1.5` and `"s"`

`.scratch/ts-static/models/4-match-functions.mjs` is a model of matching functions.

## Done when

- [x] `() => 1.0` stored as `() => double` doesn't match `() => 1.0`
- [x] For `(() => string) | ((name: string) => string)`, matching the second member first makes the other handler an error
- [x] A handler that depends on a type parameter is an error
- [x] `npx hereby test`, `lint` and `check:format` pass

## Comments

- Functions and labels already worked after tickets 15 and 29. Only tests were missing, now in `staticMatchLabels.ts`. The wrong order of `(() => string) | ((name: string) => string)` is in `staticMatchCoverage.ts`.
- Decided: later handlers receive `Unmatched<T, Q>`, a type in `lib.static.d.ts`, for every `Q` that contents can decide. See "Generic code" in `type-theory.md`.
- Decided: a `bigint` literal such as `3` never fits `double` in a `match`, also inside records and arrays. This changed `staticMatch.ts` (`toDouble`) and `staticMatchContents.ts` (`numbers`, `manyNumbers`).
- `checker/fits.go` starts from the constraint of `T`, or from `unknown`, and assumes that a value can have undeclared properties (`open`). If a value could belong to several members of the constraint, only its contents choose.
- When `T` is filled in, `Unmatched` keeps all members if removing one would change the label of a function. Otherwise, a `() => double` was read as a `() => boolean` (`callChanged` in `staticMatchGeneric.ts`).
- Compared with model 7: 2,786 generic programs with 111,000 values, no difference.
- Fixed later: TypeScript takes ten nested conditional types for endless recursion. From ten ruled out members on, `Unmatched` converted to every type, and from eleven on, later handlers were reported as never reached (18230). Model 7 found the second one. A chain now works up to 99 members in one `match`. From 100 on, TypeScript reports 2589, sometimes along with a wrong 18230.
- Still "not supported yet": handlers for functions, `T` itself or types that contain them (18233, ticket 14), and about 2 of 100 random generic programs, mostly with dictionaries (18198 and 18199).

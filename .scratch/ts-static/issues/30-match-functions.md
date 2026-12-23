# `match` with labels and in generic code

Status: ready-for-agent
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

- [ ] `() => 1.0` stored as `() => double` doesn't match `() => 1.0`
- [ ] For `(() => string) | ((name: string) => string)`, matching the second member first makes the other handler an error
- [ ] A handler that depends on a type parameter is an error

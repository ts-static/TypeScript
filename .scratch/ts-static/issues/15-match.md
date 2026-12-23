# `match`

Status: ready-for-agent
Milestone: 1
Blocked by: 09, 13, 14

Spec: `.scratch/ts-static/spec.md`

## What to build

`match(value, ...handlers)`, see ADR 0005 and "Matching" in `docs/ts-static/type-theory.md`.

- The first handler whose parameter type the value fits is called with the value converted to that type. `match` returns its result.
- Missing properties and properties set to `undefined` are the same to a match
- A value fits a nominal type, such as `Error`, when it is of that kind (ADR 0008). A pattern can read its public members, as in `({ message }: Error) => …`. An unannotated `({ message }) => …` also selects nominal types that have this member.
- A last handler with an unannotated plain name receives whatever is left. An unannotated `({ radius }) => …` selects the members that declare those properties.
- `[]` and `[T, ...T[]]` together cover `T[]`
- A `decimal` fits only `decimal`. So with `Json`, a handler for `{ port: bigint }` or `{ port: double }` can never be reached, which is an error. The program matches `{ port: decimal }` and converts `port` with a function.
- Errors: a member that no handler covers, naming it, and a handler that can never be reached. In generic code, a handler is unreachable only if it is for every `T`.
- Emit plain tests instead of calls where possible

## Done when

- [ ] Handlers can match data without a discriminant, functions, literals, arrays, `Json` against a record type, and `T`
- [ ] `{ x: 1, y: 2 }` doesn't match `{ x: 1; y?: string }`
- [ ] `() => 1.0` stored as `() => double` doesn't match `() => 1.0`
- [ ] For `(() => string) | ((name: string) => string)`, matching the second member first makes the other handler an error
- [ ] Both coverage errors have tests

# `Error`, `Json` and the remaining kind tests

Status: ready-for-agent
Milestone: 1
Blocked by: 02, 05, 08, 13

Spec: `.scratch/ts-static/spec.md`

## What to build

- `Error(message, { cause })` creates an immutable value with an optional typed `cause`, compared by contents
- `Error.isError` and `Array.isArray` narrow both branches. `Array.isArray` must also rule out immutable arrays.
- `JSON.parse` returns `Json | Error`, including for syntax errors and numbers too large for a `double`. All numbers in `Json` are `double`.

## Done when

- [ ] The text `{"kind":"error"}` parses to `Json`, not an error
- [ ] Every member of `Json` can be reached with kind tests alone
- [ ] `JSON.parse("1e999")` returns an `Error`

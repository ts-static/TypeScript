# `Error`, `Json` and the remaining kind tests

Status: ready-for-agent
Milestone: 1
Blocked by: 02, 05, 13

Spec: `.scratch/ts-static/spec.md`

## What to build

- `Error(message)` creates an immutable value. The optional typed `cause` is in ticket 24, and comparing errors in ticket 08.
- `Error.isError` and `Array.isArray` narrow both branches. `Array.isArray` must also rule out immutable arrays.
- `JSON.parse` returns `Json | Error`, including for syntax errors and numbers too large for a `double`. All numbers in `Json` are `double`.

## Done when

- [ ] The text `{"kind":"error"}` parses to `Json`, not an error
- [ ] Every member of `Json` can be reached with kind tests alone
- [ ] `JSON.parse("1e999")` returns an `Error`

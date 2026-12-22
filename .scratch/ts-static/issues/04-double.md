# Rename `number` to `double`

Status: ready-for-agent
Milestone: 1
Blocked by: 01

Spec: `.scratch/ts-static/spec.md`

## What to build

`double` is the 64-bit float type. `number` is an error that suggests it.

- Messages, hovers and quick info print `double`
- `typeof x === "double"` narrows and is emitted as `"number"`. `typeof` is allowed only in a comparison or `switch`, so the string can always be rewritten.

## Done when

- [ ] `number` reports an error suggesting `double`
- [ ] The kind test works in `if`, `switch` and conditional expressions, and in the printed output
- [ ] No message in the suite prints `number` as a type

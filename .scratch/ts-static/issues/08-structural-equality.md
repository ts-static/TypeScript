# Structural `===`

Status: ready-for-agent
Milestone: 1
Blocked by: 05, 06, 07

Spec: `.scratch/ts-static/spec.md`

## What to build

- `===` and `!==` compare contents for objects and arrays, and stay plain for primitives where that gives the right result
- `NaN` equals itself and `Infinity` equals either sign, also inside objects. A missing optional property equals `undefined`.
- Comparing values that contain functions, or types with different properties, is an error
- Provide the built-in "anything comparable" constraint; `===` on a `T` without it is an error
- `switch` uses the same rules
- Union values are equal when they have equal views of the same members, see `docs/ts-static/type-theory.md`

## Done when

- [ ] Nested objects and arrays compare correctly in printed output
- [ ] Each error case has a test
- [ ] Comparing two strings emits a plain `===`

# Immutable objects and sound assignability

Status: ready-for-agent
Milestone: 1
Blocked by: 01

Spec: `.scratch/ts-static/spec.md`

## What to build

Object and array types are immutable without `readonly`, and assignability is sound for immutable data.

- `T[]` has no mutating methods. `readonly` is accepted and changes nothing.
- Method parameters are compared contravariantly; the exception is in `compareSignaturesRelated` (`relater.go`)
- Converting to a union is an error when more than one member could be the result and no kind test tells them apart

## Done when

- [ ] `xs.push(1)` and `p.x = 2` are errors
- [ ] `Dog[]` converts to `Animal[]`
- [ ] The method bivariance hole is rejected
- [ ] `{ x, y }` to `{ x } | { y }` is an error

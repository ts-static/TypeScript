# Views and labels of union values

Status: ready-for-agent
Milestone: 1
Blocked by: 07

Spec: `.scratch/ts-static/spec.md`

## What to build

Union values whose members aren't exclusive, as defined in `docs/ts-static/type-theory.md` and ADR 0004.

- A value with several views is one ordinary object with the properties of all of them, plus a list of the views under a hidden symbol
- For data, store only the largest views. For functions, keep every view.
- Label functions where contents can't decide which member they belong to. A label goes on a wrapper, never on the original function.
- Unions with exclusive members stay ordinary JavaScript values
- Kind tests drop the views that don't pass
- Destructured variables and parameters must not narrow each other unless the union's members are exclusive
- Join views of the same member. A joined function calls the original once.

Ticket 07 reports "can match several members of a union" where views are needed. In `checker/conversions.go` these are the plans of kind `Choice` with a problem, and `getCases` when members aren't exclusive. Calling a union of functions with an argument that one of them would convert is an error in `convertArgument` (`checker/conversionwalker.go`). This ticket replaces those errors.

The rules are modelled in `.scratch/ts-static/models/4-match-functions.mjs`.

## Done when

- [ ] With `b: { x: 1 } | { y: 2 }` made from `{ x: 1, y: 2 }` and `c: { x: 1; y?: "s" } | { y: 2; x?: "t" } = b`, testing `c.y === 2` makes `c.x` `undefined`, and testing `c.x === 1` makes `c.y` `undefined`
- [ ] After `const { x, y } = c`, testing `y === 2` doesn't narrow `x`
- [ ] `{ x: 1; f: () => string } | { x: 1; f: () => double }` converts to `{ x: 1 } | { x: 1; f: () => double }`, and only a value of the first member loses `f`
- [ ] Calling a function with several views calls the original once
- [ ] Programs whose unions are all exclusive emit no code for views or labels

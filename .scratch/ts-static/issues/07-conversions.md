# Conversions drop undeclared properties

Status: ready-for-agent
Milestone: 1
Blocked by: 03

Spec: `.scratch/ts-static/spec.md`

## What to build

Using a value at a type with fewer properties yields a new value with exactly the target's properties.

- Add a transform that runs before types are erased (`getScriptTransformers` in `compiler/emitter.go`) and asks the checker for source and target types
- Cover every place a value meets an expected type: declarations, arguments, returns, properties, array elements, spreads, conditional expressions
- Convert inside arrays, and wrap functions so arguments and results are converted
- Emit nothing extra when no property would be dropped
- Handle recursive types without endless expansion
- Implement the views of union values as defined in `docs/ts-static/type-theory.md`. Unions with exclusive members stay ordinary JavaScript values. The representation of other unions in generic code is open and needs a decision first.
- Destructured variables and parameters must not narrow each other unless the union's members are exclusive

This is the riskiest ticket. Start with objects and declarations to prove the approach.

## Done when

- [ ] With `o = { x: 1, y: "s" }`, `p: { x }` is `{ x: 1 }`, `q` is `{ x: 1 }` and `{ y: 5, ...p }` is `{ y: 5, x: 1 }`
- [ ] A function result does not leak undeclared properties
- [ ] The optional-parameter hole through two function conversions no longer gives a false type
- [ ] With `b: { x: 1 } | { y: 2 }` made from `{ x: 1, y: 2 }` and `c: { x: 1; y?: "s" } | { y: 2; x?: "t" } = b`, testing `c.y === 2` makes `c.x` `undefined`, and testing `c.x === 1` makes `c.y` `undefined`
- [ ] After `const { x, y } = c`, testing `y === 2` doesn't narrow `x`
- [ ] Programs without dropped properties emit no conversion code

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
- Converting a function to one that returns `void` drops the result, so `void` is always `undefined`
- Only unions with exclusive members are part of this ticket. Other unions are ticket 13, and conversions that depend on `T` are ticket 14.

This is the riskiest ticket. Start with objects and declarations to prove the approach.

## Done when

- [ ] With `o = { x: 1, y: "s" }`, `p: { x }` is `{ x: 1 }`, `q` is `{ x: 1 }` and `{ y: 5, ...p }` is `{ y: 5, x: 1 }`
- [ ] A function result does not leak undeclared properties
- [ ] The optional-parameter hole through two function conversions no longer gives a false type
- [ ] Calling `e: () => void = () => "s"` gives `undefined`
- [ ] Programs without dropped properties emit no conversion code

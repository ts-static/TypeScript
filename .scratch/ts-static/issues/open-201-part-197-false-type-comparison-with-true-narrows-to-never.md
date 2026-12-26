# A constant that is compared with `true` or `false` narrows its source to `never`

Status: ready-for-agent
Kind: false-type
Part of: 201, "Small independent bugs"
Effect: a false type, also outside of generic code
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory on `===`, tickets 50 and 135

## Problem

```ts
type Limit = { max: 2 } | { max: true };
const maxOf = (limit: Limit) => {
    const max = limit.max;
    if (max !== true) return limit.max;
    return "none";
};
console.log(maxOf({ max: 2 })); // 2n, but the type of the result is string
```

After `max !== true`, `limit.max` has no type left, so the type of the result lacks the 2. Without `static`, the same program has the type `string | 2`. `max === 2` is right, and so are `limit.max !== true` and the same with two texts.

It also happens for an optional property, without a union of records. `const f = (v: { done?: false }) => { const done = v.done; return done !== false ? v.done : "no"; }` has the result type `string`, but `f({})` is `undefined`.

Found with model 18 (ticket 52) on 2026-12-26, at f5479906e8.

## Done when

- [ ] The result of `maxOf` has the type `string | 2`, and that of `f` the type `string | undefined`
- [ ] Tests cover `===` and `!==` with `true`, `false`, `null` and numbers, through a constant, a pattern and directly
- [ ] Model 18 finds no false type without its exclusion for 197, `isLeftOut("197")`, which is then removed

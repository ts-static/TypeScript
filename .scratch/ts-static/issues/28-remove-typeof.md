# Remove `typeof`

Status: ready-for-agent
Milestone: 1
Blocked by: 15

Spec: `.scratch/ts-static/spec.md`, ADR 0005

## What to build

- `typeof v` as an expression is an error that suggests `match`. `typeof x` as a type stays.
- Remove what ticket 04 added for it: error 18214, the check that uses `ast.GetLiteralOfTypeofComparison`, `convertTypeofLiteral` in the transformer, and narrowing by `"double"`
- The message for `instanceof` suggests `match` too
- Rewrite the static tests that use `typeof v` with `match`. Keep what they test, for example that a conversion or label is right after narrowing.

Without `static`, `typeof` must narrow as before.

## Done when

- [ ] `typeof v` is an error in every position, and `typeof x` as a type works
- [ ] No rewritten test covers less than before

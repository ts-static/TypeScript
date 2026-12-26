# Remove `typeof`

Status: resolved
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

- [x] `typeof v` is an error in every position, and `typeof x` as a type works
- [x] No rewritten test covers less than before

## Comments

- `typeof` and `instanceof` give error 18203, "Use 'match' instead". Code 18214 is unused now.
- After the error, `typeof v` narrows as in TypeScript, so that one `typeof` doesn't cause further errors. `typeof v === "double"` also gives error 2367, because no kind has that name.
- `isDouble` with a type parameter, from `staticBigint.ts` and `staticDouble.ts`, needs ticket 30 and is listed there. `staticBigint.ts` still tests that `3` becomes a `double` for `T extends double | string`.
- Dropped from `staticDouble.ts`: the forms of the comparison (reversed, negated, in parentheses, with other quotes or comments), and the test that other strings `"double"` stay as they are

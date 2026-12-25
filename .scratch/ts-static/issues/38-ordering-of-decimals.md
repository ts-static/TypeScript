# `<` and `>` for `decimal`

Status: ready-for-agent
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: spec "Numbers" and "Nominal types"

## What to build

Agreed with the user on 2026-12-24, after ticket 12 found that `d > 1` is an error for a `decimal`.

- `<`, `>`, `<=` and `>=` compare two `decimal` values exactly
- A literal next to a `decimal` converts to it, as it does next to a `double`: `d > 1`, `d < 0.1`
- A `decimal` next to a `bigint` or `double` that isn't a literal stays an error, because it never converts by itself
- A `decimal` is an object at runtime, so the comparison is a function of the runtime. It must not write out the digits: `1e999999999 > 1` has to be fast.

`===` is ticket 08.

## Open: values without an order

Found with ticket 63 on 2026-12-25. The user hasn't decided it yet.

`<`, `>`, `<=` and `>=` also compile for two values of any other type that fit each other. JavaScript then compares their texts, or turns them into numbers. The result is a `boolean`, so no type is false, but it is usually not what the program means:

```ts
type Point = { x: bigint };
const isLess = (a: Point, b: Point): boolean => a < b;
console.log(isLess({ x: 1 }, { x: 2 })); // false, and also the other way round
const isShorter = (a: double[], b: double[]): boolean => a < b;
console.log(isShorter([10.0], [9.0])); // true, because "10" comes before "9"
const isSmaller = (a: string | double, b: string | double): boolean => a < b;
console.log(isSmaller("10", 9.0)); // false, but "a" < 1.0 and 1.0 < "a" are both false
```

The same applies to `boolean`, `Error` and functions. A record with a `decimal` gets no error either.

- **Proposed:** both operands are numbers, or both are a `string`. Everything else is an error.
- Alternative: leave it as it is, and only add `decimal`

## Done when

- [ ] A test with printed output covers signs, zeros, equal numbers from different texts, different numbers with the same `double`, and huge and tiny exponents
- [ ] The mixed comparisons have error cases
- [ ] The values without an order are decided, and have error cases if they become errors

# A number after a spread becomes a `double` if the literal has a function

Status: done
Part of: 204, "The type and the emitted code choose different members of a union"
Effect: a false type
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: tickets 68, 78 and 168, `checker/staticjoins.go`

## Problem

```ts
const sizes: (string | double)[] = ["auto"];
const withLast = (last: 2 | "none" | (() => string)) => [...sizes, last] as const;
console.log(withLast(2)); // [ 'auto', 2 ], but the type is [...(string | double)[], 2 | "none" | (() => string)]
```

The last element has to stay the `bigint` 2. The emitted code converts it to the type of all elements, probably for the labels of functions, and takes the `double` because it comes first. Without the function, or if `sizes` is a `string[]`, the element stays as it is. It is the same for `2 | { f?: () => string } | "none"`, but not without the `"none"`.

The spread of a union next to a computed key does the same. `y` becomes the `double` 2.0 here, although its type has no `double`:

```ts
type Text = (name: string) => string;
const key = (c: "a" | "b"): "a" | "b" => c;
const add = (v: { a: double; b: Text } | { y: 1 | 2 | (() => bigint); x: () => bigint }) => ({ [key("a")]: 1, ...v });
console.log(add({ x: () => 1, y: 2 }));
```

Found with model 18 (ticket 52) on 2026-12-26, at f5479906e8.

## Done when

- [x] The program prints `[ 'auto', 2n ]`, and functions still get the right labels
- [x] Tests cover `decimal`, records that would lose a property, a `bigint` next to an optional element, and an element before the spread
- [x] Model 18 finds no false type without its exclusion for 195, `isLeftOut("195")`, which is then removed

## Result

Done with ticket 152: a value whose type is a member stays whole, also when functions next to it get labels. Tests: `staticJoinedPlaces`.

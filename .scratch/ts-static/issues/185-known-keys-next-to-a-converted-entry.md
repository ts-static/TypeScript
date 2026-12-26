# A known key has a type that the value under a computed key lost

Status: done
Part of: 204, "The type and the emitted code choose different members of a union"
Effect: a false type
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Literals with keys that aren't known", tickets 49 and 70, `getTypeOfComputedLiteral` in `checker/staticdictionaries.go`

## Problem

```ts
type Point = { x: double; y: double };
const move = <T extends Point>(point: T, key: string) => {
    const { x, ...rest } = point;
    return { rest, point, [key]: point };
};
const moved = move<Point>({ x: 1.5, y: 2.5 }, "point");
console.log(moved.point.x * 2.0); // NaN
```

`moved.point` has the type `Point`, but is `{ y: 2.5 }`. The value under the computed key converts to the type of the entries, `Omit<T, "x"> | T`, and becomes the first member, without `x`. The type of the known key `point` only looks at the types of the parts that can have this name, so it still is `T`.

A number can change its type in the same way: a `2` that becomes a `double` under the computed key, where the type of a known key says `2`.

Found with model 18 (ticket 52) on 2026-12-26, at f5479906e8.

## Done when

- [x] The program prints 3
- [x] Tests cover records, numbers, lists, functions with labels, the spread of a dictionary, and code without type parameters
- [x] Model 18 finds no false type without its exclusion for 185, `isLeftOut("185")`, which is then removed

## Result

Done with ticket 152: the value under the computed key keeps its type, so nothing is converted. Tests: `staticJoinedPlaces`.

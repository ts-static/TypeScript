# A literal in a named union becomes a `double` if `bigint` is added

Status: done
Part of: 152, "`?:`, `??` and `match` drop properties although all types are the same"
Effect: a number changes its type without an error, also outside of generic code
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`, ADR 0004
Read: type theory "Members that lose their own values" and "Which numbers widen", tickets 22 and 23

## Problem

```ts
type Size = 1 | double;
const written = (v: Size): Size | bigint => v;
const generic = <T>(v: T): T | bigint => v;
const kind = (v: bigint | double): string => match(v, (b: bigint) => "bigint", rest => "double");
const one: Size = 1;
console.log(kind(one), kind(written(one)), kind(generic<Size>(one))); // bigint double bigint
```

The value is the `bigint` 1. TypeScript removes the literal from `1 | double | bigint`, because `bigint` contains it. What remains is `double | bigint`, and a literal becomes the first of them. A value whose type is a member of the union has to stay whole, and `1` is a member of `Size`.

It is the same for a `1.5 | decimal` that converts to `1.5 | decimal | double`.

Found with model 17 (ticket 51) on 2026-12-26, at 6547f4e2c5.

## Done when

- [x] The program prints `bigint` three times
- [x] `(3: double | bigint)` still gives a `double`, as the type theory says
- [x] Tests cover `decimal`, both orders, and the literal inside of a record
- [x] Model 17 finds no difference without its exclusion for 167, `isLeftOut("167")`, which is then removed

## Result

Done with ticket 152, because literals stay next to their base type. Tests: `staticJoinedUnions`, `staticMemberChoice` and `staticUnionConversion`.

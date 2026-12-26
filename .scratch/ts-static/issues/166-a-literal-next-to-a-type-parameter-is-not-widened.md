# A literal next to a `T` with numbers in its constraint keeps its type

Status: ready-for-agent
Priority: normal, a number has another type than in the written function
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`, ADR 0006
Read: type theory "Which numbers widen" and "Generic code", tickets 22 and 23

## Problem

```ts
const generic = <T extends string | double>(v: T | 1.5): decimal | string | double => v;
const written = (v: string | 1.5): decimal | string | double => v;
const kind = (v: decimal | string | double): string => match(v, (d: decimal) => "decimal", (s: string) => "text", rest => "double");
console.log(kind(generic<string>(1.5)), kind(written(1.5))); // double decimal
```

The value 1.5 could belong to `T` or to the literal type, so the emitted code takes it for a `T` and keeps the `double`. For `T = string`, only the literal is possible, and it converts to the first member, `decimal`. No type is false, because the result allows both.

Found with model 17 (ticket 51) on 2026-12-26, at 6547f4e2c5.

## Done when

- [ ] The program prints `decimal decimal`, with a version for the type arguments where it matters
- [ ] For `T = double`, the type theory says which member takes the value, and a test covers it
- [ ] Model 17 finds no difference without its exclusion for 166, `isLeftOut("166")`, which is then removed

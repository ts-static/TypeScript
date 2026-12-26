# The compiler crashes if an object literal has a name twice, next to a computed key

Status: ready-for-agent
Kind: crash
Part of: 201, "Small independent bugs"
Effect: a crash instead of error 1117
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: ticket 49

## Problem

```ts
const id = (v: string) => v;
const a: "a" = "a";
const b: "b" = "b";
export const all = { [a]: 1, b: 2, [b]: 4, [id("x")]: 3 };
```

The compiler panics with "Unhandled case in Node.Expression: KindIdentifier" in `mayComputeName` in `checker/staticdictionaries.go`. Without `[a]`, it is error 1117, "An object literal cannot have multiple properties with the same name".

`getTypeOfComputedLiteral` takes every property that isn't in the table under its name for one with a computed key. The first `b` isn't, because the second one replaced it.

Found with model 18 (ticket 52) on 2026-12-26, at f5479906e8.

## Done when

- [ ] The program is error 1117
- [ ] The language server doesn't crash while such a literal is written
- [ ] Model 18 finds no false type without its exclusion for 179, `isLeftOut("179")`, which is then removed

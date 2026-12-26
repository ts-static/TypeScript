# The compiler crashes for an unnamed generic function in an exported one

Status: ready-for-agent
Kind: crash
Part of: 201, "Small independent bugs"
Effect: a crash instead of error 18241
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`, ADR 0006
Read: ticket 14, `checker/versions.go`

## Problem

```ts
// a.ts
export const check = <T>(value: T): string => (<A>(a: A): string => match(a, (f: () => string) => f(), rest => "other"))(value);
// b.ts
import { check } from "./a.js";
console.log(check("a"));
```

The compiler panics with "A call of match can't be emitted, but there is no error" in `EmitResolver.GetMatch`. The inner function needs versions, but has no name, so there is no place for them. If both parts are in one file, that is error 18241. Across files, the error is missing.

Found with model 17 (ticket 51) on 2026-12-26, with the compiler at a617b3311f.

## Done when

- [ ] The program across two files gives the same error as in one file
- [ ] A test covers it, also with a function in a property or an argument
- [ ] Model 17 can call unnamed functions: the step `call` in `17-generic-bodies.mjs` gives them a name because of this ticket

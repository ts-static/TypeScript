# Model 12 stops at types with too many members

Status: resolved
Milestone: 1b
Blocked by: none

Read: the comment at the start of `.scratch/ts-static/models/12-template-parts.mjs`

## Problem

Model 12 makes random template types. Rarely, a type has 100,000 members or more, and the compiler reports TS2590, "Expression produces a union type that is too complex to represent". That is TypeScript's own limit (`size >= 100_000` in `checker/checker.go`), so the error is correct. But the model throws for every error that it doesn't expect, and the full check fails.

Found by the full check on 2026-12-25, and still there at 15673808b3:

```sh
go -C tsc build -pgo=off -o <tmp>/tsc ./cmd/tsc
node .scratch/ts-static/models/12-template-parts.mjs <tmp>/tsc 112914 3
```

The type at line 521 of the program has 27 · 180 · 28 = 136,080 members. A `boolean` counts as 2, a list of literals as its length, a union of inner templates as the sum of its templates, and a template as the product of its parts.

## What to build

**Proposed:** count the members like this in `makeTemplate`, and make another template if there are too many, as it already does for `canBeAnyString`. Other errors, and TS2590 for smaller types, still stop the model.

A simpler alternative is to skip every case with TS2590. It would hide a wrong TS2590 for a small type.

## Done when

- [x] The command above passes. The change gives this seed other cases, so also check that no template has 100,000 members or more.
- [x] 20 other seeds pass
- [x] Types with many members, but fewer than the limit, still occur

Implemented on 2026-12-25 as proposed. The seed above and 20 others pass, and the largest type among them has 43,416 members.

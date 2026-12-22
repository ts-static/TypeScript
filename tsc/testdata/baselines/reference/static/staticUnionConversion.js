//// [tests/cases/static/staticUnionConversion.ts] ////

//// [staticUnionConversion.ts]
// A value converted to a union can match several members at once, and none of these is ambiguous:
// see docs/ts-static/type-theory.md.

const a: { x: 1; y: 2; z: 3 } = { x: 1, y: 2, z: 3 };

// Matches both members.
const b: { x: 1 } | { y: 2 } = a;

// Each alternative converts on its own: `{ x: 1 }` to the first member and `{ y: 2 }` to the second.
const c: { x: 1; y?: "s" } | { y: 2; x?: "t" } = b;

// `a` itself matches neither member.
const direct: { x: 1; y?: "s" } | { y: 2; x?: "t" } = a;

// The source is itself a member.
const d: { x: 1 } | { x: 1; y: 2 } = { x: 1, y: 2 } satisfies { x: 1; y: 2 };
const e: { x: 1 } | { x: 1; y: 2 } | undefined = d;

// Several members give the same value.
const empty: string[] | double[] = [];
const optional: { x: double; y?: string } | { x: double; z?: string } = { x: 1.0 };

// Every alternative must match a member.
const f: { x: 1 } | { z: 3 } = b;


//// [staticUnionConversion.js]
"use strict";
// A value converted to a union can match several members at once, and none of these is ambiguous:
// see docs/ts-static/type-theory.md.
const a = { x: 1, y: 2, z: 3 };
// Matches both members.
const b = a;
// Each alternative converts on its own: `{ x: 1 }` to the first member and `{ y: 2 }` to the second.
const c = b;
// `a` itself matches neither member.
const direct = a;
// The source is itself a member.
const d = { x: 1, y: 2 };
const e = d;
// Several members give the same value.
const empty = [];
const optional = { x: 1.0 };
// Every alternative must match a member.
const f = b;

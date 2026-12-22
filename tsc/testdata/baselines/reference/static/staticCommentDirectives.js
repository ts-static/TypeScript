//// [tests/cases/static/staticCommentDirectives.ts] ////

//// [staticCommentDirectives.ts]
// Comments can't hide errors.

// @ts-ignore
const a: number = "s";

// @ts-expect-error
const b: number = "s";

/* @ts-ignore */
const c = 1;

// @ts-expect-error
const d = 1;


//// [staticCommentDirectives.js]
"use strict";
// Comments can't hide errors.
// @ts-ignore
const a = "s";
// @ts-expect-error
const b = "s";
/* @ts-ignore */
const c = 1;
// @ts-expect-error
const d = 1;

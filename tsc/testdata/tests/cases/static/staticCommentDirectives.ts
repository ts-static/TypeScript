// Comments can't hide errors.

// @ts-ignore
const a: double = "s";

// @ts-expect-error
const b: double = "s";

/* @ts-ignore */
const c = 1;

// @ts-expect-error
const d = 1;

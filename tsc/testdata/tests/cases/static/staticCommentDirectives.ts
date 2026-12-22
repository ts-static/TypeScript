// Comments can't hide errors.

// @ts-ignore
const a: number = "s";

// @ts-expect-error
const b: number = "s";

/* @ts-ignore */
const c = 1;

// @ts-expect-error
const d = 1;

// The compiler writes `email.classes.mjs`, so no other output can have this path.

// @module: nodenext

// @filename: email.classes.mts
export const x = 1;

// @filename: email.ts
export class Email { constructor(public text: string) {} }

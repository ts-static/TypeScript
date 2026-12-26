// A function that stands before a spread with another function needs a label, which a method can't have yet.

// @module: esnext

export {};

type Address = { street: string };
type Full = { street: string; note: string };
const full: Full = { street: "Main St", note: "ring twice" };
const none: { get?: () => Address } = {};
const method = { get() { return full; }, ...none };

// It works without another type, if the method is always replaced, and with a function.
const same: { get?: () => Full } = {};
const unchanged = { get() { return full; }, ...same };
const always: { get: () => Address } = { get: () => full };
const replaced = { get() { return full; }, ...always };
const property = { get: () => full, ...none };

// Patterns that need a value both as it is and for its methods, and other reads that aren't supported.

// @module: esnext

export {};

const r = { name: "abc" };
const { name, name: { toUpperCase } } = r;
const { "0": { toUpperCase: ofCharacter } = "none" } = "abc";
const { toUpperCase: ofString, ...rest } = "abc";

const length = (key: "length" | "toUpperCase") => "abc"[key];
const generic = <K extends "length" | "toUpperCase">(key: K) => "abc"[key];

const labels = <T extends string | { toUpperCase: () => bigint; }>(v: T): (() => string) | (() => bigint) => v.toUpperCase;

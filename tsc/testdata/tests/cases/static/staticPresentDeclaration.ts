// The types of values after a comparison with `undefined` or `null` in declaration files

// @module: esnext
// @declaration: true

export const list = <T>(v: T | undefined) => v !== undefined ? [v] : [];
export const orElse = <T, U>(v: T | null, other: U) => v ?? other;
export const both = <T>(v: T) => v !== undefined && v !== null ? { v } : null;
export const matched = <T>(v: T) => match(v, (n: null) => null, (u: undefined) => null, rest => ({ v: rest }));
export const property = <T extends { a?: string }>(v: T, a: T["a"]) => a !== undefined ? a : v.a ?? "none";
export const byKey = <T, K extends keyof T>(v: T | undefined, k: K) => v?.[k];
export const fixed = (v: string | undefined) => v ?? "none";
export const called = list("a");
export const records = <T>(v: T & {}) => ({ ...v, y: 2.0 });

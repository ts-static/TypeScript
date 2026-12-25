// Two types with the same name are told apart in the error.

// @filename: a.ts
export type N<T> = { v: T; n?: N<{ i: T; more: string }> };

// @filename: b.ts
import { type N as Other } from "./a.js";
type N<T> = { v: T; n?: N<{ i: T }> };
export const convert = (x: Other<double>): N<double> => x;

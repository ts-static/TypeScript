// Two types with the same name are told apart in the error.

// @filename: a.ts
export interface N<T> { v: T; more: string; n?: N<T[]>; }

// @filename: b.ts
import { type N as Other } from "./a.js";
interface N<T> { v: T; n?: N<T[]>; }
export const convert = (x: Other<double>): N<double> => x;

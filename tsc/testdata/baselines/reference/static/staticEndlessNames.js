//// [tests/cases/static/staticEndlessNames.ts] ////

//// [a.ts]
export type N<T> = { v: T; n?: N<{ i: T; more: string }> };

//// [b.ts]
import { type N as Other } from "./a.js";
type N<T> = { v: T; n?: N<{ i: T }> };
export const convert = (x: Other<double>): N<double> => x;


//// [a.js]
export {};
//// [b.js]
export const convert = (x) => x;

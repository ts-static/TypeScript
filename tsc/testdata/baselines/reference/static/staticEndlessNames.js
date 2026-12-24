//// [tests/cases/static/staticEndlessNames.ts] ////

//// [a.ts]
export interface N<T> { v: T; more: string; n?: N<T[]>; }

//// [b.ts]
import { type N as Other } from "./a.js";
interface N<T> { v: T; n?: N<T[]>; }
export const convert = (x: Other<double>): N<double> => x;


//// [a.js]
export {};
//// [b.js]
export const convert = (x) => x;

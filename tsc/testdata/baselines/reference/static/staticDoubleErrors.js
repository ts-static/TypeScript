//// [tests/cases/static/staticDoubleErrors.ts] ////

//// [types.ts]
const a: number = 1.5;
const b: number[] = [1.5];
type Record = { x: number; f: (v: number) => string | number };
type Text = `${number}px`;
const c: { [key: number]: string } = {};
const d = <T extends number>(v: T) => v;
d<number>(1.5);

// The name in messages.
const e: double = "s";
const f: string = [1.5, 2.5];
const g: Number = 1.5;
const h: { x: double } = { x: "s" };
const i = 1.5 === "s";

// These messages list types by name.
const j = "a" * 2.0;
const k = 2.0 - "a";
const l = [1.5]["a"];
const m = { [true]: 1.5 };
const n: { [key: boolean]: string } = {};

// Neither name is a value.
const o = number;
const p = double;
const q: nunber = 1.5;
const r: duble = 1.5;
interface S extends number {}
export {};

//// [names.ts]
export interface Point { x: double; }
export type double = string;
export interface Generic<double> { x: double; }
export const generic = <double>(v: double) => v;
export type Infer<T> = T extends (infer double)[] ? double : never;
export function local() {
    interface double { x: string; }
    return "s";
}

export default interface Default { x: string; }
export const one = 1.5;

//// [imports.ts]
import { type Point as double } from "./names.js";
import type { Point as number } from "./names.js";
export const v: double = 1.5;

//// [defaultImport.ts]
import double from "./names.js";
export const w: double = { x: "s" };

// A value or a namespace doesn't hide the type.
//// [values.ts]
import { one as double } from "./names.js";
export const x: double = double;
//// [namespace.ts]
import * as double from "./names.js";
export const y: double = double.one;

//// [typeof.ts]
const value: double | string = 1.5;
const kind = "double";
const other = typeof value;
typeof value === kind;
typeof value === typeof kind;
typeof value === "double" as const;
typeof value === `${kind}`;
(0.5, typeof value) === "double";
typeof typeof value === "string";
typeof value + "double";
typeof value < "double";
const show = (v: string) => v;
show(typeof value);
switch (typeof value) {
    case "double": break;
}
const old = (v: double | string) => typeof v === "number" ? v : "number" !== typeof v;
typeof value === "float";
typeof value == "double";
export {};


//// [types.js]
const a = 1.5;
const b = [1.5];
const c = {};
const d = (v) => v;
d(1.5);
// The name in messages.
const e = "s";
const f = [1.5, 2.5];
const g = 1.5;
const h = { x: "s" };
const i = 1.5 === "s";
// These messages list types by name.
const j = "a" * 2.0;
const k = 2.0 - "a";
const l = [1.5]["a"];
const m = { [true]: 1.5 };
const n = {};
// Neither name is a value.
const o = number;
const p = double;
const q = 1.5;
const r = 1.5;
export {};
//// [names.js]
export const generic = (v) => v;
export function local() {
    return "s";
}
export const one = 1.5;
//// [imports.js]
export const v = 1.5;
//// [defaultImport.js]
export const w = { x: "s" };
// A value or a namespace doesn't hide the type.
//// [values.js]
import { one as double } from "./names.js";
export const x = double;
//// [namespace.js]
import * as double from "./names.js";
export const y = double.one;
//// [typeof.js]
const value = 1.5;
const kind = "double";
const other = typeof value;
typeof value === kind;
typeof value === typeof kind;
typeof value === "double";
typeof value === `${kind}`;
(0.5, typeof value) === "double";
typeof typeof value === "string";
typeof value + "double";
typeof value < "double";
const show = (v) => v;
show(typeof value);
switch (typeof value) {
    case "double": break;
}
const old = (v) => typeof v === "number" ? v : "number" !== typeof v;
typeof value === "float";
typeof value == "number";
export {};

// `number` doesn't exist, `double` can't be redefined, and `typeof` must be compared with a string literal.

// @filename: types.ts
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

// @filename: names.ts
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

// @filename: imports.ts
import { type Point as double } from "./names.js";
import type { Point as number } from "./names.js";
export const v: double = 1.5;

// @filename: defaultImport.ts
import double from "./names.js";
export const w: double = { x: "s" };

// A value or a namespace doesn't hide the type.
// @filename: values.ts
import { one as double } from "./names.js";
export const x: double = double;
// @filename: namespace.ts
import * as double from "./names.js";
export const y: double = double.one;

// @filename: typeof.ts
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

// A program can declare types with the names of library types that only the compiler needs.

// @static: true
// @module: esnext

// @filename: types.ts
export type Symbol = { name: string; value: double };
export type RegExp<T> = { pattern: T };
export class Boolean {
    constructor(public isTrue: boolean) {}
}

// @filename: script.ts
type Object = { size: double };
type String = { text: string };
type Number = double | bigint;
type BigInt = bigint;
type Boolean = { active: boolean };
type Symbol = "a" | "b";
type RegExp = { source: string };
type IArguments = string[];
const object: Object = { size: 1.5 };
const text: String = { text: "a" };
const numbers: Number[] = [1, 1.5];
const big: BigInt = 2;
const flag: Boolean = { active: true };
const symbols: { [key: string]: Symbol } = { x: "a" };
const pattern: RegExp = { source: "a+" };
const list: IArguments = ["a"];
const first = <T extends Object>(value: T): double => value.size;
console.log(object, text, numbers, big, flag, symbols, pattern, list, first({ size: 2.5, x: 1 }));

// @filename: main.ts
import { Boolean, type RegExp, type Symbol } from "./types.js";
import type * as types from "./types.js";
import "./script.js";
type Object = { kind: "own" };
const symbol: Symbol = { name: "a", value: 1.0 };
const pattern: RegExp<string> = { pattern: "a" };
const flag: Boolean = new Boolean(true);
const object: Object = { kind: "own" };
const other: types.Symbol = symbol;
const inner = (): string => {
    type String = { inner: string };
    const text: String = { inner: "b" };
    return text.inner;
};
const generic = <Number>(value: Number): Number[] => [value];
console.log(symbol, pattern, flag.isTrue, object, other, inner(), generic(1));

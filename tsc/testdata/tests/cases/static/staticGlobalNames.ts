// A program can use the names of JavaScript's globals for its own variables, also of those that the emitted code needs.

// @filename: generic.ts
export const which = <T>(v: T | T[], n: double): string => match(v, (list: T[]) => `list ${list.length}`, rest => `value ${n * 2}`);
const Number = "generic.ts";
export const lengthOf = <T>(v: T | string): bigint => match(v, (s: string) => s.length, rest => -1);
export const name = <T>(v: T | string): string => match(v, (s: string) => Number, rest => "rest");
export const BigInt = "exported";

// @filename: topLevel.ts
import { lengthOf, name, which } from "./generic.js";
const BigInt = "BigInt";
const Number = "Number";
const Object = "Object";
const Array = "Array";

type X = { x: double };
type F = () => string;
type G = () => double;
const s = "abc";
const xs = [1.5, 2.5];
const i: bigint = 1;
const three = 3;
const wide = { x: 1.5, y: "y" };
const numbers: { [key: string]: double } = { a: three };
const x: X = wide;
const dictionary: { [key: string]: X } = { a: wide };
const kind = (v: string | double[] | X | F | G): string =>
    match(v, (s: string) => "string", (l: double[]) => "list", (o: X) => "record", (f: F) => "F", (g: G) => "G");
const parts = (v: string) => match(v, ([n, d]: `${bigint}:${double}`) => [n, d], rest => rest);
const read = (d: { [key: string]: string }, k: string) => d[k];
const method = s.toUpperCase;
const labelled: F | G = (() => "f") satisfies F;
console.log(s.length, xs[i], x, dictionary, numbers, x === { x: 1.5 }, method());
console.log(kind(s), kind(xs), kind(x), kind(labelled), parts("12:1.5"), read({}, "constructor"), read({ a: "a" }, "a"));
console.log(which<string>(["a"], 1), which("a", 1), which<F | G>(labelled, 1), lengthOf<double>("abcd"), lengthOf(1.5), name<double>("a"));
console.log(BigInt, Number, Object, Array);

// @filename: scopes.ts
const s = "abc";
const xs = [1.5, 2.5];
const three = 3;
const wide = { x: 1.5, y: "y" };
const inFunction = (i: bigint) => {
    const BigInt = "BigInt";
    const Number = (v: string) => v + "!";
    return [`${s.length}`, `${xs[i] ?? 0.5}`, BigInt, Number("Number")];
};
const parameters = (BigInt: string, { Number }: { Number: double }, Object: { x: double }, [Array]: string[]) =>
    [`${s.length} ${xs[0] ?? 0.5}`, `${Object.x + three + Number}`, BigInt, Array ?? "none"];
const inBlock = (i: bigint): bigint => {
    for (const BigInt of [i]) {
        return BigInt + s.length;
    }
    return 0;
};
function Object(i: bigint) { return xs[i]; }
const copy: { [key: string]: { x: double } } = { a: wide };
console.log(inFunction(1), parameters("BigInt", { Number: 0.5 }, { x: 1.0 }, ["Array"]), inBlock(1), Object(0), copy);

// @filename: imported.ts
import { BigInt } from "./generic.js";
import * as Number from "./generic.js";
class Array { constructor(public n: bigint) {} }
const xs = ["a", "b"];
const last = xs[xs.length - 1];
const isArray = (v: string[] | Array): boolean => match(v, (list: string[]) => true, (a: Array) => false);
console.log(BigInt, Number.BigInt, xs.length, last, isArray(xs), isArray(new Array(1)));

// @filename: library.ts
const JSON = "JSON";
const Error = "Error";
const decimal = "decimal";
const equal = "equal";
const toDecimal = "toDecimal";
const Class = "Class";
const Symbol = "Symbol";
const Infinity = "Infinity";
const NaN = "NaN";
const price = (d: 1.5): decimal => d;
const kind = (v: decimal | Error | { x: double }): string => match(v, (d: decimal) => `decimal ${d}`, (e: Error) => e.message, (o: { x: double }) => "record");
console.log(kind(price(1.5)), kind({ x: 0.0 / 0.0 }), { x: 1.0 / 0.0 } === { x: 1.0 / 0.0 });
console.log(JSON, Error, decimal, equal, toDecimal, Class, Symbol, Infinity, NaN);

// `globalThis` can be another variable too.
// @filename: globalThis.ts
import { which } from "./generic.js";
const run = (globalThis: string, BigInt: string, Number: string, Object: string, Array: string) => {
    const s = "abc";
    const xs = [1.5, 2.5];
    const i: bigint = 1;
    const three = 3;
    const wide = { x: 1.5, y: "y" };
    const numbers: { [key: string]: double } = { a: three };
    const x: { x: double } = wide;
    const dictionary: { [key: string]: { x: double } } = { a: wide };
    const parts = match(s + ":1", ([t, n]: `${string}:${bigint}`) => n, rest => 0);
    const kind = (v: string | double[]): string => match(v, (v: string) => "string", rest => "list");
    console.log(s.length, xs[i], x, dictionary, numbers, parts, kind(xs), which<string>(["a", "b"], 2));
    return [globalThis, BigInt, Number, Object, Array];
};
console.log(run("globalThis", "BigInt", "Number", "Object", "Array"));

// @filename: main.ts
import "./topLevel.js";
import "./scopes.js";
import "./imported.js";
import "./library.js";
import "./globalThis.js";

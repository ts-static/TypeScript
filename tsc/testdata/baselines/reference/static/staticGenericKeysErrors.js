//// [tests/cases/static/staticGenericKeysErrors.ts] ////

//// [staticGenericKeysErrors.ts]
// A generic key can find nothing, and strings, arrays, functions and classes have no keys that generic code can read.


export {};

type D = { [key: string]: string };
type Required<T> = { [P in keyof T]-?: T[P] };
class C {
    constructor(private a: string, readonly v: string) {}
    m(): string { return this.a; }
}
const get = <T, K extends keyof T>(t: T, k: K): T[K] => t[k];

// Dictionaries
const known: { a: bigint; [key: string]: bigint } = { a: 1 };
const a1: string = get<D, string>({}, "b");
const a2: bigint = get(known, "b");
const a3 = <T extends D, K extends keyof T>(t: T, k: K): string => t[k];
const a4 = <T>(t: T, k: keyof T): T[keyof T] => t[k];
const a5: string = a4<D>({}, "b");
const a6 = <T extends { d: D }>(t: T, k: string): string => t.d[k];
const a7 = <T extends D, K extends keyof T>(t: T, k: K): T[K] => undefined;

// Types without keys
const b1 = get(["a"], 5);
const b2 = get("abc", "length");
const b3 = get("abc", "toUpperCase");
const b4 = get(new C("x", "y"), "m");
const b5 = get(new C("x", "y"), "v");
const b6 = get((x: string): string => x, "name");
const b7 = get<[string, bigint], "0">(["a", 1], "0");
const b8: keyof string = "length";
const b9: keyof C = "v";
const b10: keyof string[] = "length";
const b11: keyof (string | { length: bigint }) = "length";
const b12 = <T extends string[]>(): keyof T => "length";
const b13 = <T extends C>(t: T): T["a"] => t.a;
const b14 = <T extends string[]>(t: T): T["size"] => t.length;

// Mapped types
const c1 = <T, K extends keyof T>(m: { [P in keyof T]: bigint }, k: K): bigint => m[k];
const c2 = <T, K extends keyof T>(m: { [P in keyof T]-?: bigint }, k: K): bigint => m[k];
const c3 = <K extends string>(m: { [P in K]: bigint }, k: K): bigint => m[k];
const c4 = <T extends { a?: string }, K extends "a">(m: { [P in keyof T]: bigint }, k: K): bigint => m[k];
const c5 = <T extends { a: string } | { b: string }, K extends keyof T>(m: { [P in keyof T]: bigint }, k: K): bigint => m[k];
const c6 = <T, K extends keyof T>(m: { [P in keyof T as P]: bigint }, k: K): bigint => m[k];
const c7 = <T extends string[]>(m: { [P in keyof T]: bigint }, i: bigint): bigint => m[i];
const c8 = <T extends D>(m: { [P in keyof T]: bigint }): bigint => m["b"];
const c9 = <T, K extends keyof T>(m: { [P in keyof T]: { v: T[P] } }, k: K): { v: T[K] } => m[k];
const c10 = <K extends "a" | "b">(m: { [P in K]: bigint }): bigint => m.b;

// `Required<T>` promises a value where `T` has none.
const d1 = <T, K extends keyof T>(t: T, k: K): Required<T>[K] => t[k];
const d2 = <T extends { a?: string }, K extends "a">(t: T, k: K): Required<T>[K] => t[k];
const d3 = <T, K extends keyof T>(t: T, k: K, f: (v: Required<T>[K]) => string): string => f(t[k]);
const d4 = <T, K extends keyof T>(t: { [P in keyof T]?: T[P] }, k: K): Required<T>[K] => t[k];
type Present<T> = { [P in keyof T]-?: T[P] };
type Partial<T> = { [P in keyof T]?: T[P] };
const d5 = <T extends { a: string }, K extends "a">(t: Partial<T>, k: K): Present<Partial<T>>[K] => t[k];

// Values without keys don't convert to a mapped type, although they have none that it doesn't know.
const e1 = <K extends string>(): { [P in K]?: bigint } => ["a"];
const e2 = <K extends string>(): { [P in K]?: bigint } => "abc";
const e3 = <K extends string>(): { [P in K]?: bigint } => new C("x", "y");
const e4 = <K extends string>(): { [P in K]?: bigint } => (): string => "f";
const record = <K extends string>(m: { [P in K]: bigint }): bigint => 1;
const e5 = record([1]);
const e6 = record(new C("x", "y"));

// Patterns
const f1 = <T, K extends keyof T>(t: T, k: K): T[K] => {
    const { [k]: x } = t;
    return x;
};
const f2 = <T, K extends keyof T>(m: { [P in keyof T]: bigint }, k: K): bigint => {
    const { [k]: x } = m;
    return x;
};

// A value that generic code didn't find, inside of another type
type Boxed<T> = { [P in keyof T]: { v: T[P] } };
const box = <T, K extends keyof T>(t: T, k: K): { v: T[K] } => ({ v: t[k] });
const g1: { v: string } = box<D, string>({}, "b");
const g2 = <T extends D>(t: T): { [P in keyof T]: string } => t;
const boxAsRead = <T, K extends keyof T>(m: Boxed<T>, k: K): Boxed<T>[K] => m[k];
const g5: { v: string } | undefined = boxAsRead<D, string>({}, "b");
const g3: { [P in "a"]: D[P] } = { a: undefined };
const g4: { a: string } = g3;


//// [staticGenericKeysErrors.js]
// A generic key can find nothing, and strings, arrays, functions and classes have no keys that generic code can read.
import { C as __C } from "./staticGenericKeysErrors.classes.mjs";
class C extends __C {
    a;
    v;
    constructor(a, v) {
        super();
        this.a = a;
        this.v = v;
    }
    m() { return this.a; }
}
const get = (t, k) => __get_1(t, k);
// Dictionaries
const known = { a: 1n };
const a1 = get({}, "b");
const a2 = get(known, "b");
const a3 = () => { };
const a4 = (t, k) => __get_1(t, k);
const a5 = a4({}, "b");
const a6 = (t, k) => __get_1(t.d, k);
const a7 = (t, k) => undefined;
// Types without keys
const b1 = get(["a"], 5n);
const b2 = get("abc", "length");
const b3 = get("abc", "toUpperCase");
const b4 = get(new C("x", "y"), "m");
const b5 = get(new C("x", "y"), "v");
const b6 = get((x) => x, "name");
const b7 = get(["a", 1n], "0");
const b8 = "length";
const b9 = "v";
const b10 = "length";
const b11 = "length";
const b12 = () => "length";
const b13 = (t) => t.a;
const b14 = (t) => BigInt(t.length);
// Mapped types
const c1 = (m, k) => __get_1(m, k);
const c2 = (m, k) => __get_1(m, k);
const c3 = (m, k) => __get_1(m, k);
const c4 = (m, k) => __get_1(m, k);
const c5 = (m, k) => __get_1(m, k);
const c6 = (m, k) => __get_1(m, k);
const c7 = (m, i) => __get_1(m, Number(i));
const c8 = (m) => __get_1(m, "b");
const c9 = () => { };
const c10 = (m) => __get_1(m, "b");
// `Required<T>` promises a value where `T` has none.
const d1 = () => { };
const d2 = (t, k) => t[k];
const d3 = () => { };
const d4 = () => { };
const d5 = (t, k) => __get_1(t, k);
// Values without keys don't convert to a mapped type, although they have none that it doesn't know.
const e1 = () => ["a"];
const e2 = () => "abc";
const e3 = () => new C("x", "y");
const e4 = () => () => "f";
const record = (m) => 1n;
const e5 = record([1n]);
const e6 = record(new C("x", "y"));
// Patterns
const f1 = (t, k) => {
    const { [k]: x } = t;
    return x;
};
const f2 = (m, k) => {
    const { [k]: x } = m;
    return x;
};
const box = (t, k) => ({ v: __get_1(t, k) });
const g1 = box({}, "b");
const g2 = (t) => t;
const boxAsRead = (m, k) => __get_1(m, k);
const g5 = boxAsRead({}, "b");
const g3 = { a: undefined };
const g4 = g3;
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
//// [staticGenericKeysErrors.classes.mjs]
import { Class as __Class } from "./ts-static-runtime.mjs";
export class C extends __Class {}
//// [ts-static-runtime.mjs]
// The runtime of ts-static. All files of a program share it, so that they recognise each other's values.

// All classes extend this one, also those of the program. So `v instanceof Class` tells their values apart from records.
export class Class {}

// An expected failure. Unlike an error of JavaScript, it has no stack trace.
export class Error extends Class {
    constructor(message) {
        super();
        this.message = message;
    }
}

// An exact number: `digits` times ten to the power of `exponent`. The digits are a whole number that doesn't end in a zero,
// so equal numbers have equal fields.
export class decimal extends Class {
    constructor(digits, exponent) {
        super();
        this.digits = digits;
        this.exponent = exponent;
    }
    // Writes the number as JavaScript does, but with every digit.
    toString() {
        const sign = this.digits.startsWith("-") ? "-" : "";
        const digits = this.digits.slice(sign.length);
        const point = BigInt(digits.length) + this.exponent;
        if (point <= -6n || point > 21n) {
            const fraction = digits.length > 1 ? "." + digits.slice(1) : "";
            return `${sign}${digits[0]}${fraction}e${point > 0n ? "+" : ""}${point - 1n}`;
        }
        const length = Number(point);
        if (length <= 0) return `${sign}0.${"0".repeat(-length)}${digits}`;
        return sign + (length < digits.length ? `${digits.slice(0, length)}.${digits.slice(length)}` : digits.padEnd(length, "0"));
    }
    [Symbol.for("nodejs.util.inspect.custom")](depth, options) {
        return options.stylize(this.toString(), "number");
    }
}

// Compares the contents of two values. A missing property equals `undefined`, and `NaN` equals itself. `parts` has functions that
// compare certain properties or elements, and `rest` compares all others. They don't apply to classes.
export function equal(a, b, parts = {}, rest = (a, b) => equal(a, b)) {
    if (a === b || a !== a && b !== b) return true;
    if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
    const equalPart = (key, x, y) => (Object.hasOwn(parts, key) ? parts[key] : rest)(x, y);
    if (Array.isArray(a) || Array.isArray(b)) {
        return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => equalPart(i, x, b[i]));
    }
    // Some records have no prototype, so it only matters for classes.
    if (a instanceof Class || b instanceof Class) {
        return Object.getPrototypeOf(a) === Object.getPrototypeOf(b) && Object.keys(a).every(key => equal(a[key], b[key]));
    }
    return Object.keys(a).every(key => equalPart(key, a[key], Object.hasOwn(b, key) ? b[key] : undefined)) &&
        Object.keys(b).every(key => b[key] === undefined || Object.hasOwn(a, key));
}

// Compares a value with one whose number was written as a literal, which is compared as a number of the value's type. `exact` is
// the `decimal` if the literal is rounded. If `type` is given, only numbers of this JavaScript type come from literals.
export function equalLiteral(value, literal, exact, type = typeof literal) {
    const isBigInt = typeof literal === "bigint";
    if (typeof literal !== type || !isBigInt && !Number.isFinite(literal)) return equal(value, literal);
    if (value instanceof decimal) return equal(value, exact ?? toDecimal(literal));
    return isBigInt && typeof value === "number" ? value == literal : value === literal;
}

// Converts a `bigint`, a finite number or the text of a number, which can also be written as `+1`, `1.` or `.5`.
export function toDecimal(value) {
    const [, sign, whole, fraction = "", exponent = "0"] = /^\+?(-?)(\d*)(?:\.(\d*))?(?:[eE]([-+]?\d+))?$/.exec(String(value));
    const digits = whole + fraction;
    let start = 0, end = digits.length;
    while (start < end && digits[start] === "0") start++;
    while (end > start && digits[end - 1] === "0") end--;
    if (start === end) return new decimal("0", 0n);
    return new decimal(sign + digits.slice(start, end), BigInt(exponent) + BigInt(whole.length - end));
}

// Returns a number that is less than, equal to or greater than 0, like the order of two `decimal` values. It never writes out the
// digits that an exponent stands for.
export function compare(a, b) {
    const sign = value => value.digits === "0" ? 0 : value.digits.startsWith("-") ? -1 : 1;
    const signOfA = sign(a);
    if (signOfA !== sign(b)) return signOfA - sign(b);
    if (signOfA === 0) return 0;
    const start = signOfA < 0 ? 1 : 0;
    const digitsOfA = a.digits.slice(start), digitsOfB = b.digits.slice(start);
    // The places of the first digits decide, and after that the digits themselves, which are compared from the left as texts.
    const pointOfA = BigInt(digitsOfA.length) + a.exponent, pointOfB = BigInt(digitsOfB.length) + b.exponent;
    if (pointOfA !== pointOfB) return pointOfA < pointOfB ? -signOfA : signOfA;
    return digitsOfA === digitsOfB ? 0 : digitsOfA < digitsOfB ? -signOfA : signOfA;
}

// Splits a text for an array pattern. `parts` has the index of a part for each group of the regular expression, and a function
// that reads the part from its text.
export function splitText(text, pattern, length, parts) {
    const result = new Array(length).fill(undefined);
    const groups = pattern.exec(text);
    parts.forEach(([index, read], i) => {
        const group = groups[i + 1];
        if (group !== undefined) result[index] = read === undefined ? group : read(group);
    });
    return result;
}

// Used if the first of several values can be a text with a `%`, which JavaScript would take as a format.
export const console = {
    log(...values) {
        if (typeof values[0] === "string") values.unshift("%s");
        globalThis.console.log(...values);
    },
};

export const JSON = {
    parse(text) {
        try {
            return globalThis.JSON.parse(text, (key, value, context) => typeof value === "number" ? toDecimal(context.source) : value);
        }
        catch (error) {
            // Everything else is a panic, such as valid JSON that is nested too deeply.
            if (error instanceof SyntaxError) return new Error(error.message);
            throw error;
        }
    },
};

export function toDouble(value) {
    return Number(`${value.digits}e${value.exponent}`);
}

const maximumDigits = 1_000_000n;

// The exponent can be so large that the result wouldn't fit into memory, so its size is checked first.
export function toBigint(value) {
    const sign = value.digits.startsWith("-") ? "-" : "";
    const digits = value.digits.slice(sign.length);
    const length = BigInt(digits.length) + value.exponent;
    if (length > maximumDigits) return new Error(`A bigint can't be made from a number with more than ${maximumDigits} digits`);
    if (length < 0n) return 0n;
    const whole = digits.slice(0, Number(length)).padEnd(Number(length), "0");
    const rounded = BigInt(whole) + (digits[Number(length)] >= "5" ? 1n : 0n);
    return sign ? -rounded : rounded;
}

// Only Node.js has files and arguments. The rest of the runtime also works elsewhere.
export const commandLineArguments = globalThis.process?.argv.slice(2) ?? [];

export function readTextFile(path) {
    let bytes;
    try {
        bytes = process.getBuiltinModule("node:fs").readFileSync(path);
    }
    catch (error) {
        return new Error(error.message);
    }
    try {
        return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    }
    catch {
        return new Error(`'${path}' is not a UTF-8 text file, or it is too large`);
    }
}

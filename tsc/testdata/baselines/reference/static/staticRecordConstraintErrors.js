//// [tests/cases/static/staticRecordConstraintErrors.ts] ////

//// [staticRecordConstraintErrors.ts]
// A type argument satisfies a constraint only if it converts to it. `{}` accepts only records and dictionaries.

const forget = <T extends {}>(v: T): {} => v;
class Point {
    constructor(readonly x: bigint) {}
}

// Inferred type arguments
forget("x");
forget(3);
forget(3.0);
forget(true);
forget(["x"]);
forget([]);
forget(() => 1);
forget(new Point(1));
forget(new Error("a"));
const inferUnion = (v: string | {}) => forget(v);
const fromResult = <T extends {}>(f: () => T): T => f();
fromResult(() => "x");
const create = <T extends {}>(): T[] => [];
const texts: string[] = create();

// Explicit ones
forget<string>("x");
forget<3>(3);
forget<string[]>([]);
forget<() => void>(() => undefined);
forget<Point>(new Point(1));
forget<string | { x: 1 }>("x");
const forgetText = forget<string>;

// Functions that are passed on
["x"].map(forget);
const forText: (v: string) => {} = forget;
const forTexts: <T extends string>(v: T) => {} = forget;
const forAll: <T>(v: T) => {} = forget;

// Programs that gave wrong results
const isPair = <T extends {}>(v: string | [T, 2], w: string | [bigint, 2.0]): boolean => v === w;
const one: bigint = 1;
isPair<bigint>([one, 2], [one, 2.0]);
const isThree = <T extends {}>(v: T | undefined): boolean => v === 3;
isThree(3.0);

// Constraints that contain `{}` or only optional properties
const withSize = <T extends { size?: double }>(v: T): double => v.size ?? 1.0;
withSize(3.0);
withSize("text");
withSize<double>(3.0);
const oneOf = <T extends {} | string>(v: T): T => v;
oneOf(3);
oneOf<bigint[]>([]);
const data = <T extends Data & {}>(v: T): boolean => v === v;
data("x");
data<string>("x");
const inner = <T extends { a: {}; f: () => {} }>(v: T): T => v;
inner({ a: "x", f: () => ({}) });
inner({ a: {}, f: () => "x" });
inner<{ a: {}; f: () => string }>({ a: {}, f: () => "x" });
const list = <T extends {}[]>(v: T): T => v;
list(["x"]);
list<string[]>([]);
const dictionary = <T extends { [key: string]: {} }>(v: T): T => v;
dictionary({ a: 1 });
dictionary<{ [key: string]: string }>({});
const callback = <T extends (x: string) => void>(f: T): T => f;
callback<(x: {}) => void>((x: {}) => undefined);

// Constraints that depend on each other
const second = <U, T extends U>(u: U, t: T): T => t;
second({}, "x");
second<{}, string>({}, "x");

// Type parameters
const a1 = <T extends string>(v: T): {} => forget(v);
const a2 = <T extends string | { x: 1 }>(v: T): {} => forget(v);
const a3 = <T>(v: T): {} => forget(v);
const a4 = <T>(v: T & {}): {} => forget<T & {}>(v);
const a5 = <T>(v: T[]): {} => forget(v);
const a6 = <T extends { a: string }>(v: T): {} => forget<T["a"]>(v.a);
const a7 = <T, K extends keyof T>(k: K): {} => forget(k);
const a8 = <T, U extends T>(v: U): {} => forget(v);

// Type arguments of types, and default ones
type Box<T extends {}> = { v: T };
type B1 = Box<string>;
type B2 = Box<{ a: 1 }[]>;
type B3<T extends string> = Box<T>;
type B4<T> = T extends {} ? Box<T> : 0;
const inBox = <T extends {}>(v: Box<T>): {} => v.v;
inBox({ v: "x" });
type D1<T extends {} = string> = { v: T };
type D2<T extends double = 3> = { v: T };
const byDefault = <T extends {} = string>(v?: T): bigint => 1;

// Values of such a type parameter
const c1 = <T extends {}>(v: T): string => match(v, (s: string) => "text", rest => "record");
const c2 = <T extends {} | string>(v: T) => ({ ...v });
const c3 = <T>(v: T | undefined) => v !== undefined ? { ...v } : {};

// After `??`, a `T` can still be a text.
const orEmpty = <T>(v: T | undefined) => v ?? {};
const d1: {} = orEmpty("x");
const d2 = <T>(v: T | undefined): {} => v ?? {};
d2("x");
const d3 = <T extends string | undefined>(v: T) => v ?? {};
const d4: {} = d3("x");

export {};


//// [staticRecordConstraintErrors.js]
// A type argument satisfies a constraint only if it converts to it. `{}` accepts only records and dictionaries.
import { Error as __Error, equal as __equal } from "./ts-static-runtime.mjs";
import { Point as __Point } from "./staticRecordConstraintErrors.classes.mjs";
const forget = (v) => __convert_1(v);
class Point extends __Point {
    x;
    constructor(x) {
        super();
        this.x = x;
    }
}
// Inferred type arguments
forget("x");
forget(3n);
forget(3.0);
forget(true);
forget(["x"]);
forget([]);
forget(() => 1n);
forget(new Point(1n));
forget(new __Error("a"));
const inferUnion = (v) => forget(v);
const fromResult = (f) => f();
fromResult(() => "x");
const create = () => [];
const texts = create();
// Explicit ones
forget("x");
forget(3n);
forget([]);
forget(() => undefined);
forget(new Point(1n));
forget("x");
const forgetText = forget;
// Functions that are passed on
["x"].map(forget);
const forText = forget;
const forTexts = forget;
const forAll = forget;
// Programs that gave wrong results
const isPair = (v, w) => __equal(v, w);
const one = 1n;
isPair([one, 2n], [one, 2.0]);
const isThree = (v) => v === 3n;
isThree(3.0);
// Constraints that contain `{}` or only optional properties
const withSize = (v) => v.size ?? 1.0;
withSize(3.0);
withSize("text");
withSize(3.0);
const oneOf = (v) => v;
oneOf(3n);
oneOf([]);
const data = (v) => __equal(v, v);
data("x");
data("x");
const inner = (v) => v;
inner({ a: "x", f: () => ({}) });
inner({ a: {}, f: () => "x" });
inner({ a: {}, f: () => "x" });
const list = (v) => v;
list(["x"]);
list([]);
const dictionary = (v) => v;
dictionary({ a: 1n });
dictionary({});
const callback = (f) => f;
callback((x) => undefined);
// Constraints that depend on each other
const second = (u, t) => t;
second({}, "x");
second({}, "x");
// Type parameters
const a1 = (v) => forget(v);
const a2 = (v) => forget(v);
const a3 = (v) => forget(v);
const a4 = (v) => forget(v);
const a5 = (v) => forget(v);
const a6 = (v) => forget(v.a);
const a7 = (k) => forget(k);
const a8 = (v) => forget(v);
const inBox = (v) => __convert_1(v.v);
inBox({ v: "x" });
const byDefault = (v) => 1n;
// Values of such a type parameter
const c1 = (v) => match(v, (s) => "text", rest => "record");
const c2 = (v) => ({ ...v });
const c3 = (v) => v !== undefined ? { ...v } : {};
// After `??`, a `T` can still be a text.
const orEmpty = (v) => v ?? {};
const d1 = orEmpty("x");
const d2 = (v) => v ?? {};
d2("x");
const d3 = (v) => v ?? {};
const d4 = d3("x");
function __convert_1(v) {
    return {};
}
//// [staticRecordConstraintErrors.classes.mjs]
import { Class as __Class } from "./ts-static-runtime.mjs";
export class Point extends __Class {}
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

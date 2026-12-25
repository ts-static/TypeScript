//// [tests/cases/static/staticArgumentMovesErrors.ts] ////

//// [staticArgumentMovesErrors.ts]
// An argument after a spread has to convert to every parameter that it can reach, in the same way.
const greet = (name?: string, age?: bigint): string | undefined => name;
const names: [string?] = [];
const ages: [bigint?] = [1];
const strings: string[] = [];
const bigints: bigint[] = [];
const a1 = greet(...names, ...ages);
const a2 = greet(...names, 1);
const a3 = greet(...strings);
const a4 = greet(...strings, 1);

class Person {
    name: string | undefined;
    constructor(name?: string, age?: bigint) { this.name = name; }
}
const b1 = new Person(...names, 1);
const b2 = new Person(...names, ...ages);

// Rest parameters
const rest = (first?: string, ...others: bigint[]): string | undefined => first;
const c1 = rest(...names, 1);
const c2 = rest(...names, ...bigints);
const all = <T extends (string | bigint | undefined)[]>(...values: T): T => values;
const c3: [string?, bigint?] = all(...names, ...ages);
const c4: string | undefined = all(...names, 1)[0];
const c5: [string | undefined] = all(...names);
const tuple = (...values: [string?, bigint?]): string | undefined => values[0];
const c6 = tuple(...names, ...ages);
const length = (...values: [string | undefined]): bigint => values.length;
const c7 = length(...names);

// A parameter can get no argument.
const both = (first: string | bigint | undefined, second: bigint): bigint => second;
const d1 = both(...names, 1);

// Generic code
const e1 = <X extends [string?]>(x: X) => greet(...x, 1);
const e2 = <X extends string[]>(x: X) => greet(...x);
const e3 = <X extends [string?], T extends bigint>(x: X, t: T) => greet(...x, t);
const e4 = <T>(a: [T?], t: string): T | undefined => ((first?: T, second?: string) => first)(...a, t);

// The conversions differ.
type Point = { x: bigint; y: bigint };
const p: Point = { x: 1, y: 2 };
const points: [Point?] = [];
const parts = (a?: { x: bigint }, b?: { y: bigint }): void => {};
parts(...points, p);
parts(...points, ...points);
const numbers = (a?: bigint, b?: double): void => {};
numbers(...ages, 1);
const f1 = <T extends Point>(t: T): void => parts(...points, t);
f1(p);
type F = () => string;
type G = () => bigint;
const orders = (a?: F | G, b?: G | F): void => {};
const functions: [F?] = [];
orders(...functions, () => 1);
type HasF = { f: (a?: { x: bigint }, b?: { x: bigint }) => void };
const f2 = <T extends HasF>(t: T): void => t.f(...points, p);


//// [staticArgumentMovesErrors.js]
import { Person as __Person } from "./staticArgumentMovesErrors.classes.mjs";
// An argument after a spread has to convert to every parameter that it can reach, in the same way.
const greet = (name, age) => name;
const names = [];
const ages = [1n];
const strings = [];
const bigints = [];
const a1 = greet(...names, ...ages);
const a2 = greet(...names, 1n);
const a3 = greet(...strings);
const a4 = greet(...strings, 1n);
class Person extends __Person {
    name;
    constructor(name, age) { super(); this.name = name; }
}
const b1 = new Person(...names, 1n);
const b2 = new Person(...names, ...ages);
// Rest parameters
const rest = (first, ...others) => first;
const c1 = rest(...names, 1n);
const c2 = rest(...names, ...bigints);
const all = (...values) => values;
const c3 = all(...names, ...ages);
const c4 = all(...names, 1n)[0];
const c5 = all(...names);
const tuple = (...values) => values[0];
const c6 = tuple(...names, ...ages);
const length = (...values) => BigInt(values.length);
const c7 = length(...names);
// A parameter can get no argument.
const both = (first, second) => second;
const d1 = both(...names, 1n);
// Generic code
const e1 = () => { };
const e2 = (x) => greet(...x);
const e3 = () => { };
const e4 = (a, t) => ((first, second) => first)(...a, t);
const p = { x: 1n, y: 2n };
const points = [];
const parts = (a, b) => { };
parts(...__convert_1(points), p);
parts(...__convert_3(points), ...points);
const numbers = (a, b) => { };
numbers(...ages, 1n);
const f1 = (t) => parts(...__convert_4(points), t);
f1(p);
const orders = (a, b) => { };
const functions = [];
orders(...__convert_5(functions), () => 1n);
const f2 = (t) => __convert_6(t.f(...points, p));
function __convert_1(v) {
    return v.map((e, i) => i === 0 ? __convert_2(e) : e);
}
function __convert_2(v) {
    return { x: v.x };
}
function __convert_3(v) {
    return v.map((e, i) => i === 0 ? __convert_2(e) : e);
}
function __convert_4(v) {
    return v.map((e, i) => i === 0 ? __convert_2(e) : e);
}
function __convert_5(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 0) : e);
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_6(v) {
}
//// [staticArgumentMovesErrors.classes.mjs]
import { Class as __Class } from "./ts-static-runtime.mjs";
export class Person extends __Class {}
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

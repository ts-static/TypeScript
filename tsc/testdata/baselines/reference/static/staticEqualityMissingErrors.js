//// [tests/cases/static/staticEqualityMissingErrors.ts] ////

//// [staticEqualityMissingErrors.ts]
// These values can be equal, because `k` can be missing and the lists can be empty. So `===` would show whether both contain the
// same function.
type Text = string;
type Run = () => double;
const a = (p: Text | [{ k?: double; run: Run }, 2], q: Text | [{ run: Run }, 2]): boolean => p === q;
const b = (p: Text | { list: string[]; run: Run }, q: Text | { list: boolean[]; run: Run }): boolean => p === q;
const c = <T>(p: Text | [{ k: undefined; v: T }], q: Text | [{ v: T }]): boolean => p === q;

// These are never equal, so the function doesn't matter.
const d = (p: Text | { kind: "a"; run: Run }, q: Text | { kind: "b"; run: Run }): boolean => p === q;
const e = (p: Text | [{ k: double; run: Run }], q: Text | [{ run: Run }]): boolean => p === q;
const f = (p: { k: double; run: Run }, q: { run: Run }): boolean => p === q;

// Both sides can have a function at the same place, also if one of them is a dictionary.
const g = (p: { k?: double; run?: Run }, q: { run?: Run }): boolean => p === q;
const h = (p: { [key: string]: Run }, q: { run?: Run; stop: Run }): boolean => p === q;
const i = (p: { [key: string]: Run | string }, q: { k: string; run?: Run }): boolean => p === q;
const j = <T>(p: { k?: double; v?: T }, q: { [key: string]: T }): boolean => p === q;

// The known key of the dictionary always has a value, and so does the property that the keys of the dictionary don't match.
const k = (p: { a: string; [key: string]: string }, q: { b?: string }): boolean => p === q;
const l = (p: { [key: `data-${string}`]: string }, q: { id: string }): boolean => p === q;

// The constraint rules out `undefined`.
const m = <T extends Data & { x: double }>(p: { k: string; v: T }, q: { k: string }): boolean => p === q;
const n = <T extends string>(p: { k: string; v: T }, q: { k: string }): boolean => p === q;

// Two lists or dictionaries whose elements are never equal are only equal if both are empty.
const o = (p: { k?: double; list: string[] }, q: { list: boolean[] }): boolean => p === q;
const p = (p: { [key: string]: string }, q: { [key: string]: double }): boolean => p === q;


//// [staticEqualityMissingErrors.js]
import { equal as __equal } from "./ts-static-runtime.mjs";
const a = (p, q) => __equal(p, q);
const b = (p, q) => __equal(p, q);
const c = (p, q) => __equal(p, q);
// These are never equal, so the function doesn't matter.
const d = (p, q) => __equal(p, q);
const e = (p, q) => __equal(p, q);
const f = (p, q) => __equal(p, q);
// Both sides can have a function at the same place, also if one of them is a dictionary.
const g = (p, q) => __equal(p, q);
const h = (p, q) => __equal(p, q);
const i = (p, q) => __equal(p, q);
const j = (p, q) => __equal(p, q);
// The known key of the dictionary always has a value, and so does the property that the keys of the dictionary don't match.
const k = (p, q) => __equal(p, q);
const l = (p, q) => __equal(p, q);
// The constraint rules out `undefined`.
const m = (p, q) => __equal(p, q);
const n = (p, q) => __equal(p, q);
// Two lists or dictionaries whose elements are never equal are only equal if both are empty.
const o = (p, q) => __equal(p, q);
const p = (p, q) => __equal(p, q);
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

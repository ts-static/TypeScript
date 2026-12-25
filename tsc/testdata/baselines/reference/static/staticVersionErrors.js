//// [tests/cases/static/staticVersionErrors.ts] ////

//// [staticVersionErrors.ts]
// The program is only wrong where a function would need a version that can't be known.

const show = <T>(v: T): string => match(v, (s: string) => s, (f: () => string) => f(), rest => "other");
const once = <T>(v: T): string => match(v, (s: string) => s, rest => "other");

// Stored or passed while still generic.
const tools: { show: <T>(v: T) => string; once: <T>(v: T) => string } = { show, once };
const list = [show];
const alias = show;
const aliasOnce = once;
const use = (f: <T>(v: T) => string): string => f("s");
console.log(use(show), use(once));
const annotated: <T>(v: T) => string = v => match(v, (f: () => string) => f(), rest => "other");
const inRecord = { show: <T>(v: T): string => match(v, (f: () => string) => f(), rest => "other") };
const returned = () => <T>(v: T): string => match(v, (f: () => string) => f(), rest => "other");
const through = <T>(v: T) => { const inner = <U>(w: U): string => match(w, (t: T) => "T", rest => "rest"); return inner; };
const known = <T>(v: T) => (w: string): string => match(w, (t: T) => "T", rest => "rest");
console.log(known("s")("s"), known(1.5)("s"));

// Every call tests a deeper type.
const count = <T>(j: Json, n: bigint): bigint => match(j, (x: T) => n, rest => count<{ inner: T }>(rest, n + 1));
console.log(count<string>("s", 0));
const even = <T>(j: Json): string => match(j, (x: T) => "even", rest => odd<T[]>(rest));
const odd = <T>(j: Json): string => match(j, (x: T) => "odd", rest => even<{ inner: T }>(rest));

// This ends, because the types change places.
const change = <T, U>(j: Json, n: bigint): bigint => n === 0 ? 0 : match(j, (x: T) => n, rest => change<U, T>(rest, n - 1));
console.log(change<string, null>(null, 5));

// A stored generic function doesn't give its result new labels.
type G = () => double;
const g: G = () => 1.5;
const orF = <T>(v: T): T | (() => string) => v;
const box = { orF };
const labelled = box.orF(g);

// The type argument can declare `y` with another type.
const optional = <T extends { x: 1 }>(v: T): { x: 1; y?: string } => v;

// There is no test for some type arguments. The error is at the call that gives them.
const isT = <T>(v: string, w: T): string => match(v, (t: T) => "T", rest => "rest");
const calls = <T>(v: T): string => isT("s", v);
console.log(isT<`a${string}`>("s", "a"), isT("s", "a"), calls<`b${string}`>("b"), calls("b"));

export {};


//// [staticVersionErrors.js]
// The program is only wrong where a function would need a version that can't be known.
import { console as __console } from "./ts-static-runtime.mjs";
const show = (v) => match(v, (s) => s, (f) => f(), rest => "other");
const once = (v) => typeof v === "string" ? ((s) => s)(v) : (rest => "other")(v);
// Stored or passed while still generic.
const tools = { show, once };
const list = [show];
const alias = show;
const aliasOnce = once;
const use = (f) => f("s");
__console.log(use(show), use(once));
const annotated = v => match(v, (f) => f(), rest => "other");
const inRecord = { show: (v) => match(v, (f) => f(), rest => "other") };
const returned = () => (v) => match(v, (f) => f(), rest => "other");
const through = () => { };
const known = (v) => (w) => ((t) => "T")(w);
const known_1 = (v) => (w) => (rest => "rest")(w);
__console.log(known("s")("s"), known_1(1.5)("s"));
// Every call tests a deeper type.
const count = (j, n) => match(j, (x) => n, rest => count(rest, n + 1n));
console.log(count("s", 0n));
const even = () => { };
const odd = () => { };
// This ends, because the types change places.
const change = (j, n) => n === 0n ? 0n : typeof j === "string" ? ((x) => n)(j) : (rest => change_1(rest, n - 1n))(j);
const change_1 = (j, n) => n === 0n ? 0n : j === null ? ((x) => n)(j) : (rest => change(rest, n - 1n))(j);
console.log(change(null, 5n));
const g = () => 1.5;
const orF = (v) => v;
const box = { orF };
const labelled = box.orF(g);
// The type argument can declare `y` with another type.
const optional = (v) => v;
// There is no test for some type arguments. The error is at the call that gives them.
const isT = (v, w) => /^a[^]*$/.test(v) ? ((t) => "T")(v) : (rest => "rest")(v);
const isT_1 = (v, w) => ((t) => "T")(v);
const isT_2 = (v, w) => /^b[^]*$/.test(v) ? ((t) => "T")(v) : (rest => "rest")(v);
const calls = (v) => isT_2("s", v);
const calls_1 = (v) => isT_1("s", v);
__console.log(isT("s", "a"), isT_1("s", "a"), calls("b"), calls_1("b"));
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

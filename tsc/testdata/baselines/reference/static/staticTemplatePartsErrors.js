//// [tests/cases/static/staticTemplatePartsErrors.ts] ////

//// [staticTemplatePartsErrors.ts]
type Address = `${string}:${bigint}`;
type Size = `${double}${"px" | "%"}`;

// Parts that no member has.
const three = ([host, port, more]: Address) => more;
const literal = ([a]: "auto") => a;
const none = ([a]: "auto" | "none") => a;
const nested = ([[n, unit, more]]: `${Size}!`) => more;
const single = ([a, b]: `${"fixed"}-${string}`) => b;
const defaulted = ([host, port, more = "x"]: Address) => more;

// Any string.
const letters = (text: string) => {
    const [a, b] = text;
    return a;
};
const union = ([a]: string | Address) => a;
const empty = ([]: string) => 1;
const inRecord = ({ text: [a] }: { text: string }) => a;
const list = (texts: string[]) => texts.map(([a]) => a);
const written = `${1}:${2}`;
const [x] = written;

// Texts that depend on a type parameter.
const generic = <T extends Address>(t: T) => {
    const [a] = t;
    return a;
};
const partly = <T extends string>([a]: `${T}:${bigint}`) => a;

// Undefined, and the types of parts.
const missing = ([a]: Address | undefined) => a;
const types = ([size, unit]: "auto" | Size) => {
    const a: double = size;
    const b: "px" | "%" = unit;
    const [c, d]: Address = "a:1";
    const e: bigint = c;
};
const initial = () => {
    const [n, text]: `${double}px` | `${double} ${string}` = "5px";
    const all: string = text;
};

// The same text whole and in parts.
const whole = ({ from, from: [host] }: { from: Address }) => host;

// `infer`
type Split<T> = T extends `${infer N extends bigint}${infer R}` ? [N, R] : never;
const split: Split<"12a"> = [1, "2a"];

export {};


//// [staticTemplatePartsErrors.js]
import { splitText as __splitText } from "./ts-static-runtime.mjs";
// Parts that no member has.
const three = (p_1) => {
    const [host, port, more] = __convert_1(p_1);
    return more;
};
const literal = (p_2) => {
    const [a] = __convert_2(p_2);
    return a;
};
const none = (p_3) => {
    const [a] = __convert_3(p_3);
    return a;
};
const nested = (p_4) => {
    const [[n, unit, more]] = __convert_4(p_4);
    return more;
};
const single = (p_5) => {
    const [a, b] = __convert_6(p_5);
    return b;
};
const defaulted = (p_6) => {
    const [host, port, more = "x"] = __convert_7(p_6);
    return more;
};
// Any string.
const letters = (text) => {
    const [a, b] = text;
    return a;
};
const union = ([a]) => a;
const empty = ([]) => 1n;
const inRecord = ({ text: [a] }) => a;
const list = (texts) => texts.map(([a]) => a);
const written = `${1n}:${2n}`;
const [x] = __convert_8(written);
// Texts that depend on a type parameter.
const generic = (t) => {
    const [a] = t;
    return a;
};
const partly = ([a]) => a;
// Undefined, and the types of parts.
const missing = (p_7) => {
    const [a] = __convert_9(p_7);
    return a;
};
const types = (p_8) => {
    const [size, unit] = __convert_11(p_8);
    const a = size;
    const b = unit;
    const [c, d] = __convert_10("a:1");
    const e = c;
};
const initial = () => {
    const [n, text] = __convert_12("5px");
    const all = text;
};
// The same text whole and in parts.
const whole = ({ from, from: [host] }) => host;
const split = [1n, "2a"];
function __convert_1(v) {
    return __splitText(v, /^([^]*?):([+-]?\d+)$/, 2, [[0], [1, BigInt]]);
}
function __convert_2(v) {
    return __splitText(v, /^auto$/, 0, []);
}
function __convert_3(v) {
    return __splitText(v, /^(?:auto|none)$/, 0, []);
}
function __convert_4(v) {
    return __splitText(v, /^((?:[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)(?:px|%))!$/, 1, [[0, __convert_5]]);
}
function __convert_5(v) {
    return __splitText(v, /^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)(px|%)$/, 2, [[0, Number], [1]]);
}
function __convert_6(v) {
    return __splitText(v, /^fixed-([^]*?)$/, 1, [[0]]);
}
function __convert_7(v) {
    return __splitText(v, /^([^]*?):([+-]?\d+)$/, 2, [[0], [1, BigInt]]);
}
function __convert_8(v) {
    return __splitText(v, /^1:2$/, 0, []);
}
function __convert_9(v) {
    return typeof v === "string" ? __splitText(v, /^([^]*?):([+-]?\d+)$/, 2, [[0], [1, BigInt]]) : v;
}
function __convert_10(v) {
    return __splitText(v, /^([^]*?):([+-]?\d+)$/, 2, [[0], [1, BigInt]]);
}
function __convert_11(v) {
    return __splitText(v, /^(?:auto|([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)(px|%))$/, 2, [[0, Number], [1]]);
}
function __convert_12(v) {
    return __splitText(v, /^(?:([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)px|([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity) ([^]*?))$/, 2, [[0, Number], [0, Number], [1]]);
}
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

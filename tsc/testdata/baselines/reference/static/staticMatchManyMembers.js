//// [tests/cases/static/staticMatchManyMembers.ts] ////

//// [staticMatchManyMembers.ts]
// In generic code, every member of a handler's type rules out more values of T. There is no limit of ten.

type Letter = "a" | "b" | "c" | "d" | "e" | "f" | "g" | "h" | "i" | "j" | "k" | "l";

const inOneHandler = <T>(v: T) => match(v, (l: Letter) => "letter", (o: { x: string }) => o.x, rest => "rest");
console.log(inOneHandler("l"), inOneHandler({ x: "record" }), inOneHandler("m"), inOneHandler(null));

const inManyHandlers = <T>(v: T) =>
    match(
        v,
        (l: "a") => 1,
        (l: "b") => 2,
        (l: "c") => 3,
        (l: "d") => 4,
        (l: "e") => 5,
        (l: "f") => 6,
        (l: "g") => 7,
        (l: "h") => 8,
        (l: "i") => 9,
        (l: "j") => 10,
        (l: "k") => 11,
        (o: { x: string }) => 12,
        rest => 13,
    );
console.log(inManyHandlers("a"), inManyHandlers("k"), inManyHandlers({ x: "" }), inManyHandlers("l"));

// Found by model 7.
type Json = string | double | null | Json[] | { [key: string]: Json };
const dictionary = <T>(v: T) =>
    match(v, (a: bigint | { y: string } | boolean) => 1, (a: { z: "a" } | Json | true[]) => 2, (a: { [key: string]: {} }) => 3, rest => 4);
console.log(dictionary({ y: "" }), dictionary({ x: "" }), dictionary({ x: { x: true } }), dictionary({ x: true }));

// What is left is still a T, and what its constraint leaves.
const restIsT = <T>(v: T, other: T): T => match(v, (l: Letter) => other, rest => rest);
console.log(restIsT<string>("a", "other"), restIsT<string>("m", "other"));
const restOfConstraint = <T extends Letter | { x: string }>(v: T): string => match(v, (l: Letter) => l, rest => rest.x);
console.log(restOfConstraint("l"), restOfConstraint({ x: "record" }));

export {};


//// [staticMatchManyMembers.js]
// In generic code, every member of a handler's type rules out more values of T. There is no limit of ten.
import { Class as __Class, console as __console } from "./ts-static-runtime.mjs";
const inOneHandler = (v) => v === "a" || v === "b" || v === "c" || v === "d" || v === "e" || v === "f" || v === "g" || v === "h" || v === "i" || v === "j" || v === "k" || v === "l" ? ((l) => "letter")(v) : typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof __Class) && typeof v.x === "string" ? ((o) => o.x)(__convert_1(v)) : (rest => "rest")(v);
__console.log(inOneHandler("l"), inOneHandler({ x: "record" }), inOneHandler("m"), inOneHandler(null));
const inManyHandlers = (v) => v === "a" ? ((l) => 1n)(v) : v === "b" ? ((l) => 2n)(v) : v === "c" ? ((l) => 3n)(v) : v === "d" ? ((l) => 4n)(v) : v === "e" ? ((l) => 5n)(v) : v === "f" ? ((l) => 6n)(v) : v === "g" ? ((l) => 7n)(v) : v === "h" ? ((l) => 8n)(v) : v === "i" ? ((l) => 9n)(v) : v === "j" ? ((l) => 10n)(v) : v === "k" ? ((l) => 11n)(v) : typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof __Class) && typeof v.x === "string" ? ((o) => 12n)(__convert_2(v)) : (rest => 13n)(v);
console.log(inManyHandlers("a"), inManyHandlers("k"), inManyHandlers({ x: "" }), inManyHandlers("l"));
const dictionary = (v) => typeof v === "boolean" || typeof v === "bigint" || (typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof __Class) && typeof v.y === "string") ? ((a) => 1n)(__convert_3(v)) : v === null || typeof v === "string" || typeof v === "number" || (typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof __Class) && v.z === "a") || __fits_1(v) || __fits_2(v) || (Array.isArray(v) && v.every(e => e === true)) ? ((a) => 2n)(__convert_5(v)) : typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof __Class) && Object.entries(v).every(([k, e]) => e === void 0 || (typeof e === "object" && e !== null && !Array.isArray(e) && !(e instanceof __Class))) ? ((a) => 3n)(__convert_10(v)) : (rest => 4n)(v);
console.log(dictionary({ y: "" }), dictionary({ x: "" }), dictionary({ x: { x: true } }), dictionary({ x: true }));
// What is left is still a T, and what its constraint leaves.
const restIsT = (v, other) => v === "a" || v === "b" || v === "c" || v === "d" || v === "e" || v === "f" || v === "g" || v === "h" || v === "i" || v === "j" || v === "k" || v === "l" ? ((l) => other)(v) : (rest => rest)(v);
__console.log(restIsT("a", "other"), restIsT("m", "other"));
const restOfConstraint = (v) => v === "a" || v === "b" || v === "c" || v === "d" || v === "e" || v === "f" || v === "g" || v === "h" || v === "i" || v === "j" || v === "k" || v === "l" ? ((l) => l)(v) : (rest => rest.x)(v);
__console.log(restOfConstraint("l"), restOfConstraint({ x: "record" }));
function __convert_1(v) {
    return { x: v.x };
}
function __convert_2(v) {
    return { x: v.x };
}
function __convert_3(v) {
    return v === false ? v : v === true ? v : typeof v === "bigint" ? v : __convert_4(v);
}
function __convert_4(v) {
    return { y: v.y };
}
function __convert_5(v) {
    return v === null ? v : typeof v === "string" ? v : typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof __Class) && v.z === "a" ? __convert_9(v) : typeof v === "number" ? v : __fits_1(v) ? __convert_8(v) : __fits_2(v) ? __convert_6(v) : v;
}
function __convert_6(v) {
    return Object.fromEntries(Object.entries(v).filter(([k, e]) => e !== void 0).map(([k, e]) => [k, __convert_7(e)]));
}
function __convert_7(v) {
    return v === null ? v : typeof v === "string" ? v : typeof v === "number" ? v : __fits_1(v) ? __convert_8(v) : __convert_6(v);
}
function __convert_8(v) {
    return v.map(__convert_7);
}
function __fits_1(v) {
    return Array.isArray(v) && v.every(e => e === null || typeof e === "string" || typeof e === "number" || __fits_1(e) || __fits_2(e));
}
function __fits_2(v) {
    return typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof __Class) && Object.entries(v).every(([k, e]) => e === void 0 || e === null || typeof e === "string" || typeof e === "number" || (Array.isArray(e) && e.every(e => e === null || typeof e === "string" || typeof e === "number" || __fits_1(e) || __fits_2(e))) || __fits_3(e));
}
function __fits_3(v) {
    return typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof __Class) && Object.entries(v).every(([k, e]) => e === void 0 || e === null || typeof e === "string" || typeof e === "number" || (Array.isArray(e) && e.every(e => e === null || typeof e === "string" || typeof e === "number" || __fits_1(e) || __fits_2(e))) || __fits_3(e));
}
function __convert_9(v) {
    return { z: v.z };
}
function __convert_10(v) {
    return Object.fromEntries(Object.entries(v).filter(([k, e]) => e !== void 0).map(([k, e]) => [k, __convert_11(e)]));
}
function __convert_11(v) {
    return {};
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

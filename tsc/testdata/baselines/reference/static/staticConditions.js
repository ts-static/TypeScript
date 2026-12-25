//// [tests/cases/static/staticConditions.ts] ////

//// [staticConditions.ts]
// Conditions, and the operands of `!`, `&&` and `||`, are `boolean`.
const yes = (name: string): boolean => { console.log("asked", name); return true; };
const no = (name: string): boolean => { console.log("asked", name); return false; };

// The right operand is skipped if the left one decides the result.
console.log(yes("a") && yes("b"), yes("a") && no("b"), no("a") && yes("skipped"));
console.log(yes("a") || yes("skipped"), no("a") || yes("b"), no("a") || no("b"));
console.log(!yes("a"), !no("a"), !(no("a") || yes("b")) || yes("c"));

// `if` and `?:`
const word = (b: boolean): string => {
    if (b) return "true";
    return "false";
};
console.log(word(true), word(false), true ? "yes" : "no", (2 > 1) ? "larger" : "not larger");

// Comparisons narrow in both operands.
const isLong = (s: string | undefined): boolean => s !== undefined && s.length > 3;
const isShort = (s: string | undefined): boolean => s === undefined || s.length <= 3;
const longer = (a: string | undefined, b: string | undefined): string => {
    if (a === undefined || b === undefined) return "missing";
    return a.length > b.length ? a : b;
};
const both = (a: string | undefined, b: string | undefined): string => !(a !== undefined && b !== undefined) ? "missing" : a + b;
console.log(isLong(undefined), isLong("abc"), isLong("abcd"), isShort(undefined), isShort("abc"), isShort("abcd"));
console.log(longer("abc", "ab"), longer("abc", undefined), both("a", "b"), both(undefined, "b"));

// A property that is a `boolean` tells members apart.
type Result = { ok: true; value: string } | { ok: false; reason: string };
const unwrap = (r: Result): string => r.ok ? r.value : r.reason;
const isEmpty = (r: Result): boolean => r.ok && r.value === "";
const hasReason = (r: Result): boolean => !r.ok && r.reason !== "";
console.log(unwrap({ ok: true, value: "v" }), unwrap({ ok: false, reason: "r" }));
console.log(isEmpty({ ok: true, value: "" }), isEmpty({ ok: false, reason: "" }), hasReason({ ok: false, reason: "r" }));

// Literal types, type parameters, generic calls, `match` and `??`.
const always: true = true;
const literal = (t: true, f: false): (string | boolean)[] => [t ? "t" : "f", f ? "t" : "f", !t, !f, t && f, t || f];
const generic = <T extends boolean>(t: T, b: boolean): (string | boolean)[] => [t ? "t" : "f", !t, t && b, b && t, t || b, b || t];
const same = <T>(v: T): T => v;
const isText = (v: string | bigint): bigint => match(v, (s: string) => true, rest => false) ? 1 : 2;
const orFalse = (v?: boolean): bigint => v ?? false ? 1 : 2;
console.log(always && word(always) === "true", literal(true, false));
console.log(generic(true, false), generic(false, true), generic<false>(false, false));
console.log(same(true) && !same(false), isText("s"), isText(1), orFalse(), orFalse(true));

// With literals on both sides, the result keeps its type.
const and: false = same<true>(true) && same<false>(false);
const andGeneric = <T extends boolean>(t: T, u: true): boolean => t && u;
const orGeneric = <T extends boolean, U extends boolean>(t: T, u: U): T | U => t || u;
console.log(and, andGeneric(false, true), andGeneric(true, true), orGeneric(false, true), orGeneric<false, false>(false, false));

// Predicates of the library.
console.log([1, 2, 3].filter(n => n > 1 && !(n > 2)));


//// [staticConditions.js]
import { console as __console } from "./ts-static-runtime.mjs";
// Conditions, and the operands of `!`, `&&` and `||`, are `boolean`.
const yes = (name) => { console.log("asked", name); return true; };
const no = (name) => { console.log("asked", name); return false; };
// The right operand is skipped if the left one decides the result.
console.log(yes("a") && yes("b"), yes("a") && no("b"), no("a") && yes("skipped"));
console.log(yes("a") || yes("skipped"), no("a") || yes("b"), no("a") || no("b"));
console.log(!yes("a"), !no("a"), !(no("a") || yes("b")) || yes("c"));
// `if` and `?:`
const word = (b) => {
    if (b)
        return "true";
    return "false";
};
__console.log(word(true), word(false), true ? "yes" : "no", (2n > 1n) ? "larger" : "not larger");
// Comparisons narrow in both operands.
const isLong = (s) => s !== undefined && BigInt(s.length) > 3n;
const isShort = (s) => s === undefined || BigInt(s.length) <= 3n;
const longer = (a, b) => {
    if (a === undefined || b === undefined)
        return "missing";
    return BigInt(a.length) > BigInt(b.length) ? a : b;
};
const both = (a, b) => !(a !== undefined && b !== undefined) ? "missing" : a + b;
console.log(isLong(undefined), isLong("abc"), isLong("abcd"), isShort(undefined), isShort("abc"), isShort("abcd"));
__console.log(longer("abc", "ab"), longer("abc", undefined), both("a", "b"), both(undefined, "b"));
const unwrap = (r) => r.ok ? r.value : r.reason;
const isEmpty = (r) => r.ok && r.value === "";
const hasReason = (r) => !r.ok && r.reason !== "";
__console.log(unwrap({ ok: true, value: "v" }), unwrap({ ok: false, reason: "r" }));
console.log(isEmpty({ ok: true, value: "" }), isEmpty({ ok: false, reason: "" }), hasReason({ ok: false, reason: "r" }));
// Literal types, type parameters, generic calls, `match` and `??`.
const always = true;
const literal = (t, f) => [t ? "t" : "f", f ? "t" : "f", !t, !f, t && f, t || f];
const generic = (t, b) => [t ? "t" : "f", !t, t && b, b && t, t || b, b || t];
const same = (v) => v;
const isText = (v) => (typeof v === "string" ? ((s) => true)(v) : (rest => false)(v)) ? 1n : 2n;
const orFalse = (v) => v ?? false ? 1n : 2n;
console.log(always && word(always) === "true", literal(true, false));
console.log(generic(true, false), generic(false, true), generic(false, false));
console.log(same(true) && !same(false), isText("s"), isText(1n), orFalse(), orFalse(true));
// With literals on both sides, the result keeps its type.
const and = same(true) && same(false);
const andGeneric = (t, u) => t && u;
const orGeneric = (t, u) => t || u;
console.log(and, andGeneric(false, true), andGeneric(true, true), orGeneric(false, true), orGeneric(false, false));
// Predicates of the library.
console.log([1n, 2n, 3n].filter(n => n > 1n && !(n > 2n)));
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

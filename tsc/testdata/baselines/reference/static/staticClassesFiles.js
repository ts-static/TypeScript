//// [tests/cases/static/staticClassesFiles.ts] ////

//// [email.ts]
import { show } from "./show.js";
export class Email { constructor(public text: string) {} }
class Internal { constructor(public text: string) {} }
export const internal = new Internal("internal");
export const isEmail = <T>(v: T): boolean => match(v, (e: Email) => true, _ => false);
export const isInternal = <T extends string | Internal>(v: T, f: () => T): string => match(f(), (e: Internal) => new Internal("i").text + e.text, _ => "other");
// The two files need each other.
export const shown = show(new Email("shown"));

//// [email.ts]
export class Email { constructor(public text: string) {} }

//// [show.ts]
import type { Email } from "./email.js";
export function show(v: Email | string): string { return match(v, (e: Email) => `email ${e.text}`, s => s); }

//// [main.ts]
import { Email, internal, isEmail, isInternal, shown } from "./email.js";
import { Email as Other } from "./other/email.js";
import { show } from "./show.js";

const which = (v: Email | Other | { text: string }) => match(v,
    (e: Email) => `first ${e.text}`,
    (e: Other) => `second ${e.text}`,
    r => `record ${r.text}`);
console.log(which(new Email("a")), which(new Other("b")), which({ text: "c" }));
console.log(isEmail(new Email("a")), isEmail(new Other("b")), isEmail({ text: "c" }));
console.log(show(new Email("d")), show("e"), shown);
console.log(match(internal, ({ text }) => text), isInternal("a", () => "b"), isInternal(internal, () => internal));
const maybe = (v: string | typeof internal) => match(v, (s: string) => s, i => i.text);
const inferred = (v: { text: string } | typeof internal) => match(v, (i: typeof internal) => "internal", _ => "record");
console.log(maybe(internal), inferred(internal), inferred({ text: "r" }));


//// [show.js]
import { Email as __Email } from "./email.classes.mjs";
export function show(v) { return v instanceof __Email ? ((e) => `email ${e.text}`)(v) : (s => s)(v); }
//// [email.js]
import { Email as __Email, Internal as __Internal } from "./email.classes.mjs";
import { show } from "./show.js";
export class Email extends __Email {
    text;
    constructor(text) {
        super();
        this.text = text;
    }
}
class Internal extends __Internal {
    text;
    constructor(text) {
        super();
        this.text = text;
    }
}
export const internal = new Internal("internal");
export const isEmail = (v) => v instanceof __Email ? ((e) => true)(v) : (_ => false)(v);
export const isInternal = (v, f) => (v_1 => v_1 instanceof __Internal ? ((e) => new Internal("i").text + e.text)(v_1) : (_ => "other")(v_1))(f());
// The two files need each other.
export const shown = show(new Email("shown"));
//// [email.js]
import { Email as __Email } from "./email.classes.mjs";
export class Email extends __Email {
    text;
    constructor(text) {
        super();
        this.text = text;
    }
}
//// [main.js]
import { console as __console } from "./ts-static-runtime.mjs";
import { Email as __Email } from "./other/email.classes.mjs";
import { Email as __Email_1, Internal as __Internal } from "./email.classes.mjs";
import { Email, internal, isEmail, isInternal, shown } from "./email.js";
import { Email as Other } from "./other/email.js";
import { show } from "./show.js";
const which = (v) => v instanceof __Email_1 ? ((e) => `first ${e.text}`)(v) : v instanceof __Email ? ((e) => `second ${e.text}`)(v) : (r => `record ${r.text}`)(v);
__console.log(which(new Email("a")), which(new Other("b")), which({ text: "c" }));
console.log(isEmail(new Email("a")), isEmail(new Other("b")), isEmail({ text: "c" }));
__console.log(show(new Email("d")), show("e"), shown);
__console.log((({ text }) => text)(internal), isInternal("a", () => "b"), isInternal(internal, () => internal));
const maybe = (v) => typeof v === "string" ? ((s) => s)(v) : (i => i.text)(v);
const inferred = (v) => v instanceof __Internal ? ((i) => "internal")(v) : (_ => "record")(v);
__console.log(maybe(internal), inferred(internal), inferred({ text: "r" }));
//// [email.classes.mjs]
import { Class as __Class } from "./ts-static-runtime.mjs";
export class Email extends __Class {}
export class Internal extends __Class {}
//// [email.classes.mjs]
import { Class as __Class } from "../ts-static-runtime.mjs";
export class Email extends __Class {}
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

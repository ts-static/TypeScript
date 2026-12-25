//// [tests/cases/static/staticDecimalErrors.ts] ////

//// [staticDecimalErrors.ts]
// A `decimal` is a nominal type. Only literals convert to it, and it converts to nothing else.

const d: decimal = 3;
const n = (v: bigint): decimal => v;
const x = (v: double): decimal => v;
const s: decimal = "3";
const widened = { x: 3, y: 1.5 };
const fromWidened: { x: decimal } = widened;
const fromWidenedDouble: { y: decimal } = widened;
const infinity: decimal = 1.0 / 0.0;

const toDouble: double = d;
const toBigint: bigint = d;
const toLiteral: 3 = d;
const toString: string = d;
const toRecord: { digits: string } = d;
const toEmpty: {} = d;
const toOptional: { x?: double } = d;
const toDictionary: { [key: string]: string } = d;
const toError: Error = d;
const fromRecord: decimal = { digits: "3", exponent: 0 };
const fromEmpty: decimal = {};
const fromError: decimal = new Error("a");
const spread = { ...d };
const { ...rest } = d;

// No arithmetic yet.
d + d;
d * 2;
d + 1.5;
-d;
+d;
~d;
const generic = <T extends decimal>(v: T) => -v;

// Never equal.
d === "3";
const compareDouble = (a: decimal, b: double) => a === b;

// The class.
new decimal();
decimal("3");
decimal.parse;
d.digits;
class Special extends decimal {}

// A later member that would become an earlier one.
type U1 = decimal | 3;
type U2 = decimal | 1.5;
type U3 = 3 | 1.5 | decimal | double | bigint;
type U4 = { x: decimal } | { x: 3 };
type U5 = { x: 3 } | { x: decimal };

// The value of a literal is a `bigint` or a `double`, and the value of a `decimal` is neither.
match(3, (_: decimal) => 1, rest => 2);
match(1.5, (_: decimal) => 1, rest => 2);
match(d, (_: 3) => 1, rest => 2);
match(d, (_: double) => 1, rest => 2);
match(d, (_: bigint) => 1, rest => 2);
const inRecord = (v: { x: 3 }) => match(v, (_: { x: decimal }) => 1, rest => 2);

// A type argument is used as it is.
const same = <T extends decimal>(v: T): T => v;
same<3>(3);
same<1.5>(1.5);
const inside = <T extends { x: decimal }>(v: T): decimal => v.x;
inside<{ x: 3 }>({ x: 3 });

// A program can use the name.
const shadow = () => { type decimal = string; const v: decimal = "a"; return v; };

// Private fields can't be read by a pattern either.
const { digits } = d;
const byPattern = ({ digits }: decimal) => digits;
match(d, ({ digits }: decimal) => digits);
match(d, ({ digits }) => digits);


//// [staticDecimalErrors.js]
// A `decimal` is a nominal type. Only literals convert to it, and it converts to nothing else.
import { Error as __Error, decimal as __decimal, toDecimal as __toDecimal } from "./ts-static-runtime.mjs";
const d = __toDecimal(3n);
const n = (v) => v;
const x = (v) => v;
const s = "3";
const widened = { x: 3n, y: 1.5 };
const fromWidened = widened;
const fromWidenedDouble = widened;
const infinity = 1.0 / 0.0;
const toDouble = d;
const toBigint = d;
const toLiteral = d;
const toString = d;
const toRecord = d;
const toEmpty = d;
const toOptional = d;
const toDictionary = d;
const toError = d;
const fromRecord = { digits: "3", exponent: 0n };
const fromEmpty = {};
const fromError = new __Error("a");
const spread = { ...d };
const { ...rest } = d;
// No arithmetic yet.
d + d;
d * 2n;
d + 1.5;
-d;
+d;
~d;
const generic = (v) => -v;
// Never equal.
d === "3";
const compareDouble = (a, b) => a === b;
// The class.
new __decimal();
__decimal("3");
__decimal.parse;
d.digits;
class Special extends __decimal {
}
// The value of a literal is a `bigint` or a `double`, and the value of a `decimal` is neither.
match(3n, (_) => 1n, rest => 2n);
match(1.5, (_) => 1n, rest => 2n);
match(d, (_) => 1n, rest => 2n);
match(d, (_) => 1n, rest => 2n);
match(d, (_) => 1n, rest => 2n);
const inRecord = (v) => match(v, (_) => 1n, rest => 2n);
// A type argument is used as it is.
const same = (v) => v;
same(3n);
same(1.5);
const inside = (v) => v.x;
inside({ x: 3n });
// A program can use the name.
const shadow = () => {  const v = "a"; return v; };
// Private fields can't be read by a pattern either.
const { digits } = d;
const byPattern = ({ digits }) => digits;
(({ digits }) => digits)(d);
match(d, ({ digits }) => digits);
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

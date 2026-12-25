//// [tests/cases/static/staticDecimalConversions.ts] ////

//// [staticDecimalConversions.ts]
// A `decimal` becomes a `double` or a `bigint` only through a function.


export {};

const show = (v: bigint | Error): string => match(v, ({ message }: Error) => "Error: " + message, (n: bigint) => `${n}`);
const large = (v: bigint | Error, expected: bigint): boolean => match(v, (_: Error) => false, (n: bigint) => n === expected);

// The nearest `double`
console.log(toDouble(3), toDouble(-1.5), toDouble(0), toDouble(0.1), toDouble(0.10000000000000000001), toDouble(1e21));
console.log(toDouble(9007199254740993), toDouble(1.7976931348623157e308), toDouble(5e-324));
console.log(toDouble(1e400), toDouble(-1e400), toDouble(1e999999999999999999999), toDouble(1e-400), toDouble(1e-999999999999999999999));

// Whole numbers
console.log(toBigint(0), toBigint(7), toBigint(-7), toBigint(100), toBigint(-1e3), toBigint(9007199254740993), toBigint(123456789012345678901234567890));

// Halves are rounded away from zero.
console.log(toBigint(0.4), toBigint(0.5), toBigint(1.5), toBigint(2.5), toBigint(2.49999999999999999999), toBigint(9.5), toBigint(99.99));
console.log(toBigint(-0.4), toBigint(-0.5), toBigint(-1.5), toBigint(-2.5), toBigint(-2.49999999999999999999));
console.log(toBigint(0.05), toBigint(0.09), toBigint(-0.09), toBigint(1e-999999999999999999999), toBigint(12.5e-1));

// The limit is a million digits.
console.log(large(toBigint(1e999999), 10 ** 999999), large(toBigint(-1e999999), -(10 ** 999999)));
console.log(show(toBigint(1e1000000)), show(toBigint(-1e999999999999999999999)));

// Numbers from JSON
const convert = (text: string) => match(JSON.parse(text), (d: decimal) => ({ double: toDouble(d), bigint: show(toBigint(d)) }), _ => "no number");
console.log(["8080", "0.25", "-2.5", "1e2", "1e400", "1e999999999", "-0", "true"].map(convert));

// They are ordinary values.
const prices: decimal[] = [1.25, 2.5, 3];
console.log(prices.map(toDouble), prices.map(toBigint).map(show));
const functions = { toDouble, convert: toBigint };
console.log(functions.toDouble(1.5), functions.convert(1.5));
{
    const toDouble = (s: string) => s;
    console.log(toDouble("another function"));
}


//// [staticDecimalConversions.js]
// A `decimal` becomes a `double` or a `bigint` only through a function.
import { Error as __Error, JSON as __JSON, console as __console, decimal as __decimal, toBigint as __toBigint, toDecimal as __toDecimal, toDouble as __toDouble } from "./ts-static-runtime.mjs";
const show = (v) => v instanceof __Error ? (({ message }) => "Error: " + message)(v) : ((n) => `${n}`)(v);
const large = (v, expected) => v instanceof __Error ? ((_) => false)(v) : ((n) => n === expected)(v);
// The nearest `double`
console.log(__toDouble(__toDecimal(3n)), __toDouble(__toDecimal(-1.5)), __toDouble(__toDecimal(0n)), __toDouble(__toDecimal(0.1)), __toDouble(__toDecimal("0.10000000000000000001")), __toDouble(__toDecimal(1e21)));
console.log(__toDouble(__toDecimal(9007199254740993n)), __toDouble(__toDecimal(1.7976931348623157e308)), __toDouble(__toDecimal(5e-324)));
console.log(__toDouble(__toDecimal("1e+400")), __toDouble(__toDecimal("-1e+400")), __toDouble(__toDecimal("1e+999999999999999999999")), __toDouble(__toDecimal("1e-400")), __toDouble(__toDecimal("1e-999999999999999999999")));
// Whole numbers
console.log(__toBigint(__toDecimal(0n)), __toBigint(__toDecimal(7n)), __toBigint(__toDecimal(-7n)), __toBigint(__toDecimal(100n)), __toBigint(__toDecimal(-1e3)), __toBigint(__toDecimal(9007199254740993n)), __toBigint(__toDecimal(123456789012345678901234567890n)));
// Halves are rounded away from zero.
console.log(__toBigint(__toDecimal(0.4)), __toBigint(__toDecimal(0.5)), __toBigint(__toDecimal(1.5)), __toBigint(__toDecimal(2.5)), __toBigint(__toDecimal("2.49999999999999999999")), __toBigint(__toDecimal(9.5)), __toBigint(__toDecimal(99.99)));
console.log(__toBigint(__toDecimal(-0.4)), __toBigint(__toDecimal(-0.5)), __toBigint(__toDecimal(-1.5)), __toBigint(__toDecimal(-2.5)), __toBigint(__toDecimal("-2.49999999999999999999")));
console.log(__toBigint(__toDecimal(0.05)), __toBigint(__toDecimal(0.09)), __toBigint(__toDecimal(-0.09)), __toBigint(__toDecimal("1e-999999999999999999999")), __toBigint(__toDecimal(12.5e-1)));
// The limit is a million digits.
console.log(large(__toBigint(__toDecimal("1e+999999")), 10n ** 999999n), large(__toBigint(__toDecimal("-1e+999999")), -(10n ** 999999n)));
__console.log(show(__toBigint(__toDecimal("1e+1000000"))), show(__toBigint(__toDecimal("-1e+999999999999999999999"))));
// Numbers from JSON
const convert = (text) => (v_1 => v_1 instanceof __decimal ? ((d) => ({ double: __toDouble(d), bigint: show(__toBigint(d)) }))(v_1) : (_ => "no number")(v_1))(__JSON.parse(text));
console.log(["8080", "0.25", "-2.5", "1e2", "1e400", "1e999999999", "-0", "true"].map(convert));
// They are ordinary values.
const prices = [__toDecimal(1.25), __toDecimal(2.5), __toDecimal(3n)];
console.log(prices.map(__toDouble), prices.map(__toBigint).map(show));
const functions = { toDouble: __toDouble, convert: __toBigint };
console.log(functions.toDouble(__toDecimal(1.5)), functions.convert(__toDecimal(1.5)));
{
    const toDouble = (s) => s;
    console.log(toDouble("another function"));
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

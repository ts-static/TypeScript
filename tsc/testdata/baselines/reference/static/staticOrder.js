//// [tests/cases/static/staticOrder.ts] ////

//// [staticOrder.ts]
// `<`, `>`, `<=` and `>=` compare two `decimal` values exactly.
const order = (a: decimal, b: decimal): string => `${a} ${a < b ? "<" : a > b ? ">" : "="} ${b}, ${a <= b}, ${a >= b}`;

// Signs and zeros
console.log(order(1, 2), "|", order(-1, 1), "|", order(1, -1), "|", order(-1, -2), "|", order(-2, -1));
console.log(order(0, 1), "|", order(0, -1), "|", order(1, 0), "|", order(-1, 0), "|", order(0.0, -0.0), "|", order(0, 0e999));

// The same number written in different ways
console.log(order(1.50, 1.5), "|", order(100, 1e2), "|", order(-0.001, -1e-3), "|", order(120, 1.2e2));

// Digits and places
console.log(order(12, 123), "|", order(9, 10), "|", order(1.23, 1.3), "|", order(-1.23, -1.3), "|", order(0.09, 0.1), "|", order(99.9, 100), "|", order(1.2, 1.23));

// Different numbers with the same `double`
console.log(order(0.1, 0.10000000000000000001), "|", order(9007199254740993, 9007199254740992), "|", order(-0.1, -0.10000000000000000001));

// Huge and tiny exponents, whose digits are never written out
console.log(order(1e999999999, 1), "|", order(1e999999999, 2e999999999), "|", order(1e999999999, 9.9e999999998));
console.log(order(1e-999999999, 0), "|", order(1e-999999999, 1e-999999998), "|", order(-1e999999999, -1e-999999999), "|", order(1e99999999999999999999, 1e99999999999999999998));

// A literal converts to the other type.
const isPositive = (d: decimal): boolean => d > 0;
const isSmall = (d: decimal): boolean => 0.1 >= d;
const limit = 0.10000000000000000001;
const isBelowLimit = (d: decimal): boolean => d < limit;
const maximum = (b: boolean): 3 | 2.5 => b ? 3 : 2.5;
console.log(isPositive(0.5), isPositive(-1), isPositive(0), isSmall(0.1), isSmall(0.10000000000000000001), isBelowLimit(0.1), isBelowLimit(limit));
console.log(maximum(true) > isOne(2.75), maximum(false) > isOne(2.75), (2) < (isOne(3)));
function isOne(d: decimal): decimal { return d; }

// JSON has decimals.
const tax = JSON.parse(`{ "rate": 0.19 }`);
console.log(match(tax, ({ rate }: { rate: decimal }) => rate > 0.1 && rate < 0.2, _ => false));

// Operands are evaluated once, from the left. The program can use the names.
const read = (d: decimal): decimal => { console.log("read", d); return d; };
console.log(read(1) < read(2), !(read(3) <= read(2)));
const compare = (a: decimal, b: decimal): boolean => a < b;
console.log(compare(1, 2), [3, 1, 2].filter(n => n > 1).length);

// The type of a known key converts to that of the other entries.
type Prices = { base: 1; [key: string]: decimal };
const isExpensive = (prices: Prices, key: string): boolean => {
    const price = prices[key];
    return price !== undefined && price > 1;
};
const isBasePrice = (prices: Prices, key: "base" | "other"): boolean => (prices[key] ?? 0) >= 1;
console.log(isExpensive({ base: 1, other: 2 }, "base"), isExpensive({ base: 1, other: 2 }, "other"), isBasePrice({ base: 1 }, "base"), isBasePrice({ base: 1 }, "other"));

// The constraint decides for a type parameter.
const largest = <T extends decimal>(a: T, b: T): T => a > b ? a : b;
const isMore = <T extends decimal>(a: T): boolean => a > 1.5;
const threeIsMore = <T extends 3>(a: T, b: decimal): boolean => a > b;
const orLiteral = <T extends decimal>(a: T | 1, b: decimal): boolean => a < b;
const inRecord = <T extends { price: decimal }>(a: T, b: T): boolean => a.price < b.price;
console.log(largest<decimal>(1, 2), isMore<decimal>(2), threeIsMore(3, 2.5), orLiteral<decimal>(1, 1.5), orLiteral<decimal>(2, 1.5), inRecord<{ price: decimal }>({ price: 1 }, { price: 2 }));
const firstBelow = <T extends decimal, U extends decimal>(a: T, b: U): boolean => a < b;
console.log(firstBelow<decimal, decimal>(1, 2));

// A function with versions
const isEqualAndSmall = <T extends Data>(a: T | 1, b: T, d: decimal): boolean => a === b && d < 2;
const sizeOf = <T>(v: T): string => match(v, (d: decimal) => d < 1 ? "small" : "large", (s: string) => s < "m" ? "early" : "late", _ => "other");
console.log(isEqualAndSmall<double>(1, 1.0, 1.5), isEqualAndSmall<bigint>(1, 1, 2.5), sizeOf<decimal>(0.5), sizeOf<decimal>(1), sizeOf("a"), sizeOf(0.5));

// A union of `decimal` and a literal
const literalOrDecimal = (a: 3 | decimal, b: 3 | decimal): boolean => a < b;
console.log(literalOrDecimal(3, 3.5), literalOrDecimal(3, 3), literalOrDecimal(2, 3));

// Two other numbers are compared as before, a `bigint` and a `double` also with each other.
const mixed = (a: double, b: bigint): boolean => a < b;
const either = (a: double | bigint, b: double | bigint): boolean => a >= b;
console.log(mixed(1.5, 2), mixed(9007199254740992.0, 9007199254740993), either(2, 1.5), 1 < 2.5, 0.0 / 0.0 < 1.0);
const numbers = <T extends double, U extends bigint>(a: T, b: U): boolean => a < b;
console.log(numbers<double, bigint>(1.5, 2));

// Texts are compared by their character codes.
const texts = (a: string, b: "b" | `${bigint}px`): boolean => a < b;
const genericTexts = <T extends string>(a: T, b: T): boolean => a <= b;
console.log(texts("a", "b"), texts("Z", "b"), texts("ä", "b"), genericTexts<string>("a", "a"));


//// [staticOrder.js]
import { Class as __Class, JSON as __JSON, compare as __compare, console as __console, decimal as __decimal, equal as __equal, equalLiteral as __equalLiteral, toDecimal as __toDecimal } from "./ts-static-runtime.mjs";
// `<`, `>`, `<=` and `>=` compare two `decimal` values exactly.
const order = (a, b) => `${a} ${__compare(a, b) < 0 ? "<" : __compare(a, b) > 0 ? ">" : "="} ${b}, ${__compare(a, b) <= 0}, ${__compare(a, b) >= 0}`;
// Signs and zeros
__console.log(order(__toDecimal(1n), __toDecimal(2n)), "|", order(__toDecimal(-1n), __toDecimal(1n)), "|", order(__toDecimal(1n), __toDecimal(-1n)), "|", order(__toDecimal(-1n), __toDecimal(-2n)), "|", order(__toDecimal(-2n), __toDecimal(-1n)));
__console.log(order(__toDecimal(0n), __toDecimal(1n)), "|", order(__toDecimal(0n), __toDecimal(-1n)), "|", order(__toDecimal(1n), __toDecimal(0n)), "|", order(__toDecimal(-1n), __toDecimal(0n)), "|", order(__toDecimal(0.0), __toDecimal(-0.0)), "|", order(__toDecimal(0n), __toDecimal(0e999)));
// The same number written in different ways
__console.log(order(__toDecimal(1.50), __toDecimal(1.5)), "|", order(__toDecimal(100n), __toDecimal(1e2)), "|", order(__toDecimal(-0.001), __toDecimal(-1e-3)), "|", order(__toDecimal(120n), __toDecimal(1.2e2)));
// Digits and places
__console.log(order(__toDecimal(12n), __toDecimal(123n)), "|", order(__toDecimal(9n), __toDecimal(10n)), "|", order(__toDecimal(1.23), __toDecimal(1.3)), "|", order(__toDecimal(-1.23), __toDecimal(-1.3)), "|", order(__toDecimal(0.09), __toDecimal(0.1)), "|", order(__toDecimal(99.9), __toDecimal(100n)), "|", order(__toDecimal(1.2), __toDecimal(1.23)));
// Different numbers with the same `double`
__console.log(order(__toDecimal(0.1), __toDecimal("0.10000000000000000001")), "|", order(__toDecimal(9007199254740993n), __toDecimal(9007199254740992n)), "|", order(__toDecimal(-0.1), __toDecimal("-0.10000000000000000001")));
// Huge and tiny exponents, whose digits are never written out
__console.log(order(__toDecimal("1e+999999999"), __toDecimal(1n)), "|", order(__toDecimal("1e+999999999"), __toDecimal("2e+999999999")), "|", order(__toDecimal("1e+999999999"), __toDecimal("9.9e+999999998")));
__console.log(order(__toDecimal("1e-999999999"), __toDecimal(0n)), "|", order(__toDecimal("1e-999999999"), __toDecimal("1e-999999998")), "|", order(__toDecimal("-1e+999999999"), __toDecimal("-1e-999999999")), "|", order(__toDecimal("1e+99999999999999999999"), __toDecimal("1e+99999999999999999998")));
// A literal converts to the other type.
const isPositive = (d) => __compare(d, __toDecimal(0n)) > 0;
const isSmall = (d) => __compare(__toDecimal(0.1), d) >= 0;
const limit = 0.10000000000000000001;
const isBelowLimit = (d) => __compare(d, __convert_1(limit)) < 0;
const maximum = (b) => b ? 3n : 2.5;
console.log(isPositive(__toDecimal(0.5)), isPositive(__toDecimal(-1n)), isPositive(__toDecimal(0n)), isSmall(__toDecimal(0.1)), isSmall(__toDecimal("0.10000000000000000001")), isBelowLimit(__toDecimal(0.1)), isBelowLimit(__convert_1(limit)));
console.log(__compare(__toDecimal(maximum(true)), isOne(__toDecimal(2.75))) > 0, __compare(__toDecimal(maximum(false)), isOne(__toDecimal(2.75))) > 0, __compare((__toDecimal(2n)), (isOne(__toDecimal(3n)))) < 0);
function isOne(d) { return d; }
// JSON has decimals.
const tax = __JSON.parse(`{ "rate": 0.19 }`);
console.log(typeof tax === "object" && tax !== null && !Array.isArray(tax) && !(tax instanceof __Class) && tax.rate instanceof __decimal ? (({ rate }) => __compare(rate, __toDecimal(0.1)) > 0 && __compare(rate, __toDecimal(0.2)) < 0)(__convert_2(tax)) : (_ => false)(tax));
// Operands are evaluated once, from the left. The program can use the names.
const read = (d) => { console.log("read", d); return d; };
console.log(__compare(read(__toDecimal(1n)), read(__toDecimal(2n))) < 0, !(__compare(read(__toDecimal(3n)), read(__toDecimal(2n))) <= 0));
const compare = (a, b) => __compare(a, b) < 0;
console.log(compare(__toDecimal(1n), __toDecimal(2n)), BigInt([3n, 1n, 2n].filter(n => n > 1n).length));
const isExpensive = (prices, key) => {
    const price = __convert_3(__get_1(prices, key));
    return price !== undefined && __compare(price, __toDecimal(1n)) > 0;
};
const isBasePrice = (prices, key) => __compare((__convert_4(prices[key] ?? __toDecimal(0n))), __toDecimal(1n)) >= 0;
console.log(isExpensive({ base: 1n, other: __toDecimal(2n) }, "base"), isExpensive({ base: 1n, other: __toDecimal(2n) }, "other"), isBasePrice({ base: 1n }, "base"), isBasePrice({ base: 1n }, "other"));
// The constraint decides for a type parameter.
const largest = (a, b) => __compare(a, b) > 0 ? a : b;
const isMore = (a) => __compare(a, __toDecimal(1.5)) > 0;
const threeIsMore = (a, b) => __compare(__toDecimal(a), b) > 0;
const orLiteral = (a, b) => __compare(__convert_5(a), b) < 0;
const inRecord = (a, b) => __compare(a.price, b.price) < 0;
console.log(largest(__toDecimal(1n), __toDecimal(2n)), isMore(__toDecimal(2n)), threeIsMore(3n, __toDecimal(2.5)), orLiteral(__toDecimal(1n), __toDecimal(1.5)), orLiteral(__toDecimal(2n), __toDecimal(1.5)), inRecord({ price: __toDecimal(1n) }, { price: __toDecimal(2n) }));
const firstBelow = (a, b) => __compare(a, b) < 0;
console.log(firstBelow(__toDecimal(1n), __toDecimal(2n)));
// A function with versions
const isEqualAndSmall = (a, b, d) => __equalLiteral(b, a) && __compare(d, __toDecimal(2n)) < 0;
const isEqualAndSmall_1 = (a, b, d) => __equal(a, b) && __compare(d, __toDecimal(2n)) < 0;
const sizeOf = (v) => v instanceof __decimal ? ((d) => __compare(d, __toDecimal(1n)) < 0 ? "small" : "large")(v) : typeof v === "string" ? ((s) => s < "m" ? "early" : "late")(v) : (_ => "other")(v);
console.log(isEqualAndSmall(1, 1.0, __toDecimal(1.5)), isEqualAndSmall_1(1n, 1n, __toDecimal(2.5)), sizeOf(__toDecimal(0.5)), sizeOf(__toDecimal(1n)), sizeOf("a"), sizeOf(0.5));
// A union of `decimal` and a literal
const literalOrDecimal = (a, b) => __compare(__convert_6(a), __convert_6(b)) < 0;
console.log(literalOrDecimal(3n, __toDecimal(3.5)), literalOrDecimal(3n, 3n), literalOrDecimal(__toDecimal(2n), 3n));
// Two other numbers are compared as before, a `bigint` and a `double` also with each other.
const mixed = (a, b) => a < b;
const either = (a, b) => a >= b;
console.log(mixed(1.5, 2n), mixed(9007199254740992.0, 9007199254740993n), either(2, 1.5), 1n < 2.5, 0.0 / 0.0 < 1.0);
const numbers = (a, b) => a < b;
console.log(numbers(1.5, 2n));
// Texts are compared by their character codes.
const texts = (a, b) => a < b;
const genericTexts = (a, b) => a <= b;
console.log(texts("a", "b"), texts("Z", "b"), texts("ä", "b"), genericTexts("a", "a"));
function __convert_1(v) {
    return __toDecimal("0.10000000000000000001");
}
function __convert_2(v) {
    return { rate: v.rate };
}
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
function __convert_3(v) {
    return typeof v === "bigint" ? __toDecimal(v) : v;
}
function __convert_4(v) {
    return typeof v === "bigint" ? __toDecimal(v) : v;
}
function __convert_5(v) {
    return typeof v === "bigint" ? __toDecimal(v) : v;
}
function __convert_6(v) {
    return typeof v === "bigint" ? __toDecimal(v) : v;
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

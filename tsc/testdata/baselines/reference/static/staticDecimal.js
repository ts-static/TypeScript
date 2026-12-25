//// [tests/cases/static/staticDecimal.ts] ////

//// [staticDecimal.ts]
// A literal converts to `decimal` with every digit, also one that a `double` would round.

const show = (d: decimal) => d;
console.log(show(3), show(-3), show(0x10), show(1_000), show(9007199254740993), show(-9007199254740993), show(123456789012345678901234567890));
console.log(show(1.5), show(-1.5), show(.5), show(5.), show(1.50), show(1_0.2_5), show(0.1), show(0.10000000000000000001), show(-0.10000000000000000001));
console.log(show(1e999), show(-1e999), show(1e-999), show(1E+2), show(10e-1), show(1e999999999), show(0.0), show(-0.0), show(0e5));

// The type of a variable remembers the digits, but its value is a `double`.
const whole = 3, precise = 0.10000000000000000001, huge = 1e999, power = 1152921504606846976.0;
console.log(whole, precise, huge, power);
console.log(show(whole), show(precise), show(huge), show(power), show((precise)), show(precise satisfies double));
const asDouble: double = precise;
const sum: double = 1.5 + 2.5;
const widened: { x: double } = { x: 1.5 };
const inferred = { x: 1.5 };
const stillDouble: { x: double } = inferred;
console.log(asDouble, sum, widened, stillDouble, precise * 2);

// Inside of values.
type Item = { price: decimal; tags?: (decimal | string)[] };
const item: Item = { price: 9.99, tags: [1, "a", 2.50] };
const items: Item[] = [item, { price: 5 }];
const pair: [decimal, double] = [1, 1];
const table: { [key: string]: decimal } = { a: 1, b: 2.5 };
console.log(item, items, pair, table);
const literals = { price: 7, tags: [0.10000000000000000001, 8, "b"] } as const;
const converted: Item = literals;
console.log(converted);
const array = [1, 2, 3] as const;
const decimals: decimal[] = array;
console.log(decimals);

// Default values, results and conditions.
const withDefault = (d: decimal = 1.5, { x = 2 }: { x?: decimal } = {}) => [d, x];
console.log(withDefault(), withDefault(3, { x: 4 }));
const choose = (b: boolean): decimal => b ? 1 : 2.5;
const chosen = (b: boolean) => b ? 0.10000000000000000001 : 2;
const orOther = (d: decimal | undefined): decimal => d ?? 7;
const literalOrOther = (d: 1.5 | undefined): decimal => d ?? 7;
console.log(choose(true), choose(false), orOther(undefined), orOther(8), literalOrOther(undefined), literalOrOther(1.5));
const maybe = (b: boolean): 3 | 0.5 => b ? 3 : 0.5;
console.log(show(maybe(true)), show(maybe(false)));
const three = (): 3 => { console.log("called"); return 3; };
const exact = (): 0.10000000000000000001 => { console.log("called"); return 0.10000000000000000001; };
console.log(show(three()), show(exact()));
const lazy: () => decimal = three;
console.log(lazy());

// In a union, a literal becomes the first member that it converts to.
const doubleFirst: (double | decimal)[] = [3, 1.5, 9007199254740993];
const decimalFirst: (decimal | double)[] = [3, 1.5, 9007199254740993];
const beforeBigint: (decimal | bigint)[] = [3, 9007199254740993];
const afterBigint: (bigint | decimal)[] = [3, 1.5];
const literalFirst: (3 | decimal)[] = [3, 4];
console.log(doubleFirst, decimalFirst, beforeBigint, afterBigint, literalFirst);
const keep = (v: double | bigint | string): decimal | double | bigint | string => v;
console.log(keep(3.0), keep(3), keep("a"));

// It is a kind of its own.
type Any = null | boolean | bigint | double | string | string[] | Error | decimal | { digits: string };
const kind = (v: Any) => match(v,
    (_: null) => "null", (_: string[]) => "array", (_: Error) => "error", (_: decimal) => "decimal", (_: { digits: string }) => "record",
    (_: double) => "double", (_: bigint) => "bigint", _ => "other");
console.log(kind(null), kind(["a"]), kind(new Error("e")), kind(show(1)), kind({ digits: "1" }), kind(1.5), kind(1), kind("s"));
const isDecimal = <T,>(v: T) => match(v, (_: decimal) => true, _ => false);
console.log(isDecimal(show(1)), isDecimal(1), isDecimal(1.5), isDecimal(new Error("a")), isDecimal({ digits: "1", exponent: 0 }));
const isRecord = <T,>(v: T) => match(v, (_: { digits: string }) => true, _ => false);
console.log(isRecord(show(1)), isRecord({ digits: "1" }));

// Type parameters.
const same = <T extends decimal>(v: T): T => v;
const first = <T,>(v: T, others: T[]): T => v;
console.log(same(3), same(1.5), first<decimal>(3, [1.5]));

// Literal types with the same `double` have the same values.
type Rounded = { k: 0.1; a: string } | { k: 0.10000000000000000001; b: string } | { k: 0.2; c: string };
const near = (v: 0.10000000000000000001 | 0.2, w: 0.1 | 0.2) => v === w ? v : "different";
console.log(near(0.10000000000000000001, 0.1), near(0.2, 0.1));
const sameValue: 0.1 = 0.10000000000000000001;
console.log(match(precise, (_: 0.1) => "fits"), show(sameValue));

// Reached through a type parameter, and as text.
const priceOf = <T extends { price: decimal; error?: Error }>(v: T): decimal | Error => v.error ?? v.price;
console.log(priceOf(item), priceOf<Item & { error: Error }>({ price: 1.5, error: new Error("a") }));
console.log(`${show(0.10000000000000000001)} and ` + show(1e21));

// Literals that round to the same `double` keep their digits where they are written. Afterwards, their values are the same.
const large: decimal[] = [1152921504606846976.0, 1152921504606846976, 0.5];
const written = (b: boolean): decimal => b ? 0.1 : 0.10000000000000000001;
const later = (b: boolean): decimal => { const either = b ? 0.1 : 0.10000000000000000001; return either; };
const mixed: (decimal | { x: decimal })[] = [{ x: 1 }, 2, { x: 0.10000000000000000001 }];
console.log(large, written(true), written(false), later(false), mixed);

// The length of a tuple is a literal, but a plain number in JavaScript.
const lengthOf: decimal = pair.length;
// The private fields of a `decimal` don't count for a pattern.
const byName = (v: decimal | { digits: string }) => match(v, ({ digits }) => digits, rest => rest);
console.log(lengthOf, byName({ digits: "a" }), byName(show(1.5)));


//// [staticDecimal.js]
// A literal converts to `decimal` with every digit, also one that a `double` would round.
import { Class as __Class, Error as __Error, console as __console, decimal as __decimal, toDecimal as __toDecimal } from "./ts-static-runtime.mjs";
const show = (d) => d;
console.log(show(__toDecimal(3n)), show(__toDecimal(-3n)), show(__toDecimal(0x10n)), show(__toDecimal(1000n)), show(__toDecimal(9007199254740993n)), show(__toDecimal(-9007199254740993n)), show(__toDecimal(123456789012345678901234567890n)));
console.log(show(__toDecimal(1.5)), show(__toDecimal(-1.5)), show(__toDecimal(.5)), show(__toDecimal(5.)), show(__toDecimal(1.50)), show(__toDecimal(10.25)), show(__toDecimal(0.1)), show(__toDecimal("0.10000000000000000001")), show(__toDecimal("-0.10000000000000000001")));
console.log(show(__toDecimal("1e+999")), show(__toDecimal("-1e+999")), show(__toDecimal("1e-999")), show(__toDecimal(1E+2)), show(__toDecimal(10e-1)), show(__toDecimal("1e+999999999")), show(__toDecimal(0.0)), show(__toDecimal(-0.0)), show(__toDecimal(0e5)));
// The type of a variable remembers the digits, but its value is a `double`.
const whole = 3n, precise = 0.10000000000000000001, huge = 1e999, power = 1152921504606846976.0;
console.log(whole, precise, huge, power);
console.log(show(__toDecimal(whole)), show(__convert_1(precise)), show(__convert_2(huge)), show(__convert_3(power)), show((__convert_1(precise))), show(__convert_1(precise)));
const asDouble = precise;
const sum = 1.5 + 2.5;
const widened = { x: 1.5 };
const inferred = { x: 1.5 };
const stillDouble = inferred;
console.log(asDouble, sum, widened, stillDouble, precise * 2);
const item = { price: __toDecimal(9.99), tags: [__toDecimal(1n), "a", __toDecimal(2.50)] };
const items = [item, { price: __toDecimal(5n) }];
const pair = [__toDecimal(1n), 1];
const table = { a: __toDecimal(1n), b: __toDecimal(2.5) };
console.log(item, items, pair, table);
const literals = { price: 7n, tags: [0.10000000000000000001, 8n, "b"] };
const converted = __convert_4(literals);
console.log(converted);
const array = [1n, 2n, 3n];
const decimals = __convert_7(array);
console.log(decimals);
// Default values, results and conditions.
const withDefault = (d = __toDecimal(1.5), { x = __toDecimal(2n) } = {}) => [d, x];
console.log(withDefault(), withDefault(__toDecimal(3n), { x: __toDecimal(4n) }));
const choose = (b) => b ? __toDecimal(1n) : __toDecimal(2.5);
const chosen = (b) => b ? 0.10000000000000000001 : 2n;
const orOther = (d) => __convert_8(d ?? __toDecimal(7n));
const literalOrOther = (d) => __toDecimal(d ?? 7n);
console.log(choose(true), choose(false), orOther(undefined), orOther(__toDecimal(8n)), literalOrOther(undefined), literalOrOther(1.5));
const maybe = (b) => b ? 3n : 0.5;
console.log(show(__toDecimal(maybe(true))), show(__toDecimal(maybe(false))));
const three = () => { console.log("called"); return 3n; };
const exact = () => { console.log("called"); return 0.10000000000000000001; };
console.log(show(__toDecimal(three())), show(__convert_9(exact())));
const lazy = __convert_10(three);
console.log(lazy());
// In a union, a literal becomes the first member that it converts to.
const doubleFirst = [3, 1.5, __toDecimal(9007199254740993n)];
const decimalFirst = [__toDecimal(3n), __toDecimal(1.5), __toDecimal(9007199254740993n)];
const beforeBigint = [__toDecimal(3n), __toDecimal(9007199254740993n)];
const afterBigint = [3n, __toDecimal(1.5)];
const literalFirst = [3n, __toDecimal(4n)];
console.log(doubleFirst, decimalFirst, beforeBigint, afterBigint, literalFirst);
const keep = (v) => v;
__console.log(keep(3.0), keep(3), keep("a"));
const kind = (v) => v === null ? ((_) => "null")(v) : Array.isArray(v) ? ((_) => "array")(v) : v instanceof __Error ? ((_) => "error")(v) : v instanceof __decimal ? ((_) => "decimal")(v) : typeof v === "object" ? ((_) => "record")(v) : typeof v === "number" ? ((_) => "double")(v) : typeof v === "bigint" ? ((_) => "bigint")(v) : (_ => "other")(v);
console.log(kind(null), kind(["a"]), kind(new __Error("e")), kind(show(__toDecimal(1n))), kind({ digits: "1" }), kind(1.5), kind(1n), kind("s"));
const isDecimal = (v) => v instanceof __decimal ? ((_) => true)(v) : (_ => false)(v);
console.log(isDecimal(show(__toDecimal(1n))), isDecimal(1n), isDecimal(1.5), isDecimal(new __Error("a")), isDecimal({ digits: "1", exponent: 0n }));
const isRecord = (v) => typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof __Class) && typeof v.digits === "string" ? ((_) => true)(__convert_11(v)) : (_ => false)(v);
console.log(isRecord(show(__toDecimal(1n))), isRecord({ digits: "1" }));
// Type parameters.
const same = (v) => v;
const first = (v, others) => v;
console.log(same(__toDecimal(3n)), same(__toDecimal(1.5)), first(__toDecimal(3n), [__toDecimal(1.5)]));
const near = (v, w) => v === w ? v : "different";
console.log(near(0.10000000000000000001, 0.1), near(0.2, 0.1));
const sameValue = 0.10000000000000000001;
console.log(((_) => "fits")(precise), show(__toDecimal(sameValue)));
// Reached through a type parameter, and as text.
const priceOf = (v) => v.error ?? v.price;
console.log(priceOf(item), priceOf({ price: __toDecimal(1.5), error: new __Error("a") }));
console.log(`${show(__toDecimal("0.10000000000000000001"))} and ` + show(__toDecimal(1e21)));
// Literals that round to the same `double` keep their digits where they are written. Afterwards, their values are the same.
const large = [__toDecimal("1152921504606846976"), __toDecimal(1152921504606846976n), __toDecimal(0.5)];
const written = (b) => b ? __toDecimal(0.1) : __toDecimal("0.10000000000000000001");
const later = (b) => { const either = b ? 0.1 : 0.10000000000000000001; return __toDecimal(either); };
const mixed = [{ x: __toDecimal(1n) }, __toDecimal(2n), { x: __toDecimal("0.10000000000000000001") }];
console.log(large, written(true), written(false), later(false), mixed);
// The length of a tuple is a literal, but a plain number in JavaScript.
const lengthOf = __toDecimal(BigInt(pair.length));
// The private fields of a `decimal` don't count for a pattern.
const byName = (v) => !(v instanceof __Class) ? (({ digits }) => digits)(v) : (rest => rest)(v);
console.log(lengthOf, byName({ digits: "a" }), byName(show(__toDecimal(1.5))));
function __convert_1(v) {
    return __toDecimal("0.10000000000000000001");
}
function __convert_2(v) {
    return __toDecimal("1e+999");
}
function __convert_3(v) {
    return __toDecimal("1152921504606846976");
}
function __convert_4(v) {
    return { price: __toDecimal(v.price), tags: __convert_5(v.tags) };
}
function __convert_5(v) {
    return v.map((e, i) => i === 0 ? __convert_6(e) : i === 1 ? __toDecimal(e) : e);
}
function __convert_6(v) {
    return __toDecimal("0.10000000000000000001");
}
function __convert_7(v) {
    return v.map((e, i) => i === 0 ? __toDecimal(e) : i === 1 ? __toDecimal(e) : i === 2 ? __toDecimal(e) : e);
}
function __convert_8(v) {
    return typeof v === "bigint" ? __toDecimal(v) : v;
}
function __convert_9(v) {
    return __toDecimal("0.10000000000000000001");
}
function __convert_10(f) {
    return () => __toDecimal(f());
}
function __convert_11(v) {
    return { digits: v.digits };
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

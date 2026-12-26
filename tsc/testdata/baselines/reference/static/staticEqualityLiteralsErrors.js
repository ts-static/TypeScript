//// [tests/cases/static/staticEqualityLiteralsErrors.ts] ////

//// [staticEqualityLiteralsErrors.ts]
// The type arguments decide whether a literal widens, so these functions can't be stored while they are generic.
const isNumber = <T extends Data>(item: T, n: double): boolean => item === n;
const isPlace = <T extends Data>(items: T[], place: { x: decimal }): boolean => items.filter(item => item !== place).length === 0;
const areEqual = <T extends Data, U extends Data>(a: T, b: U): boolean => a === b;
const isThree = <T extends Data>(item: T): boolean => item === 3.0;
const isOne = <T extends Data>(item: T): boolean => isNumber(item, 1.0);
const stored = { isNumber, isPlace, areEqual, isThree, isOne };
const unnamed = [<T extends Data>(item: T, n: double): boolean => item === n];

// With type arguments, they can.
const fixed: (item: 1, n: double) => boolean = isNumber;

// The constraint rules out that they are equal, also with literals.
const isHalf = <T extends bigint>(item: T): boolean => item === 1.5;
const isText = <T extends string>(item: T, n: double): boolean => item === n;
const isFraction = <T extends double>(item: T, n: bigint): boolean => item === n;

// Nothing tells whether `x` is a literal, but only for some type arguments.
const isEither = <T extends Data>(a: { x: 1.0 } | { x: T; y: string }, b: { x: decimal }): boolean => a === b;
isEither<string>({ x: 1.0 }, { x: 1 });
isEither<double>({ x: 1.0 }, { x: 1 });

// The type of `n` is still `double` afterwards.
const narrow = <T extends bigint | string>(item: T, n: double | string): string => {
    if (item === n) {
        const text: string = n;
        const none: never = item;
        return text;
    }
    return "";
};

// Every call compares larger types, and each of these comparisons needs another version.
const nest = <T extends Data, U extends Data>(a: T, b: U, depth: bigint): boolean => a === b || depth > 0 && nest([a], [b], depth - 1);
nest<1, double>(1, 1.0, 2);
// A list never equals a `double`, so this needs no version for larger types.
const nestOne = <T extends Data>(item: T, n: double, depth: bigint): boolean => item === n || depth > 0 && nestOne([item], n, depth - 1);
nestOne<1>(1, 1.0, 2);

type Growing<T> = { value: T; next?: Growing<T[]> };
const isGrowing = <T extends Data>(item: T, other: Growing<double>): boolean => item === other;
isGrowing<Growing<1>>({ value: 1 }, { value: 1.0 });


//// [staticEqualityLiteralsErrors.js]
import { equal as __equal, equalLiteral as __equalLiteral, toDecimal as __toDecimal } from "./ts-static-runtime.mjs";
// The type arguments decide whether a literal widens, so these functions can't be stored while they are generic.
const isNumber = (item, n) => item === n;
const isNumber_1 = (item, n) => item == n;
const isPlace = (items, place) => BigInt(items.filter(item => item !== place).length) === 0n;
const areEqual = (a, b) => a === b;
const isThree = (item) => item === 3.0;
const isOne = (item) => isNumber(item, 1.0);
const stored = { isNumber, isPlace, areEqual, isThree, isOne };
const unnamed = [(item, n) => item === n];
// With type arguments, they can.
const fixed = isNumber_1;
// The constraint rules out that they are equal, also with literals.
const isHalf = (item) => item === 1.5;
const isText = (item, n) => item === n;
const isFraction = (item, n) => item === n;
// Nothing tells whether `x` is a literal, but only for some type arguments.
const isEither = (a, b) => __equal(a, b, { x: (a, b) => __equalLiteral(b, a) });
const isEither_1 = (a, b) => a === b;
isEither({ x: 1.0 }, { x: __toDecimal(1n) });
isEither_1({ x: 1.0 }, { x: __toDecimal(1n) });
// The type of `n` is still `double` afterwards.
const narrow = () => { };
// Every call compares larger types, and each of these comparisons needs another version.
const nest = (a, b, depth) => a === b || depth > 0n && nest([a], [b], depth - 1n);
nest(1n, 1.0, 2n);
// A list never equals a `double`, so this needs no version for larger types.
const nestOne = (item, n, depth) => item == n || depth > 0n && nestOne_1([item], n, depth - 1n);
const nestOne_1 = (item, n, depth) => __equal(item, n) || depth > 0n && nestOne_1([item], n, depth - 1n);
nestOne(1n, 1.0, 2n);
const isGrowing = (item, other) => item === other;
isGrowing({ value: 1n }, { value: 1.0 });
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

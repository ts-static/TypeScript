//// [tests/cases/static/staticArrayHoles.ts] ////

//// [staticArrayHoles.ts]
// A hole in an array literal means the same as `undefined`, in its type and in the emitted code. A hole in a pattern skips an element.
const xs = [1, , 2];
const texts: string[] = xs.map(x => "x");
console.log(xs, texts, xs === [1, undefined, 2]);
for (const text of texts) console.log(text === "x");
const names: (string | undefined)[] = [, "b"];
console.log(names, names.filter(name => true).length, [,], [, ,].length, ["a", /* nothing */, "b",]);

// Tuples
const pair: [string | undefined, bigint] = [, 1];
const first: [undefined?, bigint?] = [, 1];
const last: [string, (string | undefined)?] = ["a", ,];
const constant = [, 1] as const;
const same: [undefined, 1] = constant;
console.log(pair, first, last, same, same.length === 2);

// Conversions of the other elements
const doubles: (double | undefined)[] = [1, , 2];
const mixed: [undefined, double] | bigint[] = [, 1];
const inRecord: { values: (double | undefined)[] } = { values: [, 0.5, , 1] };
const wide = { x: 1, y: 2 };
const points: ({ x: bigint } | undefined)[] = [wide, , wide];
const functions: ((() => bigint) | ((name: string) => string) | undefined)[] = [() => 1, , (name: string) => name];
console.log(doubles, mixed, inRecord, points, functions.length);

// Spreads, arguments and generic functions
const collect = (...values: (bigint | undefined)[]): (bigint | undefined)[] => values;
const identity = <T>(value: T): T => value;
const around = <T>(value: T): (T | undefined)[] => [, value, ,];
const version = <T>(value: T | T[]): (T | undefined)[] => match(value, (all: T[]) => [, ...all], (one: T) => [one, ,]);
console.log([...[, 1], , 2], collect(...[, 1]), identity([, 1]), around("a"), version<bigint>(1), version<bigint>([1, 2]));

// Comparisons and `match`
const describe = (values: (string | undefined)[]): string =>
    match(values, ([]: []) => "empty", ([, second]: [undefined, string]) => second, (_: (string | undefined)[]) => "other");
console.log(describe([]), describe([, "b"]), describe(["a", "b"]), names === [, "b"], names === ["a", "b"]);

// Patterns
const [, second, , fourth = "none"] = ["a", "b", "c"];
const [filled = "default", one] = [, 1];
const skip = ([, value]: [string, bigint]): bigint => value;
const skipAll = ([, ,]: string[], [, [, inner]]: [string, [string, string]]): string => inner;
console.log(second, fourth, filled, one, skip(["a", 1]), skipAll([], ["a", ["b", "c"]]));
for (const [, value] of [["a", 1], ["b", 2]] as const) console.log(value);


//// [staticArrayHoles.js]
import { console as __console, equal as __equal } from "./ts-static-runtime.mjs";
// A hole in an array literal means the same as `undefined`, in its type and in the emitted code. A hole in a pattern skips an element.
const xs = [1n, void 0, 2n];
const texts = xs.map(x => "x");
console.log(xs, texts, __equal(xs, [1n, undefined, 2n]));
for (const text of texts)
    console.log(text === "x");
const names = [void 0, "b"];
console.log(names, BigInt(names.filter(name => true).length), [void 0,], BigInt([void 0, void 0,].length), ["a", void 0, "b",]);
// Tuples
const pair = [void 0, 1n];
const first = [void 0, 1n];
const last = ["a", void 0,];
const constant = [void 0, 1n];
const same = constant;
console.log(pair, first, last, same, BigInt(same.length) === 2n);
// Conversions of the other elements
const doubles = [1, void 0, 2];
const mixed = [void 0, 1];
const inRecord = { values: [void 0, 0.5, void 0, 1] };
const wide = { x: 1n, y: 2n };
const points = __convert_1([wide, void 0, wide]);
const functions = [__label_1(() => 1n, 0), void 0, __label_1((name) => name, 1)];
console.log(doubles, mixed, inRecord, points, BigInt(functions.length));
// Spreads, arguments and generic functions
const collect = (...values) => values;
const identity = (value) => value;
const around = (value) => [void 0, value, void 0,];
const version = (value) => Array.isArray(value) ? ((all) => [void 0, ...all])(value) : ((one) => [one, void 0,])(value);
console.log([...[void 0, 1n], void 0, 2n], collect(...[void 0, 1n]), identity([void 0, 1n]), around("a"), version(1n), version([1n, 2n]));
// Comparisons and `match`
const describe = (values) => values.length <= 0 ? (([]) => "empty")(values) : values.length > 1 && values.length <= 2 && values["0"] === void 0 && typeof values["1"] === "string" ? (([, second]) => second)(values) : ((_) => "other")(values);
__console.log(describe([]), describe([void 0, "b"]), describe(["a", "b"]), __equal(names, [void 0, "b"]), __equal(names, ["a", "b"]));
// Patterns
const [, second, , fourth = "none"] = ["a", "b", "c"];
const [filled = "default", one] = [void 0, 1n];
const skip = ([, value]) => value;
const skipAll = ([, ,], [, [, inner]]) => inner;
__console.log(second, fourth, filled, one, skip(["a", 1n]), skipAll([], ["a", ["b", "c"]]));
for (const [, value] of [["a", 1n], ["b", 2n]])
    console.log(value);
function __convert_1(v) {
    return v.map(__convert_2);
}
function __convert_2(v) {
    return typeof v === "object" ? __convert_3(v) : v;
}
function __convert_3(v) {
    return { x: v.x };
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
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

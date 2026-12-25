//// [tests/cases/static/staticBigintPlaces.ts] ////

//// [staticBigintPlaces.ts]
// The places where a `bigint` literal meets an expected `double`.
const n = 3;
const args = [1, 2] as const;
const xs: double[] = [1, 2];

const defaults = (x: double = 3, { y = 4 }: { y?: double } = {}): double[] => [x, y];
const { a, b = 3 }: { a: double; b?: double } = { a: 3 };
const shorthand: { n: double } = { n };
console.log(defaults(), defaults(1, { y: 2 }), a, b, shorthand);

const add = (x: double, y: double): double => x + y;
const rest = (...values: double[]): bigint => values.length;
console.log(add(...args), add(1, n), rest(1, 2, 3), rest(...args), [...xs, 3, ...args] satisfies double[]);

const call = (f: (x: double) => double): double => f(2);
console.log(call(x => 3), call(x => x * 2), call(x => x > 1 ? 1 : x));

const orThree = (v?: double): double => v ?? 3;
const nonZero = (v: double): double => v !== 0.0 ? v : 3;
const satisfied: double = 3 satisfies double;
console.log(orThree(), orThree(2), nonZero(0), satisfied, (3 satisfies double) * 1.5);

// The numbers in a value of a type parameter depend on the type argument.
const open = <T extends 1 | 2>(v: T): double => v;
const openRecord = <T extends { x: 1 | 2 }>(v: T): { x: double } => v;
const openOperand = <T extends 1 | 2>(v: T): double => v * 1.5;
console.log(open(2), openRecord({ x: 1 }), openOperand(2));

// A `bigint` and a `double` can be told apart.
const kind = (v: double | bigint): string => match(v, (b: bigint) => `bigint ${b}`, d => `double ${d}`);
const whole: bigint = 5;
console.log(kind(whole), kind(1.5), match(3, b => b));

// The rest element of a tuple differs, although both have the same index signature.
const tail = (v: [bigint, double, ...2[]]): [bigint, double, ...double[]] => v;
console.log(tail([1, 1.5, 2, 2]));


//// [staticBigintPlaces.js]
import { console as __console } from "./ts-static-runtime.mjs";
// The places where a `bigint` literal meets an expected `double`.
const n = 3n;
const args = [1n, 2n];
const xs = [1, 2];
const defaults = (x = 3, { y = 4 } = {}) => [x, y];
const { a, b = 3 } = { a: 3 };
const shorthand = __convert_1({ n });
console.log(defaults(), defaults(1, { y: 2 }), a, b, shorthand);
const add = (x, y) => x + y;
const rest = (...values) => BigInt(values.length);
console.log(add(...__convert_2(args)), add(1, Number(n)), rest(1, 2, 3), rest(...__convert_2(args)), [...xs, 3, ...__convert_3(args)]);
const call = (f) => f(2);
console.log(call(__convert_4(x => 3n)), call(x => x * 2), call(__convert_5(x => x > 1n ? 1n : x)));
const orThree = (v) => v ?? 3;
const nonZero = (v) => v !== 0.0 ? v : 3;
const satisfied = 3;
console.log(orThree(), orThree(2), nonZero(0), satisfied, 3 * 1.5);
// The numbers in a value of a type parameter depend on the type argument.
const open = (v) => Number(v);
const openRecord = (v) => __convert_6(v);
const openOperand = (v) => Number(v) * 1.5;
console.log(open(2n), openRecord({ x: 1n }), openOperand(2n));
// A `bigint` and a `double` can be told apart.
const kind = (v) => typeof v === "bigint" ? ((b) => `bigint ${b}`)(v) : (d => `double ${d}`)(v);
const whole = 5n;
__console.log(kind(whole), kind(1.5), (v_1 => (b => b)(v_1))(3n));
// The rest element of a tuple differs, although both have the same index signature.
const tail = (v) => __convert_7(v);
console.log(tail([1n, 1.5, 2n, 2n]));
function __convert_1(v) {
    return { n: Number(v.n) };
}
function __convert_2(v) {
    return v.map((e, i) => i === 0 ? Number(e) : i === 1 ? Number(e) : e);
}
function __convert_3(v) {
    return v.map((e, i) => i === 0 ? Number(e) : i === 1 ? Number(e) : e);
}
function __convert_4(f) {
    return a1 => Number(f(a1));
}
function __convert_5(f) {
    return a1 => Number(f(a1));
}
function __convert_6(v) {
    return { x: Number(v.x) };
}
function __convert_7(v) {
    return v.map((e, i) => i === 0 ? e : i === 1 ? e : Number(e));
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

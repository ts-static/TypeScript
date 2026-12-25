//// [tests/cases/static/staticArrayLiteralNumbers.ts] ////

//// [staticArrayLiteralNumbers.ts]
// In an array literal, a whole number becomes what the declared type of the elements says, whatever the other elements are.
type Number = bigint | double;
type Entry = { a: Number };

const kind = (v: Number | decimal): string => match(v, (n: bigint) => `bigint ${n}`, (n: double) => `double ${n}`, (n: decimal) => `decimal ${n}`);
const kinds = (vs: (Number | decimal)[]): string => vs.map(kind).join(", ");
const kindsOf = (vs: Entry[]): string => vs.map(({ a }) => kind(a)).join(", ");
const same = <T>(v: T): T => v;
const half = same<double>(0.5);
const seven = same<bigint>(7);
const price = same<decimal>(2.5);
const one = 1;
const ones: 1[] = [1];
const record: { a: 1 } = { a: 1 };

// Literals with the same value
const afterDouble: Number[] = [1.0, 1];
const beforeDouble: Number[] = [1, 1.0];
const withDecimal: (bigint | decimal)[] = [1.0, 1];
const decimalFirst: (decimal | double)[] = [1.0, 1];
const doubleFirst: (double | bigint)[] = [1, 1.0, 1];
const onlyDouble: double[] = [1.0, 1, one];
console.log(kinds(afterDouble), "|", kinds(beforeDouble), "|", kinds(withDecimal), "|", kinds(decimalFirst), "|", kinds(doubleFirst), "|", kinds(onlyDouble));

// Other expressions
const variables: Number[] = [1.0, one, (1), ...ones, ...[1, 2]];
const afterVariable: Number[] = [half, 1];
const absorbed: Number[] = [half, seven, 1];
const absorbedDouble: (double | bigint)[] = [seven, half, 1];
const absorbedDecimal: (bigint | decimal)[] = [price, seven, 1];
const absorbedSpread: Number[] = [half, seven, ...ones];
console.log(kinds(variables), "|", kinds(afterVariable), "|", kinds(absorbed), "|", kinds(absorbedDouble), "|", kinds(absorbedDecimal), "|", kinds(absorbedSpread));

const afterDecimal: (Number | decimal)[] = [price, 1.5, 1];
const absorbedAfterDecimal: (double | decimal)[] = [price, half, 1.5, 1];
console.log(kinds(afterDecimal), "|", kinds(absorbedAfterDecimal));

// Records
const records: Entry[] = [{ a: 1.0 }, { a: 1 }, record, { a: one }];
const absorbedRecords: Entry[] = [{ a: half }, { a: seven }, { a: 1 }];
const separate: ({ a: bigint } | { a: double })[] = [{ a: 1.0 }, { a: 1 }];
const twoNumbers: { a: Number; b: double }[] = [{ a: 1.0, b: 1 }, { a: 1, b: 1.0 }, { a: 1, b: 1 }];
console.log(kindsOf(records), "|", kindsOf(absorbedRecords), "|", kindsOf(separate), "|", kindsOf(twoNumbers), "|", kinds(twoNumbers.map(({ b }) => b)));

// Functions with labels
type Handler = { a: Number; f: ((v: string) => string) | ((v: bigint) => bigint) };
const handlers: Handler[] = [{ a: 1.0, f: (v: string) => v }, { a: 1, f: (v: string) => v + "!" }, { a: 1, f: (v: bigint) => v + 1 }];
console.log(kindsOf(handlers), handlers.map(({ f }) => match(f, (g: (v: string) => string) => g("text"), (g: (v: bigint) => bigint) => `${g(1)}`)));

// Nested, and in other places
const nested: Number[][] = [[1.0], [1], [1.0, 1]];
const nestedDouble: (double | bigint)[][] = [[1.0], [1], [1.0, 1]];
const nestedRecords: { x: Entry }[][] = [[{ x: { a: 1.0 } }, { x: { a: 1 } }], [{ x: { a: 1 } }]];
const inRecord: { xs: Number[] } = { xs: [1.0, 1] };
const count = (...lists: Number[][]): string => lists.map(kinds).join("; ");
const generic = <T>(v: T): Entry[] => {
    const list: { v: T; a: Number }[] = [{ v, a: 1.0 }, { v, a: 1 }];
    return list;
};
const inferred: Number[] = same([1.0, 1]);
console.log(nested.map(kinds), nestedDouble.map(kinds), nestedRecords.map(v => kindsOf(v.map(({ x }) => x))), kinds(inRecord.xs), "|", count([1.0, 1], [1, 1.0]), "|", kindsOf(generic("x")), "|", kinds(inferred));

// `console.log` expects no type, and `satisfies` declares one.
console.log([1.5, 2], [[half, seven, 1]], [half, 3, ...ones] satisfies double[]);

// Without a declared type, the first member of the union takes the literal.
const list = [1.5, 2];
const listOfVariables = [half, seven, 1];
console.log(kinds(list), "|", kinds(listOfVariables));


//// [staticArrayLiteralNumbers.js]
import { console as __console, toDecimal as __toDecimal } from "./ts-static-runtime.mjs";
const kind = (v) => typeof v === "bigint" ? ((n) => `bigint ${n}`)(v) : typeof v === "number" ? ((n) => `double ${n}`)(v) : ((n) => `decimal ${n}`)(v);
const kinds = (vs) => vs.map(kind).join(", ");
const kindsOf = (vs) => vs.map(({ a }) => kind(a)).join(", ");
const same = (v) => v;
const half = same(0.5);
const seven = same(7n);
const price = same(__toDecimal(2.5));
const one = 1n;
const ones = [1n];
const record = { a: 1n };
// Literals with the same value
const afterDouble = [1.0, 1n];
const beforeDouble = [1n, 1.0];
const withDecimal = [__toDecimal(1.0), 1n];
const decimalFirst = [__toDecimal(1.0), __toDecimal(1n)];
const doubleFirst = [1, 1.0, 1];
const onlyDouble = [1.0, 1, Number(one)];
__console.log(kinds(afterDouble), "|", kinds(beforeDouble), "|", kinds(withDecimal), "|", kinds(decimalFirst), "|", kinds(doubleFirst), "|", kinds(onlyDouble));
// Other expressions
const variables = [1.0, one, (1n), ...ones, ...[1n, 2n]];
const afterVariable = [half, 1n];
const absorbed = [half, seven, 1n];
const absorbedDouble = [seven, half, 1];
const absorbedDecimal = [price, seven, 1n];
const absorbedSpread = [half, seven, ...ones];
__console.log(kinds(variables), "|", kinds(afterVariable), "|", kinds(absorbed), "|", kinds(absorbedDouble), "|", kinds(absorbedDecimal), "|", kinds(absorbedSpread));
const afterDecimal = [price, 1.5, 1n];
const absorbedAfterDecimal = [price, half, 1.5, 1];
__console.log(kinds(afterDecimal), "|", kinds(absorbedAfterDecimal));
// Records
const records = [{ a: 1.0 }, { a: 1n }, record, { a: one }];
const absorbedRecords = [{ a: half }, { a: seven }, { a: 1n }];
const separate = [{ a: 1.0 }, { a: 1n }];
const twoNumbers = [{ a: 1.0, b: 1 }, { a: 1n, b: 1.0 }, { a: 1n, b: 1 }];
__console.log(kindsOf(records), "|", kindsOf(absorbedRecords), "|", kindsOf(separate), "|", kindsOf(__convert_1(twoNumbers)), "|", kinds(twoNumbers.map(({ b }) => b)));
const handlers = __convert_5([{ a: 1.0, f: (v) => v }, __convert_3({ a: 1n, f: (v) => v + "!" }), __convert_4({ a: 1n, f: (v) => v + 1n })]);
__console.log(kindsOf(__convert_8(handlers)), handlers.map(({ f }) => f.label === 0 ? ((g) => g("text"))(f) : ((g) => `${g(1n)}`)(f)));
// Nested, and in other places
const nested = [[1.0], [1n], [1.0, 1n]];
const nestedDouble = [[1.0], [1], [1.0, 1]];
const nestedRecords = [[{ x: { a: 1.0 } }, { x: { a: 1n } }], [{ x: { a: 1n } }]];
const inRecord = { xs: [1.0, 1n] };
const count = (...lists) => lists.map(kinds).join("; ");
const generic = (v) => {
    const list = [{ v, a: 1.0 }, { v, a: 1n }];
    return __convert_10(list);
};
const inferred = same([1.0, 1n]);
console.log(nested.map(kinds), nestedDouble.map(kinds), nestedRecords.map(v => kindsOf(v.map(({ x }) => x))), kinds(inRecord.xs), "|", count([1.0, 1n], [1n, 1.0]), "|", kindsOf(generic("x")), "|", kinds(inferred));
// `console.log` expects no type, and `satisfies` declares one.
console.log([1.5, 2], [[half, seven, 1]], [half, 3, ...__convert_12(ones)]);
// Without a declared type, the first member of the union takes the literal.
const list = [1.5, 2];
const listOfVariables = [half, seven, 1];
__console.log(kinds(list), "|", kinds(listOfVariables));
function __convert_1(v) {
    return v.map(__convert_2);
}
function __convert_2(v) {
    return { a: v.a };
}
function __convert_3(v) {
    return { a: v.a, f: __label_1(v.f, 0) };
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_4(v) {
    return { a: v.a, f: __label_1(v.f, 1) };
}
function __convert_5(v) {
    return v.map(__convert_6);
}
function __convert_6(v) {
    return typeof v.a === "number" ? __convert_7(v) : v;
}
function __convert_7(v) {
    return { a: v.a, f: __label_1(v.f, 0) };
}
function __convert_8(v) {
    return v.map(__convert_9);
}
function __convert_9(v) {
    return { a: v.a };
}
function __convert_10(v) {
    return v.map(__convert_11);
}
function __convert_11(v) {
    return { a: v.a };
}
function __convert_12(v) {
    return v.map(Number);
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

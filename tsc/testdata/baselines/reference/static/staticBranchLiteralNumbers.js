//// [tests/cases/static/staticBranchLiteralNumbers.ts] ////

//// [staticBranchLiteralNumbers.ts]
// In a conditional expression, `??`, `||` and `&&`, a literal becomes what the declared type says, whatever the other branch is.
type Number = bigint | double;
type Entry = { a: Number };

const kind = (v: Number | decimal): string => match(v, (n: bigint) => `bigint ${n}`, (n: double) => `double ${n}`, (n: decimal) => `decimal ${n}`);
const kinds = (vs: (Number | decimal)[]): string => vs.map(kind).join(", ");
const kindsOf = (vs: Entry[]): string => vs.map(({ a }) => kind(a)).join(", ");
const same = <T>(v: T): T => v;
const yes = same<boolean>(true);
const no = same<boolean>(false);
const half = same<double>(0.5);
const seven = same<bigint>(7);
const price = same<decimal>(2.5);
const one = 1;
const record: { a: 1 } = { a: 1 };

// Conditional expressions
const afterDouble: Number = no ? 1.0 : 1;
const beforeDouble: Number = yes ? 1 : 1.0;
const afterVariable: Number = no ? half : 1;
const constant: Number = no ? half : one;
const doubleFirst: double | bigint = no ? seven : 1;
const onlyDouble: double = no ? half : 1;
const nestedBranches: Number = no ? half : no ? 1.0 : (yes ? 1 : seven);
console.log(kinds([afterDouble, beforeDouble, afterVariable, constant]), "|", kinds([doubleFirst, onlyDouble]), "|", kind(nestedBranches));

const withDecimal: bigint | decimal = no ? price : 1;
const doubleOrDecimal: double | decimal = no ? price : 1.5;
const decimalFirst: decimal | double = no ? half : 1.5;
console.log(kinds([withDecimal, doubleOrDecimal, decimalFirst]));

// Records
const records: Entry = no ? { a: 1.0 } : { a: 1 };
const afterRecord: Entry = no ? { a: half } : { a: 1 };
const constantRecord: Entry = no ? { a: half } : record;
const separate: { a: bigint } | { a: double } = no ? { a: half } : { a: 1 };
const inRecord: Entry = { a: no ? half : 1 };
console.log(kindsOf([records, afterRecord, constantRecord, separate, inRecord]));

// Arrays
const elements: Number[] = [1.0, yes ? 1 : 2.0, no ? half : 1, no ? 2.0 : 1];
const lists: Number[] = no ? [half] : [1, 1.0];
const listOfRecords: Entry[] = [{ a: half }, no ? { a: half } : { a: 1 }];
const spread: Number[] = [half, ...no ? [half] : [1]];
console.log(kinds(elements), "|", kinds(lists), "|", kindsOf(listOfRecords), "|", kinds(spread));

// Other operators
const missing = same<double | undefined>(undefined);
const missingRecord = same<{ a: double } | undefined>(undefined);
const maybeOne = same<1 | undefined>(1);
const maybeRecord = same<{ a: 1 } | undefined>({ a: 1 });
const nullish: Number = missing ?? 1;
const nullishChain: Number = missing ?? missing ?? 1;
const nullishLeft: Number = maybeOne ?? half;
const nullishConditional: Number = missing ?? (no ? half : 1);
const nullishRecord: Entry = missingRecord ?? { a: 1 };
const nullishRecordLeft: Entry = maybeRecord ?? { a: half };
console.log(kinds([nullish, nullishChain, nullishLeft, nullishConditional]), "|", kindsOf([nullishRecord, nullishRecordLeft]));

// Other places with a declared type
const argument = (v: Number): string => kind(v);
const result = (b: boolean): Number => b ? half : 1;
const block = (b: boolean): Number => {
    return b ? half : 1;
};
const parameter = (v: Number = no ? half : 1): string => kind(v);
const generic = <T>(v: T, b: boolean): { v: T; a: Number } => b ? { v, a: half } : { v, a: 1 };
const inferred: Number = same(no ? half : 1);
console.log(argument(no ? half : 1), "|", kinds([result(false), block(false)]), "|", parameter(), "|", kind(generic("x", false).a), "|", kind(inferred));

// Functions with labels
type Handler = { a: Number; f: ((v: string) => string) | ((v: bigint) => bigint) };
const handlers: Handler[] = [yes, no].map((b): Handler => b ? { a: half, f: (v: string) => v } : { a: 1, f: (v: bigint) => v + 1 });
console.log(kindsOf(handlers), handlers.map(({ f }) => match(f, (g: (v: string) => string) => g("text"), (g: (v: bigint) => bigint) => `${g(1)}`)));

// Without a declared type, the first member of the union takes the literal. `console.log` expects no type.
const literals = no ? 1.5 : 1;
const variable = no ? half : 1;
const withoutType = missing ?? 1;
console.log(kinds([literals, variable, withoutType]), no ? half : 1, missing ?? 1, { a: no ? half : 1 }, [no ? half : 1], same(no ? half : 1));

// The type of the left side isn't a declared type for the right one.
const maybeSeven = same<bigint | undefined>(undefined);
const maybeNumber = same<Number | undefined>(undefined);
const maybeEntry = same<{ a: bigint } | undefined>(undefined);
const afterBigint = maybeSeven ?? (no ? half : 1);
const afterNumber = maybeNumber ?? (no ? half : 1);
const afterEntry = maybeEntry ?? { a: no ? half : 1 };
const afterNumberDeclared: Number = maybeNumber ?? (no ? half : 1);
console.log(kinds([afterBigint, afterNumber, afterEntry.a]), "|", kind(afterNumberDeclared));


//// [staticBranchLiteralNumbers.js]
import { console as __console, toDecimal as __toDecimal } from "./ts-static-runtime.mjs";
const kind = (v) => typeof v === "bigint" ? ((n) => `bigint ${n}`)(v) : typeof v === "number" ? ((n) => `double ${n}`)(v) : ((n) => `decimal ${n}`)(v);
const kinds = (vs) => vs.map(kind).join(", ");
const kindsOf = (vs) => vs.map(({ a }) => kind(a)).join(", ");
const same = (v) => v;
const yes = same(true);
const no = same(false);
const half = same(0.5);
const seven = same(7n);
const price = same(__toDecimal(2.5));
const one = 1n;
const record = { a: 1n };
// Conditional expressions
const afterDouble = no ? 1.0 : 1n;
const beforeDouble = yes ? 1n : 1.0;
const afterVariable = no ? half : 1n;
const constant = no ? half : one;
const doubleFirst = no ? seven : 1;
const onlyDouble = no ? half : 1;
const nestedBranches = no ? half : no ? 1.0 : (yes ? 1n : seven);
__console.log(kinds([afterDouble, beforeDouble, afterVariable, constant]), "|", kinds([doubleFirst, onlyDouble]), "|", kind(nestedBranches));
const withDecimal = no ? price : 1n;
const doubleOrDecimal = no ? price : 1.5;
const decimalFirst = no ? half : __toDecimal(1.5);
console.log(kinds([withDecimal, doubleOrDecimal, decimalFirst]));
// Records
const records = no ? { a: 1.0 } : { a: 1n };
const afterRecord = no ? { a: half } : { a: 1n };
const constantRecord = no ? { a: half } : record;
const separate = no ? { a: half } : { a: 1n };
const inRecord = { a: no ? half : 1n };
console.log(kindsOf([records, afterRecord, constantRecord, separate, inRecord]));
// Arrays
const elements = [1.0, yes ? 1n : 2.0, no ? half : 1n, no ? 2.0 : 1n];
const lists = no ? [half] : [1n, 1.0];
const listOfRecords = [{ a: half }, no ? { a: half } : { a: 1n }];
const spread = [half, ...no ? [half] : [1n]];
__console.log(kinds(elements), "|", kinds(lists), "|", kindsOf(listOfRecords), "|", kinds(spread));
// Other operators
const missing = same(undefined);
const missingRecord = same(undefined);
const maybeOne = same(1n);
const maybeRecord = same({ a: 1n });
const nullish = missing ?? 1n;
const nullishChain = missing ?? missing ?? 1n;
const nullishLeft = maybeOne ?? half;
const nullishConditional = missing ?? (no ? half : 1n);
const nullishRecord = missingRecord ?? { a: 1n };
const nullishRecordLeft = maybeRecord ?? { a: half };
__console.log(kinds([nullish, nullishChain, nullishLeft, nullishConditional]), "|", kindsOf([nullishRecord, nullishRecordLeft]));
// Other places with a declared type
const argument = (v) => kind(v);
const result = (b) => b ? half : 1n;
const block = (b) => {
    return b ? half : 1n;
};
const parameter = (v = no ? half : 1n) => kind(v);
const generic = (v, b) => b ? { v, a: half } : { v, a: 1n };
const inferred = same(no ? half : 1n);
__console.log(argument(no ? half : 1n), "|", kinds([result(false), block(false)]), "|", parameter(), "|", kind(generic("x", false).a), "|", kind(inferred));
const handlers = [yes, no].map((b) => __convert_1(b ? { a: half, f: (v) => v } : { a: 1n, f: (v) => v + 1n }));
__console.log(kindsOf(__convert_4(handlers)), handlers.map(({ f }) => f.label === 0 ? ((g) => g("text"))(f) : ((g) => `${g(1n)}`)(f)));
// Without a declared type, the first member of the union takes the literal. `console.log` expects no type.
const literals = no ? 1.5 : 1n;
const variable = no ? half : 1n;
const withoutType = missing ?? 1n;
__console.log(kinds([literals, variable, withoutType]), no ? half : 1n, missing ?? 1n, { a: no ? half : 1n }, [no ? half : 1], same(no ? half : 1n));
// The type of the left side isn't a declared type for the right one.
const maybeSeven = same(undefined);
const maybeNumber = same(undefined);
const maybeEntry = same(undefined);
const afterBigint = maybeSeven ?? (no ? half : 1n);
const afterNumber = maybeNumber ?? (no ? half : 1n);
const afterEntry = maybeEntry ?? { a: no ? half : 1n };
const afterNumberDeclared = maybeNumber ?? (no ? half : 1n);
__console.log(kinds([afterBigint, afterNumber, afterEntry.a]), "|", kind(afterNumberDeclared));
function __convert_1(v) {
    return typeof v.a === "number" ? __convert_3(v) : __convert_2(v);
}
function __convert_2(v) {
    return { a: v.a, f: __label_1(v.f, 1) };
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_3(v) {
    return { a: v.a, f: __label_1(v.f, 0) };
}
function __convert_4(v) {
    return v.map(__convert_5);
}
function __convert_5(v) {
    return { a: v.a };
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

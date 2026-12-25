//// [tests/cases/static/staticOptionalUndefined.ts] ////

//// [staticOptionalUndefined.ts]
// An optional property accepts `undefined`, and is left out then. A required one has to be present, also if it is `undefined`.

const note = (s: string, b: boolean): { note?: string } => ({ note: b ? s : undefined });
console.log(note("s", true), note("s", false));
const over = (o: { y?: double }): { y: double } => ({ y: 1.5, ...o });
console.log(over({}), over({ y: undefined }), over({ y: 2.5 }));

// `y?: T | undefined` means the same as `y?: T`.
type Y = { y?: double | undefined };
const y: { y?: double } = ((v: Y): Y => v)({ y: undefined });
const { y: read = 1.5 } = y;
console.log(y, read, { y: undefined } === y);
type Always = { y?: undefined; x: double };
const always: Always = { y: undefined, x: 1.5 };
console.log(always);
const partial: Partial<{ y: double | undefined }> = { y: undefined };
const required: Required<Y> = { y: 1.5 };
type Partial<T> = { [K in keyof T]?: T[K] };
type Required<T> = { [K in keyof T]-?: T[K] };
console.log(partial, required);

// Inside of other values, and in functions.
const nested = (v: { a: { y: double | undefined; z: 1 }[] }): { a: { y?: double }[] } => v;
console.log(nested({ a: [{ y: undefined, z: 1 }, { y: 1.5, z: 1 }] }));
const call = (f: (v: { y: double | undefined }) => { y?: double }): { y?: double } => f({ y: undefined });
console.log(call((v: { y?: double }): { y: double | undefined } => ({ y: v.y })));
const inUnion = (v: { k: "a"; y: double | undefined } | { k: "b"; y: string }): { k: "a"; y?: double } | { k: "b"; y: string } => v;
console.log(inUnion({ k: "a", y: undefined }), inUnion({ k: "a", y: 1.5 }), inUnion({ k: "b", y: "y" }));
const chosen = (v: { y: "a" | "b" | undefined; z: 1 }): { y: "a"; z: 1 } | { y?: "b" } => v;
console.log(chosen({ y: undefined, z: 1 }), chosen({ y: "a", z: 1 }), chosen({ y: "b", z: 1 }));
const kept = (v: { y: undefined; z: 1 } | { y?: double }): { y: undefined } | { y?: double } => v;
console.log(kept({ y: undefined, z: 1 }), kept({}), kept({ y: 1.5 }));
// `r` is never present in a value of the first member.
const never = (v: { p?: double; r?: undefined } | { p?: string; r: "c" }): { p?: double; r?: undefined } | { p?: string } => v;
console.log(never({ r: "c" }), never({ p: "p", r: "c" }), never({ p: 1.5 }), never({ r: undefined }));

// The entries of a dictionary are left out, unless its type mentions `undefined`.
type Doubles = { [key: string]: double };
const entries = (v: { a: double | undefined; b?: double }): Doubles => v;
console.log(entries({ a: undefined }), entries({ a: 1.5, b: 2.5 }));
const all = (v: { [key: string]: double | undefined }): Doubles => v;
console.log(all({ a: undefined, b: 1.5 }));
const entry = (v: { a: double | undefined; [key: string]: double | undefined }): { a?: double } => v;
console.log(entry({ a: undefined }), entry({ a: 1.5, b: 1.5 }));
const keeps = (v: { a: double | undefined }): { [key: string]: double | undefined } => v;
console.log(keeps({ a: undefined }), { a: undefined });

// Generic code, where a type argument can contain `undefined`.
type Box<T> = { y?: T };
const box = <T>(v: T): Box<T> => ({ y: v });
console.log(box<double | undefined>(undefined), box<double | undefined>(1.5), box("s"));
const unbox = (v: Box<double | undefined>): Box<double> => v;
console.log(unbox({ y: undefined }));
const wide = (v: { y: double | undefined; z: 1 }): { y?: double } => v;
const boxFunction = <T>(f: () => T): Box<() => T> => ({ y: f });
console.log(wide({ y: undefined, z: 1 }), boxFunction(() => 1.5).y?.());

// A match agrees with the conversions.
const isUndefined = <T>(v: T) => match(v, (o: { y: undefined }) => o, rest => "rest");
console.log(isUndefined({ x: 2.5 }), isUndefined({ y: undefined, x: 2.5 }), isUndefined({ y: 1.5 }));
const orUndefined = <T>(v: T) => match(v, (o: { y: double | undefined }) => o, rest => "rest");
console.log(orUndefined({ x: 2.5 }), orUndefined({ y: undefined, x: 2.5 }), orUndefined({ y: 1.5 }), orUndefined({ y: "y" }));
const isOptional = <T>(v: T) => match(v, (o: { y?: double }) => o, rest => "rest");
console.log(isOptional({ x: 2.5 }), isOptional({ y: undefined, x: 2.5 }), isOptional({ y: 1.5 }), isOptional({ y: "y" }));
const isDoubles = <T>(v: T) => match(v, (o: Doubles) => o, rest => "rest");
console.log(isDoubles({ a: undefined, b: 1.5 }), isDoubles({ a: "a" }));
const states = (v: { y: double | undefined } | { x: 1 }) => match(v, (o: { y: double }) => "double", (o: { y: undefined }) => "undefined", rest => "missing");
console.log(states({ y: 1.5 }), states({ y: undefined }), states({ x: 1 }));
const first = (v: { x: { w: 1.5 } | double } | null) => match(v, (o: { x: double } | { y: undefined }) => o, rest => "rest");
console.log(first({ x: 2.5 }), first({ x: { w: 1.5 } }));

export {};


//// [staticOptionalUndefined.js]
// An optional property accepts `undefined`, and is left out then. A required one has to be present, also if it is `undefined`.
import { Class as __Class, equal as __equal } from "./ts-static-runtime.mjs";
const note = (s, b) => __convert_1(({ note: b ? s : undefined }));
console.log(note("s", true), note("s", false));
const over = (o) => ({ y: 1.5, ...o });
console.log(over({}), over(__convert_2({ y: undefined })), over({ y: 2.5 }));
const y = ((v) => v)(__convert_3({ y: undefined }));
const { y: read = 1.5 } = y;
console.log(y, read, __equal({ y: undefined }, y));
const always = __convert_4({ y: undefined, x: 1.5 });
console.log(always);
const partial = __convert_5({ y: undefined });
const required = { y: 1.5 };
console.log(partial, required);
// Inside of other values, and in functions.
const nested = (v) => __convert_6(v);
console.log(nested({ a: [{ y: undefined, z: 1n }, { y: 1.5, z: 1n }] }));
const call = (f) => f({ y: undefined });
console.log(call(__convert_9((v) => ({ y: v.y }))));
const inUnion = (v) => __convert_12(v);
console.log(inUnion({ k: "a", y: undefined }), inUnion({ k: "a", y: 1.5 }), inUnion({ k: "b", y: "y" }));
const chosen = (v) => __convert_14(v);
console.log(chosen({ y: undefined, z: 1n }), chosen({ y: "a", z: 1n }), chosen({ y: "b", z: 1n }));
const kept = (v) => __convert_16(v);
console.log(kept({ y: undefined, z: 1n }), kept({}), kept({ y: 1.5 }));
// `r` is never present in a value of the first member.
const never = (v) => __convert_18(v);
console.log(never({ r: "c" }), never({ p: "p", r: "c" }), never({ p: 1.5 }), never(__convert_20({ r: undefined })));
const entries = (v) => __convert_21(v);
console.log(entries({ a: undefined }), entries({ a: 1.5, b: 2.5 }));
const all = (v) => __convert_22(v);
console.log(all({ a: undefined, b: 1.5 }));
const entry = (v) => __convert_23(v);
console.log(entry({ a: undefined }), entry({ a: 1.5, b: 1.5 }));
const keeps = (v) => v;
console.log(keeps({ a: undefined }), { a: undefined });
const box = (v) => __convert_24(({ y: v }));
console.log(box(undefined), box(1.5), box("s"));
const unbox = (v) => v;
console.log(unbox(__convert_25({ y: undefined })));
const wide = (v) => __convert_26(v);
const boxFunction = (f) => ({ y: f });
console.log(wide({ y: undefined, z: 1n }), boxFunction(() => 1.5).y?.());
// A match agrees with the conversions.
const isUndefined = (v) => typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof __Class) && Object.hasOwn(v, "y") && v.y === void 0 ? ((o) => o)(__convert_27(v)) : (rest => "rest")(v);
console.log(isUndefined({ x: 2.5 }), isUndefined({ y: undefined, x: 2.5 }), isUndefined({ y: 1.5 }));
const orUndefined = (v) => typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof __Class) && Object.hasOwn(v, "y") && (v.y === void 0 || typeof v.y === "number") ? ((o) => o)(__convert_28(v)) : (rest => "rest")(v);
console.log(orUndefined({ x: 2.5 }), orUndefined({ y: undefined, x: 2.5 }), orUndefined({ y: 1.5 }), orUndefined({ y: "y" }));
const isOptional = (v) => typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof __Class) && (v.y === void 0 || typeof v.y === "number") ? ((o) => o)(__convert_29(v)) : (rest => "rest")(v);
console.log(isOptional({ x: 2.5 }), isOptional({ y: undefined, x: 2.5 }), isOptional({ y: 1.5 }), isOptional({ y: "y" }));
const isDoubles = (v) => typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof __Class) && Object.entries(v).every(([k, e]) => e === void 0 || typeof e === "number") ? ((o) => o)(__convert_30(v)) : (rest => "rest")(v);
console.log(isDoubles({ a: undefined, b: 1.5 }), isDoubles({ a: "a" }));
const states = (v) => typeof v.y === "number" ? ((o) => "double")(v) : Object.hasOwn(v, "y") ? ((o) => "undefined")(v) : (rest => "missing")(v);
console.log(states({ y: 1.5 }), states({ y: undefined }), states({ x: 1n }));
const first = (v) => v !== null && typeof v.x === "number" ? ((o) => o)(v) : (rest => "rest")(v);
console.log(first({ x: 2.5 }), first({ x: { w: 1.5 } }));
function __convert_1(v) {
    return { ...(v.note !== void 0 && { note: v.note }) };
}
function __convert_2(v) {
    return {};
}
function __convert_3(v) {
    return {};
}
function __convert_4(v) {
    return { x: v.x };
}
function __convert_5(v) {
    return {};
}
function __convert_6(v) {
    return { a: __convert_7(v.a) };
}
function __convert_7(v) {
    return v.map(__convert_8);
}
function __convert_8(v) {
    return { ...(v.y !== void 0 && { y: v.y }) };
}
function __convert_9(f) {
    return a1 => __convert_11(f(__convert_10(a1)));
}
function __convert_10(v) {
    return { ...(v.y !== void 0 && { y: v.y }) };
}
function __convert_11(v) {
    return { ...(v.y !== void 0 && { y: v.y }) };
}
function __convert_12(v) {
    return v.k === "a" ? __convert_13(v) : v;
}
function __convert_13(v) {
    return { k: v.k, ...(v.y !== void 0 && { y: v.y }) };
}
function __convert_14(v) {
    return typeof v.y === "string" && v.y === "a" ? v : __convert_15(v);
}
function __convert_15(v) {
    return { ...(v.y !== void 0 && { y: v.y }) };
}
function __convert_16(v) {
    return Object.hasOwn(v, "z") ? __convert_17(v) : v;
}
function __convert_17(v) {
    return { y: v.y };
}
function __convert_18(v) {
    return !Object.hasOwn(v, "r") ? v : __convert_19(v);
}
function __convert_19(v) {
    return { ...(Object.hasOwn(v, "p") && { p: v.p }) };
}
function __convert_20(v) {
    return {};
}
function __convert_21(v) {
    return Object.fromEntries(Object.entries(v).filter(([k, e]) => e !== void 0).map(([k, e]) => [k, e]));
}
function __convert_22(v) {
    return Object.fromEntries(Object.entries(v).filter(([k, e]) => e !== void 0).map(([k, e]) => [k, e]));
}
function __convert_23(v) {
    return { ...(v.a !== void 0 && { a: v.a }) };
}
function __convert_24(v) {
    return { ...(v.y !== void 0 && { y: v.y }) };
}
function __convert_25(v) {
    return {};
}
function __convert_26(v) {
    return { ...(v.y !== void 0 && { y: v.y }) };
}
function __convert_27(v) {
    return { y: v.y };
}
function __convert_28(v) {
    return { y: v.y };
}
function __convert_29(v) {
    return { ...(Object.hasOwn(v, "y") && v.y !== void 0 && { y: v.y }) };
}
function __convert_30(v) {
    return Object.fromEntries(Object.entries(v).filter(([k, e]) => e !== void 0).map(([k, e]) => [k, e]));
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

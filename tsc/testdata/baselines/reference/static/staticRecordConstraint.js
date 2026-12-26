//// [tests/cases/static/staticRecordConstraint.ts] ////

//// [staticRecordConstraint.ts]
// `T extends {}` accepts only records and dictionaries, as the type `{}` does. `<T>` accepts every value.

type Named = { [key: string]: string };
const forget = <T extends {}>(v: T): {} => v;
const same = <T extends {}>(v: T): T => v;
const names: Named = { a: "x" };
console.log(forget({ a: 1 }), forget<Named>(names), same({ a: 1 }), same<Named>(names), same({}));

// Without the constraint, a literal widens next to a `T` that can be a number.
const isPair = <T extends Data>(v: string | [T, 2], w: string | [bigint, 2.0]): boolean => v === w;
const one: bigint = 1;
console.log(isPair<bigint>([one, 2], [one, 2.0]));
const isThree = <T extends Data>(v: T | undefined): boolean => v === 3;
console.log(isThree(3.0), isThree(3), isThree(4), isThree({ a: 3 }));
const isText = <T extends Data>(v: T, text: string): boolean => v === text;
console.log(isText("a", "a"), isText({ a: "a" }, "a"));

// `{}` as one of several types
const kind = <T extends {} | string | double>(v: T): string => match(v, (s: string) => "text", (d: double) => "number", (r: {}) => "record");
console.log(kind("a"), kind(1), kind(1.5), kind({}), kind({ a: 1 }));

// Optional properties, nested types, and constraints that depend on each other
const withSize = <T extends { size?: double }>(v: T): double => v.size ?? 1.0;
console.log(withSize({}), withSize({ size: 2 }), withSize({ size: 2.5, name: "x" }));
const inner = <T extends { a: {}; f: () => {} }>(v: T): T => v;
console.log(inner({ a: { b: 1 }, f: () => ({}) }).a);
const list = <T extends {}[]>(v: T): T => v;
console.log(list([]), list([{ a: 1 }]));
const second = <U, T extends U>(u: U, t: T): T => t;
console.log(second<{}, { a: 1 }>({}, { a: 1 }), second<string, "a">("b", "a"));
const passed = <T extends { x: 1 }, U extends T>(v: T, w: U): {}[] => [forget(v), forget(w)];
console.log(passed({ x: 1 }, { x: 1 }));
const either = <T extends string | bigint>(v: { a: T }): { a: string | bigint } => v;
console.log(either({ a: "x" }), either({ a: 1 }));

// Type arguments of types
type Box<T extends {}> = { v: T };
type Default<T extends {} = { a: bigint }> = { v: T };
const box: Box<{ a: bigint }> = { v: { a: 1 } };
const byDefault: Default = box;
console.log(byDefault);

// `never` satisfies every constraint.
const none = <T extends {}>(): T[] => [];
console.log(none<never>());
const noBox: Box<never>[] = [];
console.log(noBox);

// The value is a record, so it can be spread, and an empty record is part of every mapped type.
const withY = <T extends {}>(v: T) => ({ ...v, y: 2.0 });
console.log(withY({ x: 1 }), withY({ y: "replaced", x: 1 }), withY({}));
const measured = <T extends { length: bigint }>(v: T) => ({ ...v, unit: "cm" });
console.log(measured({ length: 2, width: 3 }));
type Partially<T> = { [P in keyof T]?: T[P] };
const nothing = <T extends {}>(): Partially<T> => ({});
console.log(nothing<{ a: 1 }>());
const byName = <T extends {}>(v: T): string => match(v, (r: { name: string }) => r.name, rest => "none");
console.log(byName({ name: "x", age: 1 }), byName({ name: 1 }), byName({}));

// After a comparison with `undefined` or `null`, the value can still be of every kind.
const isDefinedThree = <T extends Data>(v: T | undefined): boolean => v !== undefined && v === 3;
console.log(isDefinedThree(3.0), isDefinedThree(3), isDefinedThree(undefined));
const isPresentThree = <T extends Data>(v: T): boolean => v !== undefined && v !== null && v === 3;
console.log(isPresentThree(3.0), isPresentThree(3), isPresentThree(null));
const isSame = <T extends Data>(v: T, w: T): boolean => v !== null && v === w;
console.log(isSame(3.0, 3.0), isSame("a", "a"), isSame({ a: 1 }, { a: 1 }), isSame({ a: 1 }, { a: 2 }));
const describe = <T>(v: T | undefined): string => v !== undefined ? match(v, (s: string) => "text", (r: {}) => "record", rest => "other") : "missing";
console.log(describe("a"), describe({ a: 1 }), describe([1]), describe(1), describe(undefined));
const present = <T>(v: Unmatched<T, undefined | null>): string => match(v, (s: string) => "text", (r: {}) => "record", rest => "other");
console.log(present<string>("a"), present<{ a: bigint }>({ a: 1 }), present<bigint[]>([1]));

// So a default value keeps the type of a value that is there.
const orEmpty = <T>(v: T | undefined) => v ?? {};
const text: string | {} = orEmpty("a");
const record: {} = orEmpty({ a: 1 });
console.log(text, record, orEmpty(undefined));

export {};


//// [staticRecordConstraint.js]
// `T extends {}` accepts only records and dictionaries, as the type `{}` does. `<T>` accepts every value.
import { Class as __Class, console as __console, equal as __equal, equalLiteral as __equalLiteral } from "./ts-static-runtime.mjs";
const forget = (v) => __convert_1(v);
const same = (v) => v;
const names = { a: "x" };
console.log(forget({ a: 1n }), forget(names), same({ a: 1n }), same(names), same({}));
// Without the constraint, a literal widens next to a `T` that can be a number.
const isPair = (v, w) => __equal(v, w, { "1": (a, b) => a == b });
const one = 1n;
console.log(isPair([one, 2n], [one, 2.0]));
const isThree = (v) => __equalLiteral(v, 3n);
console.log(isThree(3.0), isThree(3n), isThree(4n), isThree({ a: 3n }));
const isText = (v, text) => v === text;
console.log(isText("a", "a"), isText({ a: "a" }, "a"));
// `{}` as one of several types
const kind = (v) => typeof v === "string" ? ((s) => "text")(v) : typeof v === "number" ? ((d) => "number")(v) : ((r) => "record")(__convert_2(v));
__console.log(kind("a"), kind(1), kind(1.5), kind({}), kind({ a: 1n }));
// Optional properties, nested types, and constraints that depend on each other
const withSize = (v) => v.size ?? 1.0;
console.log(withSize({}), withSize({ size: 2 }), withSize({ size: 2.5, name: "x" }));
const inner = (v) => v;
console.log(inner({ a: { b: 1n }, f: () => ({}) }).a);
const list = (v) => v;
console.log(list([]), list([{ a: 1n }]));
const second = (u, t) => t;
console.log(second({}, { a: 1n }), second("b", "a"));
const passed = (v, w) => [forget(v), forget(w)];
console.log(passed({ x: 1n }, { x: 1n }));
const either = (v) => v;
console.log(either({ a: "x" }), either({ a: 1n }));
const box = { v: { a: 1n } };
const byDefault = box;
console.log(byDefault);
// `never` satisfies every constraint.
const none = () => [];
console.log(none());
const noBox = [];
console.log(noBox);
// The value is a record, so it can be spread, and an empty record is part of every mapped type.
const withY = (v) => ({ ...v, y: 2.0 });
console.log(withY({ x: 1n }), withY({ y: "replaced", x: 1n }), withY({}));
const measured = (v) => ({ ...v, unit: "cm" });
console.log(measured({ length: 2n, width: 3n }));
const nothing = () => ({});
console.log(nothing());
const byName = (v) => typeof v.name === "string" ? ((r) => r.name)(__convert_3(v)) : (rest => "none")(v);
__console.log(byName({ name: "x", age: 1n }), byName({ name: 1n }), byName({}));
// After a comparison with `undefined` or `null`, the value can still be of every kind.
const isDefinedThree = (v) => v !== undefined && __equalLiteral(v, 3n);
console.log(isDefinedThree(3.0), isDefinedThree(3n), isDefinedThree(undefined));
const isPresentThree = (v) => v !== undefined && v !== null && __equalLiteral(v, 3n);
console.log(isPresentThree(3.0), isPresentThree(3n), isPresentThree(null));
const isSame = (v, w) => v !== null && __equal(v, w);
console.log(isSame(3.0, 3.0), isSame("a", "a"), isSame({ a: 1n }, { a: 1n }), isSame({ a: 1n }, { a: 2n }));
const describe = (v) => v !== undefined ? typeof v === "string" ? ((s) => "text")(v) : typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof __Class) ? ((r) => "record")(__convert_4(v)) : (rest => "other")(v) : "missing";
__console.log(describe("a"), describe({ a: 1n }), describe([1n]), describe(1n), describe(undefined));
const present = (v) => typeof v === "string" ? ((s) => "text")(v) : typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof __Class) ? ((r) => "record")(__convert_4(v)) : (rest => "other")(v);
__console.log(present("a"), present({ a: 1n }), present([1n]));
// So a default value keeps the type of a value that is there.
const orEmpty = (v) => v ?? {};
const text = orEmpty("a");
const record = __convert_5(orEmpty({ a: 1n }));
__console.log(text, record, orEmpty(undefined));
function __convert_1(v) {
    return {};
}
function __convert_2(v) {
    return {};
}
function __convert_3(v) {
    return { name: v.name };
}
function __convert_4(v) {
    return {};
}
function __convert_5(v) {
    return {};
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

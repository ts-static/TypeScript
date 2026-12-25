//// [tests/cases/static/staticInheritedPatterns.ts] ////

//// [staticInheritedPatterns.ts]
// A pattern gives `undefined` or the default value for a property that is missing, also if JavaScript objects inherit one.

type Dictionary = { [key: string]: string; };

const d: Dictionary = { a: "1" };
const { constructor, a, ["toString"]: s } = d;
console.log(constructor, a, s);
const { constructor: c1, ...others } = d;
console.log(c1, others, others["toString"]);
const { valueOf: v1 = "default" } = d;
console.log(v1);

const k = (name: string): string => name;
const { [k("constructor")]: c2 = "default", [k("a")]: a2 } = d;
console.log(c2, a2);
const dictionaries: { [key: string]: Dictionary; } = { a: { b: "b" } };
const none: Dictionary = {};
const { [k("a")]: { constructor: c5 = "default" } = none, [k("b")]: { toString: s5 } = none } = dictionaries;
console.log(c5, s5);
const { [k("a")]: { toUpperCase } = "none" } = { ...d, a: "abc" };
console.log(toUpperCase());

type Optional = { name: string; toString?: () => string; in?: { constructor?: string; }; };
const r: Optional = { name: "r" };
const { toString: t1, name } = r;
console.log(t1 === undefined, name);
const { in: { constructor: c3 = "inner" } = {}, ...rest } = r;
console.log(c3, rest.name, rest.toString === undefined);

// Parameters
const parameter = ({ constructor = "default" }: { constructor?: string; }): string => constructor;
console.log(parameter({}), parameter({ constructor: "c" }));
const withDefault = ({ constructor = "default" }: { constructor?: string; } = {}): string => constructor;
console.log(withDefault(), withDefault({ constructor: "c" }));

// Within arrays, records and dictionaries
const xs: Optional[] = [r, { name: "s", toString: () => "s" }];
for (const { toString: f, name: n } of xs) console.log(f?.(), n);
const [{ toString: t2 } = r, ...[{ toString: t3 } = r]] = xs;
console.log(t2 === undefined, t3?.());
const outer: { [key: string]: Optional; } = { r };
const { r: { toString: t4 } = r, constructor: { name: n2 } = r } = outer;
console.log(t4 === undefined, n2);

// Unions
const union = (v: { kind: "a"; constructor: string; } | { kind: "b"; constructor?: string; other: string; }): string | undefined => {
    const { kind, constructor } = v;
    return constructor;
};
console.log(union({ kind: "a", constructor: "c" }), union({ kind: "b", other: "o" }));

// Patterns that can't miss a property stay as they are.
const { constructor: c4 } = { constructor: "c" };
const { other } = d;
console.log(c4, other);

// Functions in the value get the labels of the variable, too.
type Function1 = (() => string) | (() => bigint);
const functions: { toString?: () => string; valueOf: () => bigint; } = { valueOf: () => 1 };
const { toString: f1, valueOf: f2 }: { toString?: Function1; valueOf?: Function1; } = functions;
console.log(f1 === undefined, f2?.());

export {};


//// [staticInheritedPatterns.js]
// A pattern gives `undefined` or the default value for a property that is missing, also if JavaScript objects inherit one.
import { console as __console } from "./ts-static-runtime.mjs";
const d = { a: "1" };
const { constructor, a, ["toString"]: s } = __convert_1(d);
__console.log(constructor, a, s);
const { constructor: c1, ...others } = __convert_2(d);
__console.log(c1, others, __get_1(others, "toString"));
const { valueOf: v1 = "default" } = __convert_3(d);
console.log(v1);
const k = (name) => name;
const { [k("constructor")]: c2 = "default", [k("a")]: a2 } = __convert_4(d);
__console.log(c2, a2);
const dictionaries = { a: { b: "b" } };
const none = {};
const { [k("a")]: { constructor: c5 = "default" } = __convert_5(none), [k("b")]: { toString: s5 } = __convert_6(none) } = __convert_7(dictionaries);
__console.log(c5, s5);
const { [k("a")]: { toUpperCase } = __convert_9("none") } = __convert_10({ ...d, a: "abc" });
console.log(toUpperCase());
const r = { name: "r" };
const { toString: t1, name } = __convert_13(r);
console.log(t1 === undefined, name);
const { in: { constructor: c3 = "inner" } = __convert_14({}), ...rest } = __convert_15(r);
__console.log(c3, rest.name, __get_1(rest, "toString") === undefined);
// Parameters
const parameter = (p_1) => {
    const { constructor = "default" } = __convert_17(p_1);
    return constructor;
};
__console.log(parameter({}), parameter({ constructor: "c" }));
const withDefault = (p_2) => {
    const { constructor = "default" } = __convert_18(p_2 === void 0 ? {} : p_2);
    return constructor;
};
__console.log(withDefault(), withDefault({ constructor: "c" }));
// Within arrays, records and dictionaries
const xs = [r, { name: "s", toString: () => "s" }];
for (const { toString: f, name: n } of __convert_19(xs))
    __console.log(f?.(), n);
const [{ toString: t2 } = __convert_21(r), ...[{ toString: t3 } = __convert_22(r)]] = __convert_23(xs);
console.log(t2 === undefined, t3?.());
const outer = { r };
const { r: { toString: t4 } = __convert_26(r), constructor: { name: n2 } = r } = __convert_27(outer);
console.log(t4 === undefined, n2);
// Unions
const union = (v) => {
    const { kind, constructor } = __convert_29(v);
    return constructor;
};
__console.log(union({ kind: "a", constructor: "c" }), union({ kind: "b", other: "o" }));
// Patterns that can't miss a property stay as they are.
const { constructor: c4 } = { constructor: "c" };
const { other } = d;
__console.log(c4, other);
const functions = { valueOf: () => 1n };
const { toString: f1, valueOf: f2 } = __convert_32(__convert_31(functions));
console.log(f1 === undefined, f2?.());
function __convert_1(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "constructor") && { constructor: v.constructor }), ...(Object.hasOwn(v, "a") && { a: v.a }), ...(Object.hasOwn(v, "toString") && { toString: v.toString }) };
}
function __convert_2(v) {
    return { __proto__: null, ...v };
}
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
function __convert_3(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "valueOf") && { valueOf: v.valueOf }) };
}
function __convert_4(v) {
    return { __proto__: null, ...v };
}
function __convert_5(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "constructor") && { constructor: v.constructor }) };
}
function __convert_6(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "toString") && { toString: v.toString }) };
}
function __convert_7(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, __convert_8(e)])) };
}
function __convert_8(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "constructor") && { constructor: v.constructor }), ...(Object.hasOwn(v, "toString") && { toString: v.toString }) };
}
function __convert_9(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __bind_1(v, name) {
    const f = v?.[name];
    return f === void 0 || Object.hasOwn(v, name) ? f : f.bind(v);
}
function __convert_10(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? __convert_12(e) : __convert_11(e)])) };
}
function __convert_11(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_12(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_13(v) {
    return { __proto__: null, name: v.name, ...(Object.hasOwn(v, "toString") && { toString: v.toString }) };
}
function __convert_14(v) {
    return { __proto__: null };
}
function __convert_15(v) {
    return { name: v.name, ...(Object.hasOwn(v, "toString") && { toString: v.toString }), ...(Object.hasOwn(v, "in") && { in: __convert_16(v.in) }) };
}
function __convert_16(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "constructor") && { constructor: v.constructor }) };
}
function __convert_17(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "constructor") && { constructor: v.constructor }) };
}
function __convert_18(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "constructor") && { constructor: v.constructor }) };
}
function __convert_19(v) {
    return v.map(__convert_20);
}
function __convert_20(v) {
    return { __proto__: null, name: v.name, ...(Object.hasOwn(v, "toString") && { toString: v.toString }) };
}
function __convert_21(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "toString") && { toString: v.toString }) };
}
function __convert_22(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "toString") && { toString: v.toString }) };
}
function __convert_23(v) {
    return v.map((e, i) => i === 0 ? __convert_25(e) : i === 1 ? __convert_24(e) : e);
}
function __convert_24(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "toString") && { toString: v.toString }) };
}
function __convert_25(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "toString") && { toString: v.toString }) };
}
function __convert_26(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "toString") && { toString: v.toString }) };
}
function __convert_27(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "r") && { r: __convert_28(v.r) }), ...(Object.hasOwn(v, "constructor") && { constructor: v.constructor }) };
}
function __convert_28(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "toString") && { toString: v.toString }) };
}
function __convert_29(v) {
    return v.kind === "b" ? __convert_30(v) : v;
}
function __convert_30(v) {
    return { __proto__: null, kind: v.kind, ...(Object.hasOwn(v, "constructor") && { constructor: v.constructor }) };
}
function __convert_31(v) {
    return { ...(Object.hasOwn(v, "toString") && { toString: __label_1(v.toString, 0) }), valueOf: __label_1(__get_1(v, "valueOf"), 1) };
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_32(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "toString") && { toString: v.toString }), ...(Object.hasOwn(v, "valueOf") && { valueOf: v.valueOf }) };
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

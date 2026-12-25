//// [tests/cases/static/staticVersionReads.ts] ////

//// [staticVersionReads.ts]
// A property is read from a value of type T. The result has the type that the constraint gives it, for every type argument.

type A = { tag: "a"; q?: { p: { x?: string } } };
type B = { tag: "b"; q: { p: { tag: "a"; x: string } | { tag: "b"; x: string }; t: string } };

const access = <T extends A | B>(v: T) => v.q;
const element = <T extends A | B>(v: T) => v["q"];
const variable = <T extends A | B>(v: T) => {
    const { q } = v;
    return q;
};
const parameter = <T extends A | B>({ q }: T) => q;
const narrowed = <T extends A | B>(v: T | undefined) => v === undefined ? undefined : v.q;
const chain = <T extends { r?: A | B }>(v: T) => v.r?.q;

// The property can be missing.
const none: A = { tag: "a" };
console.log(access(none), element(none), variable(none), parameter(none), narrowed(none), chain({ r: none }), chain({}));

const b: B = { tag: "b", q: { p: { tag: "a", x: "x" }, t: "t" } };
console.log(access(b), element(b), variable(b), parameter(b), narrowed(b), chain({ r: b }));

// Properties that the constraint doesn't declare are dropped.
const more = { tag: "a", q: { p: { x: "x", y: "y" }, z: "z" } } as const;
console.log(access(more), element(more), variable(more), parameter(more), narrowed(more), chain({ r: more }));

// The type argument says which function it is.
type F = (() => string) | (() => bigint);
const read = <T extends { f: () => string } | { f: () => bigint }>(v: T): F => v.f;
const call = (f: F) => match(f, (g: () => string) => `string ${g()}`, (g: () => bigint) => `bigint ${g()}`);
console.log(call(read({ f: () => "s" })), call(read({ f: () => 1 })));

export {};


//// [staticVersionReads.js]
// A property is read from a value of type T. The result has the type that the constraint gives it, for every type argument.
import { console as __console } from "./ts-static-runtime.mjs";
const access = (v) => v.q;
const access_1 = (v) => __convert_1(v.q);
const access_2 = (v) => __convert_4(v.q);
const element = (v) => v["q"];
const element_1 = (v) => __convert_1(v["q"]);
const element_2 = (v) => __convert_4(v["q"]);
const variable = (v) => {
    const { q } = __convert_7(v);
    return q;
};
const parameter = ({ q }) => q;
const parameter_1 = ({ q }) => __convert_1(q);
const parameter_2 = ({ q }) => __convert_4(q);
const narrowed = (v) => v === undefined ? undefined : v.q;
const narrowed_1 = (v) => v === undefined ? undefined : __convert_14(v.q);
const narrowed_2 = (v) => v === undefined ? undefined : __convert_15(v.q);
const chain = (v) => v.r?.q;
const chain_1 = (v) => __convert_16(v.r?.q);
const chain_2 = (v) => __convert_17(v.r?.q);
// The property can be missing.
const none = { tag: "a" };
console.log(access(none), element(none), variable(none), parameter(none), narrowed(none), chain({ r: none }), chain({}));
const b = { tag: "b", q: { p: { tag: "a", x: "x" }, t: "t" } };
console.log(access_1(b), element_1(b), variable(b), parameter_1(b), narrowed_1(b), chain_1({ r: b }));
// Properties that the constraint doesn't declare are dropped.
const more = { tag: "a", q: { p: { x: "x", y: "y" }, z: "z" } };
console.log(access_2(more), element_2(more), variable(more), parameter_2(more), narrowed_2(more), chain_2({ r: more }));
const read = (v) => __label_1(v.f, 0);
const read_1 = (v) => __label_1(v.f, 1);
const call = (f) => f.label === 0 ? ((g) => `string ${g()}`)(f) : ((g) => `bigint ${g()}`)(f);
__console.log(call(read({ f: () => "s" })), call(read_1({ f: () => 1n })));
function __convert_1(v) {
    return typeof v === "object" ? __convert_2(v) : v;
}
function __convert_2(v) {
    return { p: __convert_3(v.p) };
}
function __convert_3(v) {
    return { x: v.x };
}
function __convert_4(v) {
    return typeof v === "object" ? __convert_5(v) : v;
}
function __convert_5(v) {
    return { p: __convert_6(v.p) };
}
function __convert_6(v) {
    return { x: v.x };
}
function __convert_7(v) {
    return v.tag === "a" ? __convert_11(v) : __convert_8(v);
}
function __convert_8(v) {
    return { tag: v.tag, q: __convert_9(v.q) };
}
function __convert_9(v) {
    return { p: __convert_10(v.p), t: v.t };
}
function __convert_10(v) {
    return { tag: v.tag, x: v.x };
}
function __convert_11(v) {
    return { tag: v.tag, ...(Object.hasOwn(v, "q") && { q: __convert_12(v.q) }) };
}
function __convert_12(v) {
    return { p: __convert_13(v.p) };
}
function __convert_13(v) {
    return { ...(Object.hasOwn(v, "x") && { x: v.x }) };
}
function __convert_14(v) {
    return typeof v === "object" ? __convert_2(v) : v;
}
function __convert_15(v) {
    return typeof v === "object" ? __convert_5(v) : v;
}
function __convert_16(v) {
    return typeof v === "object" ? __convert_2(v) : v;
}
function __convert_17(v) {
    return typeof v === "object" ? __convert_5(v) : v;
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

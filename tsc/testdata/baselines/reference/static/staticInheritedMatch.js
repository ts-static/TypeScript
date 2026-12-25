//// [tests/cases/static/staticInheritedMatch.ts] ////

//// [staticInheritedMatch.ts]
// `match` and conversions don't mistake an inherited property for one of the value.

type Dictionary = { [key: string]: string; };

const parsed = JSON.parse('{ "a": "1", "__proto__": "p" }');
match(
    parsed,
    (v: Dictionary) => {
        const { constructor, a, __proto__: p, ...rest } = v;
        console.log(v["constructor"], v["toString"], v["__proto__"], constructor, a, p, rest);
    },
    v => console.log("other"),
);
match(
    JSON.parse("{}"),
    (v: { constructor: Json; }) => console.log("constructor", v.constructor),
    (v: { __proto__: Json; }) => console.log("__proto__"),
    v => console.log("other"),
);

// Handlers with a pattern
match(d(), ({ constructor }) => console.log(constructor));
function d(): Dictionary { return {}; }

type A = { constructor: string; } | { b: string; };
const byProperty = (v: A): string => match(v, (v: { constructor: string; }) => v.constructor, ({ b }) => b);
console.log(byProperty({ constructor: "c" }), byProperty({ b: "b" }));

type B = { toString?: () => string; } | { toString: string; };
const byContents = (v: B): string => match(v, (v: { toString: string; }) => v.toString, v => v.toString?.() ?? "missing");
console.log(byContents({}), byContents({ toString: "s" }), byContents({ toString: () => "f" }));

type C = { constructor?: { x: bigint; }; y: string; } | { constructor: { z: string; }; };
const byPart = (v: C): string => match(v, (v: { constructor: { z: string; }; }) => v.constructor.z, v => v.y);
console.log(byPart({ y: "y" }), byPart({ constructor: { z: "z" } }), byPart({ constructor: { x: 1 }, y: "y" }));

// A missing property doesn't fit `undefined`.
const undefinedPart = (v: { [key: string]: string | bigint; }): string => match(v, (v: { constructor: "b" | undefined; }) => {
    console.log(v);
    return v.constructor ?? "missing";
}, v => "other");
console.log(undefinedPart({}), undefinedPart({ constructor: "b" }), undefinedPart({ constructor: 1 }));
const optionalPart = (v: { [key: string]: string | bigint; }): string => match(v, (v: { constructor?: "b"; }) => v.constructor ?? "missing", v => "other");
console.log(optionalPart({}), optionalPart({ constructor: "b" }), optionalPart({ constructor: 1 }));

// Conversions
const convert = (v: { a: string; constructor?: string; b: bigint; }): { a: string; constructor?: string; } => v;
console.log(convert({ a: "a", b: 1 }), convert({ a: "a", constructor: "c", b: 1 }));
const choose = (v: { valueOf?: { p: string; q: string; } | null; z: string; }): { valueOf: { p: string; }; z: string; } | { valueOf?: null; } => v;
console.log(choose({ z: "z" }), choose({ valueOf: null, z: "z" }), choose({ valueOf: { p: "p", q: "q" }, z: "z" }));
const prototype = (v: { __proto__?: { x: string; y: string; }; z: string; }): { __proto__?: { x: string; }; } => v;
console.log(prototype({ z: "z" }), prototype({ __proto__: { x: "x", y: "y" }, z: "z" }).__proto__);

export {};


//// [staticInheritedMatch.js]
// `match` and conversions don't mistake an inherited property for one of the value.
import { Class as __Class, JSON as __JSON, console as __console, decimal as __decimal } from "./ts-static-runtime.mjs";
const parsed = __JSON.parse('{ "a": "1", "__proto__": "p" }');
typeof parsed === "object" && parsed !== null && !Array.isArray(parsed) && !(parsed instanceof __Class) && Object.entries(parsed).every(([k, e]) => typeof e === "string") ? ((v) => {
    const { constructor, a, __proto__: p, ...rest } = __convert_1(v);
    __console.log(__get_1(v, "constructor"), __get_1(v, "toString"), __get_1(v, "__proto__"), constructor, a, p, rest);
})(parsed) : (v => console.log("other"))(parsed);
(v_1 => typeof v_1 === "object" && v_1 !== null && !Array.isArray(v_1) && !(v_1 instanceof __Class) && (__get_1(v_1, "constructor") === null || typeof __get_1(v_1, "constructor") === "string" || typeof __get_1(v_1, "constructor") === "boolean" || __get_1(v_1, "constructor") instanceof __decimal || Array.isArray(__get_1(v_1, "constructor")) || (typeof __get_1(v_1, "constructor") === "object" && __get_1(v_1, "constructor") !== null && !Array.isArray(__get_1(v_1, "constructor")) && !(__get_1(v_1, "constructor") instanceof __Class))) ? ((v) => console.log("constructor", v.constructor))(__convert_2(v_1)) : typeof v_1 === "object" && v_1 !== null && !Array.isArray(v_1) && !(v_1 instanceof __Class) && (__get_1(v_1, "__proto__") === null || typeof __get_1(v_1, "__proto__") === "string" || typeof __get_1(v_1, "__proto__") === "boolean" || __get_1(v_1, "__proto__") instanceof __decimal || Array.isArray(__get_1(v_1, "__proto__")) || (typeof __get_1(v_1, "__proto__") === "object" && __get_1(v_1, "__proto__") !== null && !Array.isArray(__get_1(v_1, "__proto__")) && !(__get_1(v_1, "__proto__") instanceof __Class))) ? ((v) => console.log("__proto__"))(__convert_3(v_1)) : (v => console.log("other"))(v_1))(__JSON.parse("{}"));
// Handlers with a pattern
(v_2 => ((p_1) => {
    const { constructor } = __convert_4(p_1);
    return console.log(constructor);
})(v_2))(d());
function d() { return {}; }
const byProperty = (v) => Object.hasOwn(v, "constructor") ? ((v) => v.constructor)(v) : (({ b }) => b)(v);
__console.log(byProperty({ constructor: "c" }), byProperty({ b: "b" }));
const byContents = (v) => Object.hasOwn(v, "toString") && typeof __get_1(v, "toString") === "string" ? ((v) => v.toString)(v) : (v => __get_1(v, "toString")?.() ?? "missing")(v);
__console.log(byContents({}), byContents({ toString: "s" }), byContents({ toString: () => "f" }));
const byPart = (v) => !Object.hasOwn(v, "y") ? ((v) => v.constructor.z)(v) : (v => v.y)(v);
__console.log(byPart({ y: "y" }), byPart({ constructor: { z: "z" } }), byPart({ constructor: { x: 1n }, y: "y" }));
// A missing property doesn't fit `undefined`.
const undefinedPart = (v) => Object.hasOwn(v, "constructor") && __get_1(v, "constructor") === "b" ? ((v) => {
    console.log(v);
    return v.constructor ?? "missing";
})(__convert_5(v)) : (v => "other")(v);
__console.log(undefinedPart({}), undefinedPart({ constructor: "b" }), undefinedPart({ constructor: 1n }));
const optionalPart = (v) => __get_1(v, "constructor") === void 0 || __get_1(v, "constructor") === "b" ? ((v) => __get_1(v, "constructor") ?? "missing")(__convert_6(v)) : (v => "other")(v);
__console.log(optionalPart({}), optionalPart({ constructor: "b" }), optionalPart({ constructor: 1n }));
// Conversions
const convert = (v) => __convert_7(v);
console.log(convert({ a: "a", b: 1n }), convert({ a: "a", constructor: "c", b: 1n }));
const choose = (v) => __convert_8(v);
console.log(choose({ z: "z" }), choose({ valueOf: null, z: "z" }), choose({ valueOf: { p: "p", q: "q" }, z: "z" }));
const prototype = (v) => __convert_12(v);
console.log(prototype({ z: "z" }), __get_1(prototype({ ["__proto__"]: { x: "x", y: "y" }, z: "z" }), "__proto__"));
function __convert_1(v) {
    return { __proto__: null, ...v };
}
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
function __convert_2(v) {
    return { constructor: __get_1(v, "constructor") };
}
function __convert_3(v) {
    return { ["__proto__"]: __get_1(v, "__proto__") };
}
function __convert_4(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "constructor") && { constructor: v.constructor }) };
}
function __convert_5(v) {
    return { constructor: __get_1(v, "constructor") };
}
function __convert_6(v) {
    return { ...(Object.hasOwn(v, "constructor") && { constructor: v.constructor }) };
}
function __convert_7(v) {
    return { a: v.a, ...(Object.hasOwn(v, "constructor") && { constructor: v.constructor }) };
}
function __convert_8(v) {
    return __get_1(v, "valueOf") !== null && typeof __get_1(v, "valueOf") === "object" ? __convert_10(v) : __convert_9(v);
}
function __convert_9(v) {
    return { ...(Object.hasOwn(v, "valueOf") && { valueOf: v.valueOf }) };
}
function __convert_10(v) {
    return { ...(Object.hasOwn(v, "valueOf") && { valueOf: __convert_11(v.valueOf) }), z: v.z };
}
function __convert_11(v) {
    return { p: v.p };
}
function __convert_12(v) {
    return { ...(Object.hasOwn(v, "__proto__") && { ["__proto__"]: __convert_13(v.__proto__) }) };
}
function __convert_13(v) {
    return { x: v.x };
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

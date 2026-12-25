//// [tests/cases/static/staticInheritedGeneric.ts] ////

//// [staticInheritedGeneric.ts]
// Generic functions also give `undefined` for a property that is missing.

type Dictionary = { [key: string]: string; };

const read = <T extends Dictionary>(v: T): string | undefined => v["constructor"];
const readByKey = <T extends Dictionary>(v: T, k: string): string | undefined => v[k];
console.log(read({}), read({ constructor: "c" }), readByKey({}, "toString"), readByKey({ toString: "s" }, "toString"));

const optional = <T extends { constructor?: string; }>(v: T): string | undefined => v.constructor;
console.log(optional({}), optional({ constructor: "c" }));

const byKey = <T, K extends keyof T>(v: T, k: K): T[K] => v[k];
console.log(byKey<{ constructor?: string; }, "constructor">({}, "constructor"), byKey({ constructor: "c" }, "constructor"));

const pattern = <T extends { a?: string; constructor?: string; }>(v: T): string | undefined => {
    const { constructor, ...rest } = v;
    console.log(match(rest, ({ a }: { a: string }) => a, ({ b }: { b: string }) => b, others => "others"));
    return constructor;
};
console.log(pattern({ a: "a" }), pattern({ constructor: "c", b: "b" }));
const parameter = <T extends { constructor?: string; }>({ constructor = "default" }: T): string => constructor;
console.log(parameter({}), parameter({ constructor: "c" }));
const computed = <T extends Dictionary>(v: T, k: string): string | undefined => {
    const { [k]: value } = v;
    return value;
};
console.log(computed({}, "constructor"), computed({ constructor: "c" }, "constructor"));
const loop = <T extends { toString?: string; }>(vs: T[]): void => {
    for (const { toString } of vs) console.log(toString);
};
loop([{}, { toString: "s" }]);

export {};


//// [staticInheritedGeneric.js]
// Generic functions also give `undefined` for a property that is missing.
import { Class as __Class, console as __console } from "./ts-static-runtime.mjs";
const read = (v) => __get_1(v, "constructor");
const readByKey = (v, k) => __get_1(v, k);
__console.log(read({}), read({ constructor: "c" }), readByKey({}, "toString"), readByKey({ toString: "s" }, "toString"));
const optional = (v) => __get_1(v, "constructor");
__console.log(optional({}), optional({ constructor: "c" }));
const byKey = (v, k) => __get_1(v, k);
__console.log(byKey({}, "constructor"), byKey({ constructor: "c" }, "constructor"));
const pattern = (v) => {
    const { constructor, ...rest } = __convert_1(v);
    console.log(typeof rest.a === "string" ? (({ a }) => a)(__convert_2(rest)) : typeof rest === "object" && rest !== null && !Array.isArray(rest) && !(rest instanceof __Class) && typeof rest.b === "string" ? (({ b }) => b)(__convert_3(rest)) : (others => "others")(rest));
    return constructor;
};
__console.log(pattern({ a: "a" }), pattern({ constructor: "c", b: "b" }));
const parameter = (p_1) => {
    const { constructor = "default" } = __convert_4(p_1);
    return constructor;
};
__console.log(parameter({}), parameter({ constructor: "c" }));
const computed = (v, k) => {
    const { [k]: value } = __convert_5(v);
    return value;
};
__console.log(computed({}, "constructor"), computed({ constructor: "c" }, "constructor"));
const loop = (vs) => {
    for (const { toString } of __convert_6(vs))
        console.log(toString);
};
loop([{}, { toString: "s" }]);
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
function __convert_1(v) {
    return { __proto__: null, ...v, ...(Object.hasOwn(v, "a") && { a: v.a }), ...(Object.hasOwn(v, "constructor") && { constructor: v.constructor }) };
}
function __convert_2(v) {
    return { a: v.a };
}
function __convert_3(v) {
    return { b: v.b };
}
function __convert_4(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "constructor") && { constructor: v.constructor }) };
}
function __convert_5(v) {
    return { __proto__: null, ...v };
}
function __convert_6(v) {
    return v.map(__convert_7);
}
function __convert_7(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "toString") && { toString: v.toString }) };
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

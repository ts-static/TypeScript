//// [tests/cases/static/staticMethods.ts] ////

//// [staticMethods.ts]
// Reading a method without calling it gives a function bound to its value.


export {};

const s = "abc";
const getName = (): string => { console.log("getName"); return "name"; };

// Calls are emitted as they are.
console.log(s.toUpperCase(), getName().toUpperCase(), (s.toUpperCase)(), s["toUpperCase"]());

// Properties
const upper = s.toUpperCase;
console.log(upper(), upper());
const once = getName().toUpperCase;
console.log(once(), once());
console.log((s.toUpperCase satisfies () => string)());
console.log([s.toUpperCase, "x".toUpperCase].length);
const run = (f: () => string): string => f();
console.log(run(s.toUpperCase), run(s["toUpperCase"]), run((s.toUpperCase)));

// Optional chains
const maybe = (v?: string): string => (v?.toUpperCase ?? (() => "none"))();
console.log(maybe("abc"), maybe());
const nested = (r?: { name: string; }): string => (r?.name.toUpperCase ?? (() => "none"))();
console.log(nested({ name: "abc" }), nested());
console.log(((v?: string) => v?.toUpperCase())("abc"));

// Variables
const { toUpperCase } = s;
const { toUpperCase: renamed } = getName();
console.log(toUpperCase(), renamed());
const { "toUpperCase": quoted, "0": first = "none" } = s;
console.log(quoted(), first);
const { name: { toUpperCase: ofName }, age } = { name: "abc", age: 3 };
console.log(ofName(), age);
const { name: { toUpperCase: ofOther }, ...others } = { name: "abc", age: 3, size: 1.5 };
console.log(ofOther(), others);
const [{ toUpperCase: ofFirst }, second] = ["abc", "def"] as const;
console.log(ofFirst(), second);
const names: string[] = ["abc", "def", "ghi"];
const [{ toUpperCase: ofElement } = "none", other = "none", ...rest] = names;
console.log(ofElement(), other, rest);
const [{ toUpperCase: ofCharacter } = "none", character = "none"] = [..."😀bc"];
console.log(ofCharacter(), character);

// Missing values and default values
const withDefault = ({ name: { toUpperCase } = "none" }: { name?: string; }): string => toUpperCase();
console.log(withDefault({ name: "abc" }), withDefault({}));
const dictionary: { [key: string]: string; } = { a: "abc" };
const { a: { toUpperCase: ofKey } = "none", b: { toUpperCase: ofMissing } = "none", c = "none" } = dictionary;
console.log(ofKey(), ofMissing(), c);

// Parameters
const parameter = ({ toUpperCase }: string): string => toUpperCase();
const parameterWithDefault = ({ toUpperCase }: string = "none"): string => toUpperCase();
function declared([{ toUpperCase }]: [string]): string { return toUpperCase(); }
console.log(parameter("abc"), parameterWithDefault(), parameterWithDefault("abc"), declared(["abc"]));
const matched = (v: string | null): string => match(v, (_: null) => "null", ({ toUpperCase }: string) => toUpperCase());
console.log(matched("abc"), matched(null));

// Loops
for (const { toUpperCase } of names) console.log(toUpperCase());
for (const { toUpperCase } of "ab") console.log(toUpperCase());
const pairs: [string, bigint][] = [["abc", 1]];
for (const [{ toUpperCase }, n] of pairs) console.log(toUpperCase(), n);

// Keys
const byKey = (v: string, key: "toUpperCase"): () => string => v[key];
console.log(byKey("abc", "toUpperCase")());
const { ["toUpperCase"]: computed } = s;
console.log(computed());

// Parts of an `Error`
const { message: { toUpperCase: ofMessage } } = new Error("abc");
console.log(ofMessage());


//// [staticMethods.js]
// Reading a method without calling it gives a function bound to its value.
import { Error as __Error, console as __console } from "./ts-static-runtime.mjs";
const s = "abc";
const getName = () => { console.log("getName"); return "name"; };
// Calls are emitted as they are.
__console.log(s.toUpperCase(), getName().toUpperCase(), (s.toUpperCase)(), s["toUpperCase"]());
// Properties
const upper = __bind_1(s, "toUpperCase");
__console.log(upper(), upper());
const once = __bind_1(getName(), "toUpperCase");
__console.log(once(), once());
console.log(s.toUpperCase());
console.log(BigInt([__bind_1(s, "toUpperCase"), __bind_1("x", "toUpperCase")].length));
const run = (f) => f();
__console.log(run(__bind_1(s, "toUpperCase")), run(__bind_1(s, "toUpperCase")), run((__bind_1(s, "toUpperCase"))));
// Optional chains
const maybe = (v) => (__bind_1(v, "toUpperCase") ?? (() => "none"))();
__console.log(maybe("abc"), maybe());
const nested = (r) => (__bind_1(r?.name, "toUpperCase") ?? (() => "none"))();
__console.log(nested({ name: "abc" }), nested());
console.log(((v) => v?.toUpperCase())("abc"));
// Variables
const { toUpperCase } = __convert_1(s);
const { toUpperCase: renamed } = __convert_2(getName());
__console.log(toUpperCase(), renamed());
const { "toUpperCase": quoted, "0": first = "none" } = __convert_3(s);
__console.log(quoted(), first);
const { name: { toUpperCase: ofName }, age } = __convert_4({ name: "abc", age: 3n });
__console.log(ofName(), age);
const { name: { toUpperCase: ofOther }, ...others } = __convert_6({ name: "abc", age: 3n, size: 1.5 });
__console.log(ofOther(), others);
const [{ toUpperCase: ofFirst }, second] = __convert_8(["abc", "def"]);
__console.log(ofFirst(), second);
const names = ["abc", "def", "ghi"];
const [{ toUpperCase: ofElement } = __convert_10("none"), other = "none", ...rest] = __convert_11(names);
__console.log(ofElement(), other, rest);
const [{ toUpperCase: ofCharacter } = __convert_13("none"), character = "none"] = __convert_14([..."😀bc"]);
__console.log(ofCharacter(), character);
// Missing values and default values
const withDefault = (p_1) => {
    const { name: { toUpperCase } = __convert_16("none") } = __convert_17(p_1);
    return toUpperCase();
};
__console.log(withDefault({ name: "abc" }), withDefault({}));
const dictionary = { a: "abc" };
const { a: { toUpperCase: ofKey } = __convert_19("none"), b: { toUpperCase: ofMissing } = __convert_20("none"), c = "none" } = __convert_21(dictionary);
__console.log(ofKey(), ofMissing(), c);
// Parameters
const parameter = (p_2) => {
    const { toUpperCase } = __convert_24(p_2);
    return toUpperCase();
};
const parameterWithDefault = (p_3) => {
    const { toUpperCase } = __convert_25(p_3 === void 0 ? "none" : p_3);
    return toUpperCase();
};
function declared(p_4) { const [{ toUpperCase }] = __convert_26(p_4); return toUpperCase(); }
__console.log(parameter("abc"), parameterWithDefault(), parameterWithDefault("abc"), declared(["abc"]));
const matched = (v) => v === null ? ((_) => "null")(v) : ((p_5) => {
    const { toUpperCase } = __convert_28(p_5);
    return toUpperCase();
})(v);
__console.log(matched("abc"), matched(null));
// Loops
for (const { toUpperCase } of __convert_29(names))
    console.log(toUpperCase());
for (const { toUpperCase } of __convert_31("ab"))
    console.log(toUpperCase());
const pairs = [["abc", 1n]];
for (const [{ toUpperCase }, n] of __convert_33(pairs))
    __console.log(toUpperCase(), n);
// Keys
const byKey = (v, key) => __bind_1(v, key);
console.log(byKey("abc", "toUpperCase")());
const { ["toUpperCase"]: computed } = __convert_36(s);
console.log(computed());
// Parts of an `Error`
const { message: { toUpperCase: ofMessage } } = __convert_37(new __Error("abc"));
console.log(ofMessage());
function __bind_1(v, name) {
    const f = v?.[name];
    return f === void 0 || Object.hasOwn(v, name) ? f : f.bind(v);
}
function __convert_1(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_2(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_3(v) {
    return { ...v, toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_4(v) {
    return { name: __convert_5(v.name), age: v.age };
}
function __convert_5(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_6(v) {
    return { name: __convert_7(v.name), age: v.age, size: v.size };
}
function __convert_7(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_8(v) {
    return v.map((e, i) => i === 0 ? __convert_9(e) : e);
}
function __convert_9(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_10(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_11(v) {
    return v.map((e, i) => i === 0 ? __convert_12(e) : e);
}
function __convert_12(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_13(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_14(v) {
    return v.map((e, i) => i === 0 ? __convert_15(e) : e);
}
function __convert_15(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_16(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_17(v) {
    return { ...(Object.hasOwn(v, "name") && { name: __convert_18(v.name) }) };
}
function __convert_18(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_19(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_20(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_21(v) {
    return { ...(Object.hasOwn(v, "a") && { a: __convert_22(v.a) }), ...(Object.hasOwn(v, "b") && { b: __convert_23(v.b) }), ...(Object.hasOwn(v, "c") && { c: v.c }) };
}
function __convert_22(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_23(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_24(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_25(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_26(v) {
    return v.map((e, i) => i === 0 ? __convert_27(e) : e);
}
function __convert_27(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_28(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_29(v) {
    return v.map(__convert_30);
}
function __convert_30(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_31(v) {
    return [...v].map(__convert_32);
}
function __convert_32(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_33(v) {
    return v.map(__convert_34);
}
function __convert_34(v) {
    return v.map((e, i) => i === 0 ? __convert_35(e) : e);
}
function __convert_35(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_36(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_37(v) {
    return { ...v, message: __convert_38(v.message) };
}
function __convert_38(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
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

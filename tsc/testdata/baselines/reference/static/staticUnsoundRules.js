//// [tests/cases/static/staticUnsoundRules.ts] ////

//// [staticUnsoundRules.ts]
// Programs that use a rule of TypeScript that isn't sound there, and that give true types here. They are listed in
// docs/ts-static/unsound-rules.md, with the other tests of such rules.

// Parameters that a conversion forgot can come back with another type, but not with a value.
const optional = (a?: string): { v: string | undefined } => ({ v: a });
const withoutOptional: () => { v: string | undefined } = optional;
const otherOptional: (a?: bigint) => { v: string | undefined } = withoutOptional;
console.log(otherOptional(1));

const rest = (...a: string[]): string[] => a;
const withoutRest: () => string[] = rest;
const otherRest: (...a: bigint[]) => string[] = withoutRest;
console.log(otherRest(1, 2));

// JavaScript also passes the index and the array to the callback of `map`.
const second = (a: string, b?: bigint): bigint => b ?? 7;
const all = (...a: string[]): string[] => a;
const byDefault = (a: string, b = "default"): string => b;
const generic = <T>(...a: T[]): T[] => a;
console.log(["x"].map(second), ["x"].map(all), ["x"].map(byDefault), ["x"].map(generic));

// A function that returns `void` really returns nothing.
const one: () => void = () => 1;
const inRecord: { f: () => void } = { f: () => "x" };
const call = <T>(f: () => T): T[] => [f()];
const each = (xs: bigint[], f: (x: bigint) => void) => xs.map(f);
console.log([one()] === [undefined], [inRecord.f()] === [undefined], call<void>(() => 1) === [undefined], call(one) === [undefined], each([1], x => x) === [undefined]);

// Mapped types over some keys of a type parameter
type Some<T, K extends keyof T> = { [P in K]: T[P] };
const pick = <T, K extends keyof T>(t: T, k: K): Some<T, K> => t;
const picked: { a: bigint } = pick({ a: 1, b: 2 }, "a");
const regained: { a: bigint; b?: string } = picked;
console.log(picked, regained);

// Intersections with a type parameter
const withoutB = <T>(t: T & { b?: bigint }): T => t;
const converted = withoutB<{ a: string }>({ a: "x", b: 1 });
const withOtherB: { a: string; b?: string } = converted;
console.log(converted, withOtherB);

const forgetA = <T extends { a: bigint; b: string }>(t: T): Omit<T, "a"> => t;
const otherA: { a?: string; b: string } = forgetA({ a: 1, b: "x" });
console.log(otherA);

// Conditional types that depend on a type parameter
type Kind<T> = { v: T extends string ? "s" : "n"; w: T };
const widen = (c: Kind<"a">): Kind<string> => c;
const either = <T>(x: T extends string ? "a" : "b"): "a" | "b" => x;
const constraint = <T>(x: T extends { a: infer U extends string } ? U : string): string => x;
console.log(widen({ v: "s", w: "a" }), either<string>("a"), constraint<{ a: "z" }>("z"));

// Equality narrows a variable to the values that both sides have, and a missing property equals `undefined`.
const same = (a: string | bigint, b: "x" | 1): "x" | 1 | undefined => a === b ? a : undefined;
const sameRecord = (a: { x?: bigint }, b: { x: bigint | undefined }): { x?: bigint } | undefined => a === b ? a : undefined;
console.log(same("x", "x"), same(1, 1), same(1, "x"), sameRecord({}, { x: undefined }));

// A property that a conversion dropped doesn't tell the members of a union apart.
type Union = { k: "a"; v: string } | { k?: undefined; v: bigint };
const declared: { k: string; v: bigint } = { k: "a", v: 1 };
const undeclared: { v: bigint } = declared;
const test = (u: Union): string => u.k === "a" ? u.v : "no";
console.log(test(undeclared));

// The elements after an optional one, where a required one follows
const spread = (a: [string?]): (string | bigint | undefined)[] => [...a, 1];
console.log(spread([]), spread(["x"]));

// A dictionary next to declared properties
const entry = (v: { a: string } & { [key: string]: string }, k: string): string | undefined => v[k];
console.log(entry({ a: "x", b: "y" }, "b"), entry({ a: "x" }, "b"));

// The type of a number in a template string
const large = (x: 1e21): "1e+21" => `${x}` as const;
const small = (x: 0.0000001): "1e-7" => `${x}` as const;
const zero = (x: -0.0): "0" => `${x}` as const;
console.log(large(1e21), small(0.0000001), zero(-0.0));

// Types of the library that the compiler looks up have no members, so a value loses its properties like for `{}`.
const asObject: Object = { a: 1 };
const asRegExp: RegExp = { a: 1 };
const fromObject: { a?: string } = asObject;
const fromRegExp: {} = asRegExp;
const constrained = <T extends Object>(v: T): {} => v;
console.log(fromObject, fromRegExp, constrained({ a: 1 }), constrained(1), constrained("a")); // {} each time


//// [staticUnsoundRules.js]
// Programs that use a rule of TypeScript that isn't sound there, and that give true types here. They are listed in
// docs/ts-static/unsound-rules.md, with the other tests of such rules.
import { console as __console, equal as __equal } from "./ts-static-runtime.mjs";
// Parameters that a conversion forgot can come back with another type, but not with a value.
const optional = (a) => ({ v: a });
const withoutOptional = __convert_1(optional);
const otherOptional = withoutOptional;
console.log(otherOptional(1n));
const rest = (...a) => a;
const withoutRest = __convert_2(rest);
const otherRest = withoutRest;
console.log(otherRest(1n, 2n));
// JavaScript also passes the index and the array to the callback of `map`.
const second = (a, b) => b ?? 7n;
const all = (...a) => a;
const byDefault = (a, b = "default") => b;
const generic = (...a) => a;
console.log(["x"].map(__convert_3(second)), ["x"].map(__convert_4(all)), ["x"].map(__convert_5(byDefault)), ["x"].map(__convert_6(generic)));
// A function that returns `void` really returns nothing.
const one = __convert_7(() => 1n);
const inRecord = __convert_8({ f: () => "x" });
const call = (f) => [f()];
const each = (xs, f) => xs.map(f);
console.log(__equal([one()], [undefined]), __equal([inRecord.f()], [undefined]), __equal(call(__convert_10(() => 1n)), [undefined]), __equal(call(one), [undefined]), __equal(each([1n], __convert_11(x => x)), [undefined]));
const pick = (t, k) => __convert_12(t);
const picked = pick({ a: 1n, b: 2n }, "a");
const regained = picked;
console.log(picked, regained);
// Intersections with a type parameter
const withoutB = (t) => __convert_13(t);
const converted = withoutB({ a: "x", b: 1n });
const withOtherB = converted;
console.log(converted, withOtherB);
const forgetA = (t) => __convert_14(t);
const otherA = forgetA({ a: 1n, b: "x" });
console.log(otherA);
const widen = (c) => c;
const either = (x) => x;
const constraint = (x) => x;
console.log(widen({ v: "s", w: "a" }), either("a"), constraint("z"));
// Equality narrows a variable to the values that both sides have, and a missing property equals `undefined`.
const same = (a, b) => a === b ? a : undefined;
const sameRecord = (a, b) => __equal(a, b) ? a : undefined;
console.log(same("x", "x"), same(1n, 1n), same(1n, "x"), sameRecord({}, { x: undefined }));
const declared = { k: "a", v: 1n };
const undeclared = __convert_15(declared);
const test = (u) => u.k === "a" ? u.v : "no";
console.log(test(undeclared));
// The elements after an optional one, where a required one follows
const spread = (a) => [...a, 1n];
console.log(spread([]), spread(["x"]));
// A dictionary next to declared properties
const entry = (v, k) => __get_1(v, k);
__console.log(entry({ a: "x", b: "y" }, "b"), entry({ a: "x" }, "b"));
// The type of a number in a template string
const large = (x) => `${x}`;
const small = (x) => `${x}`;
const zero = (x) => `${x}`;
console.log(large(1e21), small(0.0000001), zero(-0.0));
// Types of the library that the compiler looks up have no members, so a value loses its properties like for `{}`.
const asObject = __convert_16({ a: 1n });
const asRegExp = __convert_17({ a: 1n });
const fromObject = asObject;
const fromRegExp = asRegExp;
const constrained = (v) => __convert_18(v);
console.log(fromObject, fromRegExp, constrained({ a: 1n }), constrained(1n), constrained("a")); // {} each time
function __convert_1(f) {
    return () => f();
}
function __convert_2(f) {
    return () => f();
}
function __convert_3(f) {
    return a1 => f(a1);
}
function __convert_4(f) {
    return a1 => f(a1);
}
function __convert_5(f) {
    return a1 => f(a1);
}
function __convert_6(f) {
    return a1 => f(a1);
}
function __convert_7(f) {
    return () => { f(); };
}
function __convert_8(v) {
    return { f: __convert_9(v.f) };
}
function __convert_9(f) {
    return () => { f(); };
}
function __convert_10(f) {
    return () => { f(); };
}
function __convert_11(f) {
    return a1 => { f(a1); };
}
function __convert_12(v) {
    return { a: v.a };
}
function __convert_13(v) {
    return { a: v.a };
}
function __convert_14(v) {
    return { b: v.b };
}
function __convert_15(v) {
    return { v: v.v };
}
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
function __convert_16(v) {
    return {};
}
function __convert_17(v) {
    return {};
}
function __convert_18(v) {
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

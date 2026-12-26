//// [tests/cases/static/staticGenericKeys.ts] ////

//// [staticGenericKeys.ts]
// Reads with a generic key find nothing where the key can be missing. The type says so, but stays exact at each call.


export {};

type D = { [key: string]: string };
type Known = { a: bigint; [key: string]: bigint };
type Person = { name: string; age: bigint; nick?: string };
type Optional<T> = { [P in keyof T]?: T[P] };
type Required<T> = { [P in keyof T]-?: T[P] };

const get = <T, K extends keyof T>(t: T, k: K): T[K] => t[k];
const person: Person = { name: "Ann", age: 3 };
const name: string = get(person, "name");
const age: bigint = get(person, "age");
const nick: string | undefined = get(person, "nick");
console.log("record", name, age, nick);

const d: D = { a: "x" };
const known: Known = { a: 1 };
const first: bigint = get(known, "a");
const missing: string | undefined = get(d, "b");
const other: bigint | undefined = get(known, "b");
console.log("dictionary", get(d, "a"), missing, first, other);
if (d.a !== undefined) {
    const checked: string = get(d, "a");
    console.log("checked", checked);
}

// A constraint with a dictionary, for which the inferred type knows its keys
const at = <T extends D, K extends keyof T>(t: T, k: K): T[K] => t[k];
const read = <T extends D, K extends keyof T>(t: T, k: K): string | undefined => t[k];
const inferred: string = at({ a: "1" }, "a");
console.log("constraint", inferred, at<D, string>({}, "b"), read<D, string>({}, "b"));

// Types that are written out
const entry: D[string] = undefined;
const entryB: D["b"] = undefined;
const any: D[keyof D] = undefined;
const element: string[][bigint] = "e";
console.log("written", entry, entryB, any, element);

// Without a type for the result, a mapped type is read exactly at each call.
const count = <T, K extends keyof T>(m: { [P in keyof T]: bigint }, k: K) => m[k];
const c1: bigint = count<{ a: string }, "a">({ a: 1 }, "a");
const c2: bigint | undefined = count<{ a?: string }, "a">({}, "a");
const c3: bigint | undefined = count<D, string>({}, "b");
console.log("mapped", c1, c2, c3);
const present = <T, K extends keyof T>(m: { [P in keyof T]-?: bigint }, k: K) => m[k];
const p1: bigint = present<{ a?: string }, "a">({ a: 1 }, "a");
const p2: bigint | undefined = present<D, string>({}, "b");
console.log("present", p1, p2);
const record = <K extends string>(m: { [P in K]: bigint }, k: K) => m[k];
const r1: bigint = record<"a">({ a: 1 }, "a");
const r2: bigint | undefined = record<string>({}, "b");
console.log("over keys", r1, r2);

// A key that is certainly there
const required = <T extends { a: string }, K extends "a">(m: { [P in keyof T]: bigint }, k: K): bigint => m[k];
const literal = <K extends "a" | "b">(m: { [P in K]: bigint }, k: K): bigint => m[k];
const sure = <T extends { a: string }, K extends "a">(t: T, k: K): T[K] => t[k];
console.log("certain", required<{ a: string }, "a">({ a: 1 }, "a"), literal<"a">({ a: 2 }, "a"), sure<{ a: string }, "a">({ a: "s" }, "a"));

// Copies of `T` have the same types as `T`, or `undefined` in addition.
const fromRequired = <T, K extends keyof T>(t: Required<T>, k: K): T[K] => t[k];
const ownType = <T, K extends keyof T>(t: Required<T>, k: K): Required<T>[K] => t[k];
const fromOptional = <T, K extends keyof T>(t: Optional<T>, k: K): T[K] | undefined => t[k];
const fromPart = <T, K extends keyof T>(t: { [P in K]: T[P] }, k: K): T[K] => t[k];
const own: string = ownType<{ a?: string }, "a">({ a: "o" }, "a");
console.log("copies", fromRequired<{ a?: string }, "a">({ a: "r" }, "a"), own, fromOptional<{ a: string }, "a">({}, "a"), fromPart<D, string>({}, "b"));

// Other types around the read
const all = <T>(t: T, k: keyof T): T[keyof T] => t[k];
const chained = <T, K extends keyof T>(t: T | undefined, k: K): T[K] | undefined => t?.[k];
const nested = <T extends { d: D }>(t: T, k: string) => t.d[k];
const both = <T, K extends keyof T>(t: T & { own: bigint }, k: K) => t[k];
const kept = <T, K extends keyof T & string>(t: T, k: K): string => match(t[k], (u: undefined) => "nothing", rest => "something");
const fallback = <T extends D, K extends keyof T>(t: T, k: K): string => t[k] ?? "fallback";
console.log("around", all<D>({}, "b"), chained<D, string>({}, "b"), chained<D, string>(undefined, "b"), nested({ d: {} }, "b"), both<{ a: string }, "a">({ a: "s", own: 1 }, "a"));
console.log("tested", kept(d, "a"), kept(d, "b"), fallback<D, string>({}, "b"));

// Mapped types over dictionaries, arrays and strings keep their entries and elements.
type Same<T> = { [P in keyof T]: T[P] };
const entries: Same<D> = { a: "x" };
const dictionary: D = entries;
const withoutA: D = ((o: Omit<D, "a">): D => o)({ b: "s" });
const elements: string[] = ((s: Same<string[]>): string[] => s)(["a"]);
const pair: Same<[string, bigint]> = ["a", 1];
const text: Same<string> = "a";
console.log("copied", dictionary, withoutA, elements, pair, text);

// A name that is written, or in a constraint, reads a property of a string, array or class.
class C {
    constructor(readonly v: string) {}
}
class E {
    constructor(readonly v: bigint) {}
}
const length = <T extends string[]>(t: T): bigint => t["length"];
const lengthOfPart = <T extends { a: string[] }>(t: T): bigint => t.a.length;
const field = <T extends C>(t: T): string => t.v;
const either = <T extends C | E>(t: T, vs: T["v"][]): string => `${vs.length}`;
const key = <K extends "length">(k: K): bigint => "abc"[k];
const upper = <K extends "toUpperCase">(k: K): string => "abc"[k]();
const lengthByKey = <T extends string[], K extends "length">(t: T, k: K): bigint => t[k];
const classField: C["v"] = "c";
console.log("by name", length(["a"]) === 1, lengthOfPart({ a: [] }), field(new C("f")), either<E>(new E(4), [5]), key("length") === 3, upper("toUpperCase"), lengthByKey(["a"], "length") === 1, classField);
const tuple = <S extends string>(t: [S, bigint]): S => t[0];
const index = <S extends string>(t: S[], i: bigint): S | undefined => t[i];
const byIndex = <K extends bigint>(xs: string[], k: K): string | undefined => xs[k];
console.log("by index", tuple(["t", 1]), index(["a"], 5), byIndex(["a"], 0), byIndex(["a"], 5));

// A copy has only entries that are present, but generic code can put what it didn't find into another type.
type Nullable<T> = { [P in keyof T]: T[P] | null };
type Boxed<T> = { [P in keyof T]: { v: T[P] } };
const same = <T>(e: Same<T>): Same<T> => e;
const kindOfEntry = (s: Same<D>): string => match(s, (r: { a: string }) => "string", rest => "none");
console.log("entries", same<D>({ a: undefined }), kindOfEntry({ a: undefined }), ((n: Nullable<D>): Nullable<D> => n)({ a: null, b: undefined }));
const readBox = <T, K extends keyof T>(m: Boxed<T>, k: K): Boxed<T>[K] => m[k];
const mentioned: Same<{ [key: string]: string | undefined }> = { a: undefined };
const box = <T, K extends keyof T>(t: T, k: K): { v: T[K] } => ({ v: t[k] });
const boxed: { v: string | undefined } = box<D, string>({}, "b");
console.log("inside", mentioned, boxed, box({ a: "x" }, "a"), readBox<D, string>({ a: { v: undefined } }, "a"), readBox<D, string>({}, "b"));


//// [staticGenericKeys.js]
// Reads with a generic key find nothing where the key can be missing. The type says so, but stays exact at each call.
import { C as __C, E as __E } from "./staticGenericKeys.classes.mjs";
const get = (t, k) => __get_1(t, k);
const person = { name: "Ann", age: 3n };
const name = get(person, "name");
const age = get(person, "age");
const nick = get(person, "nick");
console.log("record", name, age, nick);
const d = { a: "x" };
const known = { a: 1n };
const first = get(known, "a");
const missing = get(d, "b");
const other = get(known, "b");
console.log("dictionary", get(d, "a"), missing, first, other);
if (d.a !== undefined) {
    const checked = get(d, "a");
    console.log("checked", checked);
}
// A constraint with a dictionary, for which the inferred type knows its keys
const at = (t, k) => __get_1(t, k);
const read = (t, k) => __get_1(t, k);
const inferred = at({ a: "1" }, "a");
console.log("constraint", inferred, at({}, "b"), read({}, "b"));
// Types that are written out
const entry = undefined;
const entryB = undefined;
const any = undefined;
const element = "e";
console.log("written", entry, entryB, any, element);
// Without a type for the result, a mapped type is read exactly at each call.
const count = (m, k) => __get_1(m, k);
const c1 = count({ a: 1n }, "a");
const c2 = count({}, "a");
const c3 = count({}, "b");
console.log("mapped", c1, c2, c3);
const present = (m, k) => __get_1(m, k);
const p1 = present({ a: 1n }, "a");
const p2 = present({}, "b");
console.log("present", p1, p2);
const record = (m, k) => __get_1(m, k);
const r1 = record({ a: 1n }, "a");
const r2 = record({}, "b");
console.log("over keys", r1, r2);
// A key that is certainly there
const required = (m, k) => __get_1(m, k);
const literal = (m, k) => __get_1(m, k);
const sure = (t, k) => t[k];
console.log("certain", required({ a: 1n }, "a"), literal({ a: 2n }, "a"), sure({ a: "s" }, "a"));
// Copies of `T` have the same types as `T`, or `undefined` in addition.
const fromRequired = (t, k) => __get_1(t, k);
const ownType = (t, k) => __get_1(t, k);
const fromOptional = (t, k) => __get_1(t, k);
const fromPart = (t, k) => __get_1(t, k);
const own = ownType({ a: "o" }, "a");
console.log("copies", fromRequired({ a: "r" }, "a"), own, fromOptional({}, "a"), fromPart({}, "b"));
// Other types around the read
const all = (t, k) => __get_1(t, k);
const chained = (t, k) => __get_1(t, k);
const nested = (t, k) => __get_1(t.d, k);
const both = (t, k) => __get_1(t, k);
const kept = (t, k) => (v_1 => v_1 === void 0 ? ((u) => "nothing")(v_1) : (rest => "something")(v_1))(__get_1(t, k));
const fallback = (t, k) => __get_1(t, k) ?? "fallback";
console.log("around", all({}, "b"), chained({}, "b"), chained(undefined, "b"), nested({ d: {} }, "b"), both({ a: "s", own: 1n }, "a"));
console.log("tested", kept(d, "a"), kept(d, "b"), fallback({}, "b"));
const entries = { a: "x" };
const dictionary = entries;
const withoutA = ((o) => o)({ b: "s" });
const elements = ((s) => s)(["a"]);
const pair = ["a", 1n];
const text = "a";
console.log("copied", dictionary, withoutA, elements, pair, text);
// A name that is written, or in a constraint, reads a property of a string, array or class.
class C extends __C {
    v;
    constructor(v) {
        super();
        this.v = v;
    }
}
class E extends __E {
    v;
    constructor(v) {
        super();
        this.v = v;
    }
}
const length = (t) => BigInt(t["length"]);
const lengthOfPart = (t) => BigInt(t.a.length);
const field = (t) => t.v;
const either = (t, vs) => `${BigInt(vs.length)}`;
const key = (k) => BigInt("abc"[k]);
const upper = (k) => "abc"[k]();
const lengthByKey = (t, k) => BigInt(t[k]);
const classField = "c";
console.log("by name", length(["a"]) === 1n, lengthOfPart({ a: [] }), field(new C("f")), either(new E(4n), [5n]), key("length") === 3n, upper("toUpperCase"), lengthByKey(["a"], "length") === 1n, classField);
const tuple = (t) => t[0];
const index = (t, i) => t[Number(i)];
const byIndex = (xs, k) => xs[Number(k)];
console.log("by index", tuple(["t", 1n]), index(["a"], 5n), byIndex(["a"], 0n), byIndex(["a"], 5n));
const same = (e) => e;
const kindOfEntry = (s) => typeof s.a === "string" ? ((r) => "string")(__convert_1(s)) : (rest => "none")(s);
console.log("entries", same(__convert_2({ a: undefined })), kindOfEntry(__convert_3({ a: undefined })), ((n) => n)(__convert_4({ a: null, b: undefined })));
const readBox = (m, k) => __get_1(m, k);
const mentioned = { a: undefined };
const box = (t, k) => ({ v: __get_1(t, k) });
const boxed = box({}, "b");
console.log("inside", mentioned, boxed, box({ a: "x" }, "a"), readBox({ a: { v: undefined } }, "a"), readBox({}, "b"));
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
function __convert_1(v) {
    return { a: v.a };
}
function __convert_2(v) {
    return Object.fromEntries(Object.entries(v).filter(([k, e]) => e !== void 0).map(([k, e]) => [k, e]));
}
function __convert_3(v) {
    return Object.fromEntries(Object.entries(v).filter(([k, e]) => e !== void 0).map(([k, e]) => [k, e]));
}
function __convert_4(v) {
    return Object.fromEntries(Object.entries(v).filter(([k, e]) => e !== void 0).map(([k, e]) => [k, e]));
}
//// [staticGenericKeys.classes.mjs]
import { Class as __Class } from "./ts-static-runtime.mjs";
export class C extends __Class {}
export class E extends __Class {}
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

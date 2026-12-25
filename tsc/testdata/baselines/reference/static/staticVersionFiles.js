//// [tests/cases/static/staticVersionFiles.ts] ////

//// [format.ts]
const quote = "'";
const quote_ = "\"";
export const __quote = "taken", __quote_ = "taken";
export const mark = (s: string): string => quote + s + quote;
export const show = <T>(v: T): string => match(v, (s: string) => mark(s), (f: () => string) => quote + f() + quote_, rest => "other");
export default function byDefault<T>(v: T): string { return match(v, (f: () => string) => f(), rest => "default"); }

//// [a.ts]
import byDefault, { mark as show_1, show } from "./format.js";
import * as format from "./format.js";
const prefix = "> ";
const helper = <T>(v: T): string => match(v, (f: () => string) => prefix + f(), rest => prefix + "other");
const settled = <T>(v: T): T => v;
export const once = <T>(v: T): string => match(v, (s: string) => s, rest => "other");
export const nest = <T>(v: T, n: bigint): string => n === 0 ? format.show(v) : nest({ inner: v }, n - 1);
export function declared<T>(v: T, other: string = show(v)): string {
    const console = { prefix };
    return helper(settled(v)) + show_1("a") + format.mark("b") + other + console.prefix + byDefault(v);
}
export const log = <T>(v: T): void => { console.log(helper(v), new Error("e").message); };
type F = () => string;
const f: F = () => "f";
export const orF = <T>(v: T, b: boolean): T | F => b ? v : f;
const local = <T>(v: T): string => { const inner = <U>(w: U): string => match(w, (t: T) => prefix, rest => "rest"); return inner(v) + inner("s"); };
export { local as renamed, show as shown };
export default show;
console.log(helper("s"), helper(f));

//// [b.ts]
import other, { once, nest, declared as d, log, orF, renamed, shown } from "./a.js";
import * as a from "./a.js";
export { shown } from "./a.js";
export * from "./a.js";
type F = () => string;
type G = () => double;
const f: F = () => "f";
const g: G = () => 1.5;
const prefix = "wrong", __prefix = "wrong", helper = "wrong", helper_1 = "wrong";
console.log(shown("s"), shown(f), shown(g), other(f), a.shown(f), a.default(1.5));
console.log(once("s"), a.once(1.5));
console.log(nest(f, 0), nest(f, 2), nest("s", 0));
console.log(d(f), d(g), d("s"));
log(f);
log(g);
const call = (v: F | G): string => match(v, (f: F) => `F ${f()}`, (g: G) => `G ${g()}`);
const flip = (v: G | F): string => match(v, (g: G) => `G ${g()}`, (f: F) => `F ${f()}`);
console.log(flip(orF(g, true)), flip(orF(g, false)), call(orF(f, false)), match(orF("s", true), (s: string) => s, f => f()));
console.log(renamed("s"), renamed(1.5));
const nested = <T>(v: T): string => shown(v);
const record = <T>(v: T): string => shown({ v });
const map = <T, U>(xs: T[], convert: (v: T) => U): U[] => match(xs, (e: []) => [], ([first, ...rest]: [T, ...T[]]) => [convert(first), ...map(rest, convert)]);
console.log(nested(f), nested(g), record(f), map([f], shown), map([g], a.shown));
console.log(prefix, __prefix, helper, helper_1);

//// [shadows.ts]
// The copy of `log` still uses the global `console`.
import { log } from "./a.js";
const real = console;
export const print = (s: string): void => real.log(s);

//// [global.ts]
import "./b.js";
import { log } from "./a.js";
import { print } from "./shadows.js";
const console = { log: (s: string): void => print("wrong " + s) };
log(() => "f");
console.log("local");


//// [format.js]
const quote = "'";
const quote_ = "\"";
export const __quote = "taken", __quote_ = "taken";
export const mark = (s) => quote + s + quote;
export const show = () => { };
export default function byDefault() { }
export { quote as __1_quote, quote_ as __1_quote_ };
//// [a.js]
import { console as __console } from "./ts-static-runtime.mjs";
import byDefault, { mark as show_1, show } from "./format.js";
import * as format from "./format.js";
const prefix = "> ";
const helper = (v) => (rest => prefix + "other")(v);
const helper_1 = (v) => ((f) => prefix + f())(v);
const settled = (v) => v;
export const once = (v) => typeof v === "string" ? ((s) => s)(v) : (rest => "other")(v);
export const nest = () => { };
export function declared() { }
export const log = () => { };
const f = () => "f";
export const orF = (v, b) => b ? v : f;
const local = () => { };
export { local as renamed, show as shown };
export default show;
__console.log(helper("s"), helper_1(f));
export { prefix as __prefix, show as __show, settled as __settled, show_1 as __show_1, format as __format, byDefault as __byDefault, f as __f };
//// [b.js]
import { Error as __Error, console as __console } from "./ts-static-runtime.mjs";
import other, { once, nest, declared as d, log, orF, renamed, shown } from "./a.js";
import * as a from "./a.js";
import { mark as mark_1, __1_quote as __1_quote, __1_quote_ as __1_quote_ } from "./format.js";
import { __prefix as __prefix_1, __settled as __settled, __show_1 as __show_1, __format as __format, __f as __f } from "./a.js";
export { shown } from "./a.js";
export * from "./a.js";
const f = () => "f";
const g = () => 1.5;
const prefix = "wrong", __prefix = "wrong", helper = "wrong", helper_1 = "wrong";
__console.log(show_3("s"), show_4(f), show_2(g), show_4(f), show_4(f), show_2(1.5));
__console.log(once("s"), a.once(1.5));
__console.log(nest_1(f, 0n), nest_1(f, 2n), nest_3("s", 0n));
__console.log(declared_1(f), declared_2(g), declared_3("s"));
log_1(f);
log_2(g);
const call = (v) => v.label === 0 ? ((f) => `F ${f()}`)(v) : ((g) => `G ${g()}`)(v);
const flip = (v) => v.label === 0 ? ((g) => `G ${g()}`)(v) : ((f) => `F ${f()}`)(v);
__console.log(flip(orF_1(g, true)), flip(orF_1(g, false)), call(__convert_1(orF(f, false))), (v_1 => typeof v_1 === "string" ? ((s) => s)(v_1) : (f => f())(v_1))(orF("s", true)));
__console.log(local_1("s"), local_2(1.5));
const nested = (v) => show_4(v);
const nested_1 = (v) => show_2(v);
const record = (v) => show_2({ v });
const map = (xs, convert) => xs.length <= 0 ? ((e) => [])(xs) : (([first, ...rest]) => [convert(first), ...map(rest, convert)])(xs);
__console.log(nested(f), nested_1(g), record(f), map([f], show_4), map([g], show_2));
console.log(prefix, __prefix, helper, helper_1);
function show_2(v) { return (rest => "other")(v); }
function show_3(v) { return (s => mark_1(s))(v); }
function show_4(v) { return (f => __1_quote + f() + __1_quote_)(v); }
function nest_1(v, n) { return n === 0n ? show_4(v) : nest_2({ inner: v }, n - 1n); }
function nest_2(v, n) { return n === 0n ? show_2(v) : nest_2({ inner: v }, n - 1n); }
function nest_3(v, n) { return n === 0n ? show_3(v) : nest_2({ inner: v }, n - 1n); }
function declared_1(v, other = show_4(v)) {
    const console = { prefix: __prefix_1 };
    return helper_2(__settled(v)) + __show_1("a") + __format.mark("b") + other + console.prefix + byDefault_1(v);
}
function helper_2(v) { return (f => __prefix_1 + f())(v); }
function byDefault_1(v) { return (f => f())(v); }
function declared_2(v, other = show_2(v)) {
    const console = { prefix: __prefix_1 };
    return helper_3(__settled(v)) + __show_1("a") + __format.mark("b") + other + console.prefix + byDefault_2(v);
}
function helper_3(v) { return (rest => __prefix_1 + "other")(v); }
function byDefault_2(v) { return (rest => "default")(v); }
function declared_3(v, other = show_3(v)) {
    const console = { prefix: __prefix_1 };
    return helper_3(__settled(v)) + __show_1("a") + __format.mark("b") + other + console.prefix + byDefault_2(v);
}
function log_1(v) { __console.log(helper_2(v), new __Error("e").message); }
function log_2(v) { __console.log(helper_3(v), new __Error("e").message); }
function orF_1(v, b) { return b ? __label_1(v, 0) : __label_1(__f, 1); }
function local_1(v) { const inner = w => typeof w === "string" ? (t => __prefix_1)(w) : (rest => "rest")(w); return inner(v) + inner("s"); }
function local_2(v) { const inner = w => typeof w === "number" ? (t => __prefix_1)(w) : (rest => "rest")(w); return inner(v) + inner("s"); }
function __convert_1(f) {
    return __label_1(f, 0);
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
//// [shadows.js]
import { console as __console } from "./ts-static-runtime.mjs";
const real = __console;
export const print = (s) => real.log(s);
//// [global.js]
import { Error as __Error, console as __console } from "./ts-static-runtime.mjs";
import "./b.js";
import { log } from "./a.js";
import { print } from "./shadows.js";
import { __prefix as __prefix } from "./a.js";
const console = { log: (s) => print("wrong " + s) };
log_1(() => "f");
console.log("local");
function log_1(v) { __console.log(helper_1(v), new __Error("e").message); }
function helper_1(v) { return (f => __prefix + f())(v); }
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

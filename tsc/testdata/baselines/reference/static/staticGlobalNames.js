//// [tests/cases/static/staticGlobalNames.ts] ////

//// [generic.ts]
export const which = <T>(v: T | T[], n: double): string => match(v, (list: T[]) => `list ${list.length}`, rest => `value ${n * 2}`);
const Number = "generic.ts";
export const lengthOf = <T>(v: T | string): bigint => match(v, (s: string) => s.length, rest => -1);
export const name = <T>(v: T | string): string => match(v, (s: string) => Number, rest => "rest");
export const BigInt = "exported";

//// [topLevel.ts]
import { lengthOf, name, which } from "./generic.js";
const BigInt = "BigInt";
const Number = "Number";
const Object = "Object";
const Array = "Array";

type X = { x: double };
type F = () => string;
type G = () => double;
const s = "abc";
const xs = [1.5, 2.5];
const i: bigint = 1;
const three = 3;
const wide = { x: 1.5, y: "y" };
const numbers: { [key: string]: double } = { a: three };
const x: X = wide;
const dictionary: { [key: string]: X } = { a: wide };
const kind = (v: string | double[] | X | F | G): string =>
    match(v, (s: string) => "string", (l: double[]) => "list", (o: X) => "record", (f: F) => "F", (g: G) => "G");
const parts = (v: string) => match(v, ([n, d]: `${bigint}:${double}`) => [n, d], rest => rest);
const read = (d: { [key: string]: string }, k: string) => d[k];
const method = s.toUpperCase;
const labelled: F | G = (() => "f") satisfies F;
console.log(s.length, xs[i], x, dictionary, numbers, x === { x: 1.5 }, method());
console.log(kind(s), kind(xs), kind(x), kind(labelled), parts("12:1.5"), read({}, "constructor"), read({ a: "a" }, "a"));
console.log(which<string>(["a"], 1), which("a", 1), which<F | G>(labelled, 1), lengthOf<double>("abcd"), lengthOf(1.5), name<double>("a"));
console.log(BigInt, Number, Object, Array);

//// [scopes.ts]
const s = "abc";
const xs = [1.5, 2.5];
const three = 3;
const wide = { x: 1.5, y: "y" };
const inFunction = (i: bigint) => {
    const BigInt = "BigInt";
    const Number = (v: string) => v + "!";
    return [`${s.length}`, `${xs[i] ?? 0.5}`, BigInt, Number("Number")];
};
const parameters = (BigInt: string, { Number }: { Number: double }, Object: { x: double }, [Array]: string[]) =>
    [`${s.length} ${xs[0] ?? 0.5}`, `${Object.x + three + Number}`, BigInt, Array ?? "none"];
const inBlock = (i: bigint): bigint => {
    for (const BigInt of [i]) {
        return BigInt + s.length;
    }
    return 0;
};
function Object(i: bigint) { return xs[i]; }
const copy: { [key: string]: { x: double } } = { a: wide };
console.log(inFunction(1), parameters("BigInt", { Number: 0.5 }, { x: 1.0 }, ["Array"]), inBlock(1), Object(0), copy);

//// [imported.ts]
import { BigInt } from "./generic.js";
import * as Number from "./generic.js";
class Array { constructor(public n: bigint) {} }
const xs = ["a", "b"];
const last = xs[xs.length - 1];
const isArray = (v: string[] | Array): boolean => match(v, (list: string[]) => true, (a: Array) => false);
console.log(BigInt, Number.BigInt, xs.length, last, isArray(xs), isArray(new Array(1)));

//// [library.ts]
const JSON = "JSON";
const Error = "Error";
const decimal = "decimal";
const equal = "equal";
const toDecimal = "toDecimal";
const Class = "Class";
const Symbol = "Symbol";
const Infinity = "Infinity";
const NaN = "NaN";
const price = (d: 1.5): decimal => d;
const kind = (v: decimal | Error | { x: double }): string => match(v, (d: decimal) => `decimal ${d}`, (e: Error) => e.message, (o: { x: double }) => "record");
console.log(kind(price(1.5)), kind({ x: 0.0 / 0.0 }), { x: 1.0 / 0.0 } === { x: 1.0 / 0.0 });
console.log(JSON, Error, decimal, equal, toDecimal, Class, Symbol, Infinity, NaN);

// `globalThis` can be another variable too.
//// [globalThis.ts]
import { which } from "./generic.js";
const run = (globalThis: string, BigInt: string, Number: string, Object: string, Array: string) => {
    const s = "abc";
    const xs = [1.5, 2.5];
    const i: bigint = 1;
    const three = 3;
    const wide = { x: 1.5, y: "y" };
    const numbers: { [key: string]: double } = { a: three };
    const x: { x: double } = wide;
    const dictionary: { [key: string]: { x: double } } = { a: wide };
    const parts = match(s + ":1", ([t, n]: `${string}:${bigint}`) => n, rest => 0);
    const kind = (v: string | double[]): string => match(v, (v: string) => "string", rest => "list");
    console.log(s.length, xs[i], x, dictionary, numbers, parts, kind(xs), which<string>(["a", "b"], 2));
    return [globalThis, BigInt, Number, Object, Array];
};
console.log(run("globalThis", "BigInt", "Number", "Object", "Array"));

//// [main.ts]
import "./topLevel.js";
import "./scopes.js";
import "./imported.js";
import "./library.js";
import "./globalThis.js";


//// [generic.js]
export const which = () => { };
const Number = "generic.ts";
export const lengthOf = (v) => typeof v === "string" ? ((s) => globalThis.BigInt(s.length))(v) : (rest => -1n)(v);
export const name = (v) => typeof v === "string" ? ((s) => Number)(v) : (rest => "rest")(v);
export const BigInt = "exported";
//// [topLevel.js]
import { console as __console, equal as __equal, splitText as __splitText } from "./ts-static-runtime.mjs";
import { lengthOf, name, which } from "./generic.js";
const BigInt = "BigInt";
const Number = "Number";
const Object = "Object";
const Array = "Array";
const s = "abc";
const xs = [1.5, 2.5];
const i = 1n;
const three = 3n;
const wide = { x: 1.5, y: "y" };
const numbers = { a: globalThis.Number(three) };
const x = __convert_1(wide);
const dictionary = __convert_2({ a: wide });
const kind = (v) => typeof v === "string" ? ((s) => "string")(v) : globalThis.Array.isArray(v) ? ((l) => "list")(v) : typeof v === "object" ? ((o) => "record")(v) : v.label === 0 ? ((f) => "F")(v) : ((g) => "G")(v);
const parts = (v) => /^(?:[+-]?\d+):(?:[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)$/.test(v) ? ((p_1) => {
    const [n, d] = __convert_3(p_1);
    return [n, d];
})(v) : (rest => rest)(v);
const read = (d, k) => __get_1(d, k);
const method = __bind_1(s, "toUpperCase");
const labelled = __label_1((() => "f"), 0);
console.log(globalThis.BigInt(s.length), xs[globalThis.Number(i)], x, dictionary, numbers, __equal(x, { x: 1.5 }), method());
__console.log(kind(s), kind(xs), kind(x), kind(labelled), parts("12:1.5"), read({}, "constructor"), read({ a: "a" }, "a"));
__console.log(which_1(["a"], 1), which_1("a", 1), which_1(labelled, 1), lengthOf("abcd"), lengthOf(1.5), name("a"));
console.log(BigInt, Number, Object, Array);
function which_1(v, n) { return globalThis.Array.isArray(v) ? (list => `list ${globalThis.BigInt(list.length)}`)(v) : (rest => `value ${n * 2}`)(v); }
function __convert_1(v) {
    return { x: v.x };
}
function __convert_2(v) {
    return globalThis.Object.fromEntries(globalThis.Object.entries(v).map(([k, e]) => [k, k === "a" ? __convert_1(e) : e]));
}
function __convert_3(v) {
    return __splitText(v, /^([+-]?\d+):([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)$/, 2, [[0, globalThis.BigInt], [1, globalThis.Number]]);
}
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || globalThis.Object.hasOwn(v, name) || globalThis.Object.getPrototypeOf(v) !== globalThis.Object.prototype ? p : void 0;
}
function __bind_1(v, name) {
    const f = v?.[name];
    return f === void 0 || globalThis.Object.hasOwn(v, name) ? f : f.bind(v);
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return globalThis.Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
//// [scopes.js]
const s = "abc";
const xs = [1.5, 2.5];
const three = 3n;
const wide = { x: 1.5, y: "y" };
const inFunction = (i) => {
    const BigInt = "BigInt";
    const Number = (v) => v + "!";
    return [`${globalThis.BigInt(s.length)}`, `${xs[globalThis.Number(i)] ?? 0.5}`, BigInt, Number("Number")];
};
const parameters = (BigInt, { Number }, Object, [Array]) => [`${globalThis.BigInt(s.length)} ${xs[0] ?? 0.5}`, `${Object.x + globalThis.Number(three) + Number}`, BigInt, Array ?? "none"];
const inBlock = (i) => {
    for (const BigInt of [i]) {
        return BigInt + globalThis.BigInt(s.length);
    }
    return 0n;
};
function Object(i) { return xs[globalThis.Number(i)]; }
const copy = __convert_1({ a: wide });
console.log(inFunction(1n), parameters("BigInt", { Number: 0.5 }, { x: 1.0 }, ["Array"]), inBlock(1n), Object(0n), copy);
function __convert_1(v) {
    return globalThis.Object.fromEntries(globalThis.Object.entries(v).map(([k, e]) => [k, k === "a" ? __convert_2(e) : e]));
}
function __convert_2(v) {
    return { x: v.x };
}
export {};
//// [imported.js]
import { Array as __Array } from "./imported.classes.mjs";
import { BigInt } from "./generic.js";
import * as Number from "./generic.js";
class Array extends __Array {
    n;
    constructor(n) {
        super();
        this.n = n;
    }
}
const xs = ["a", "b"];
const last = xs[xs.length - 1];
const isArray = (v) => globalThis.Array.isArray(v) ? ((list) => true)(v) : ((a) => false)(v);
console.log(BigInt, Number.BigInt, globalThis.BigInt(xs.length), last, isArray(xs), isArray(new Array(1n)));
//// [library.js]
import { Error as __Error, console as __console, decimal as __decimal, equal as __equal, toDecimal as __toDecimal } from "./ts-static-runtime.mjs";
const JSON = "JSON";
const Error = "Error";
const decimal = "decimal";
const equal = "equal";
const toDecimal = "toDecimal";
const Class = "Class";
const Symbol = "Symbol";
const Infinity = "Infinity";
const NaN = "NaN";
const price = (d) => __toDecimal(d);
const kind = (v) => v instanceof __decimal ? ((d) => `decimal ${d}`)(v) : v instanceof __Error ? ((e) => e.message)(v) : ((o) => "record")(v);
__console.log(kind(price(1.5)), kind({ x: 0.0 / 0.0 }), __equal({ x: 1.0 / 0.0 }, { x: 1.0 / 0.0 }));
console.log(JSON, Error, decimal, equal, toDecimal, Class, Symbol, Infinity, NaN);
// `globalThis` can be another variable too.
//// [globalThis.js]
import { splitText as __splitText } from "./ts-static-runtime.mjs";
import { which } from "./generic.js";
const run = (globalThis, BigInt, Number, Object, Array) => {
    const s = "abc";
    const xs = [1.5, 2.5];
    const i = 1n;
    const three = 3n;
    const wide = { x: 1.5, y: "y" };
    const numbers = { a: (0).constructor(three) };
    const x = __convert_1(wide);
    const dictionary = __convert_2({ a: wide });
    const parts = (v_1 => /^[^]*:(?:[+-]?\d+)$/.test(v_1) ? ((p_1) => {
        const [t, n] = __convert_4(p_1);
        return n;
    })(v_1) : (rest => 0n)(v_1))(s + ":1");
    const kind = (v) => typeof v === "string" ? ((v) => "string")(v) : (rest => "list")(v);
    console.log((0n).constructor(s.length), xs[(0).constructor(i)], x, dictionary, numbers, parts, kind(xs), which_1(["a", "b"], 2));
    return [globalThis, BigInt, Number, Object, Array];
};
console.log(run("globalThis", "BigInt", "Number", "Object", "Array"));
function which_1(v, n) { return ([]).constructor.isArray(v) ? (list => `list ${(0n).constructor(list.length)}`)(v) : (rest => `value ${n * 2}`)(v); }
function __convert_1(v) {
    return { x: v.x };
}
function __convert_2(v) {
    return ({}).constructor.fromEntries(({}).constructor.entries(v).map(([k, e]) => [k, k === "a" ? __convert_3(e) : e]));
}
function __convert_3(v) {
    return { x: v.x };
}
function __convert_4(v) {
    return __splitText(v, /^([^]*?):([+-]?\d+)$/, 2, [[0], [1, (0n).constructor]]);
}
//// [main.js]
import "./topLevel.js";
import "./scopes.js";
import "./imported.js";
import "./library.js";
import "./globalThis.js";
//// [imported.classes.mjs]
import { Class as __Class } from "./ts-static-runtime.mjs";
export class Array extends __Class {}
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

//// [tests/cases/static/staticMatchJson.ts] ////

//// [staticMatchJson.ts]
// `match` checks JSON data against the types that a program expects, also in depth and for recursive types.

type Json = string | double | boolean | null | Json[] | { [key: string]: Json };

type Config = { host: string; port: double; tags?: string[]; tls?: { cert: string } | null };
const parse = (v: Json) => match(v, (config: Config) => config, rest => "not a config");
console.log(parse({ host: "h", port: 80.0 }));
console.log(parse({ host: "h", port: 80.0, tags: ["a"], tls: { cert: "c", other: 1.0 }, other: true }));
console.log(parse({ host: "h", port: 80.0, tls: null }));
console.log(parse({ host: "h", port: "80" }), parse({ host: "h" }), parse({ host: "h", port: 80.0, tags: ["a", 1.0] }), parse({ host: "h", port: 80.0, tls: {} }));
console.log(parse([]), parse(null), parse("s"));

// A recursive type.
type Tree = { value: double; children?: Tree[] };
const sum = (tree: Tree): double => tree.value + sumAll(tree.children ?? []);
const sumAll = (trees: Tree[]): double => match(trees, ([first, ...others]: [Tree, ...Tree[]]) => sum(first) + sumAll(others), none => 0.0);
const tree = (v: Json) => match(v, (tree: Tree) => tree, rest => "not a tree");
console.log(tree({ value: 1.0, children: [{ value: 2.0, name: "dropped" }, { value: 3.0, children: [{ value: 4.0 }] }] }));
console.log(tree({ value: 1.0, children: [{ value: 2.0 }, { value: "3" }] }), tree({ children: [] }));
console.log(match(tree({ value: 1.0, children: [{ value: 2.0 }] }), (s: string) => s, t => sum(t)));

// Types that contain each other.
type A = { b?: B };
type B = { a: A | null };
const mutual = (v: Json) => match(v, (b: B) => "b", rest => "other");
console.log(mutual({ a: null }), mutual({ a: {} }), mutual({ a: { b: { a: null } } }), mutual({ a: { b: { a: 1.0 } } }));

// Another type for the same data.
type Data = string | double | Data[];
const data = (v: Json) => match(v, (d: Data) => d, rest => "other");
console.log(data("s"), data([1.0, ["a"]]), data([1.0, [true]]), data({}));
const add = (v: Json): double => match(v,
    ([first, ...others]: [Json, ...Json[]]) => add(first) + add(others),
    (d: double) => d,
    rest => 0.0);
console.log(add([1.0, [2.0, "3"], { x: 4.0 }]));
const show = (v: Json): string => match(v,
    (s: string) => s,
    (d: double) => "number",
    (b: boolean) => b ? "yes" : "no",
    (n: null) => "null",
    ([first, ...others]: [Json, ...Json[]]) => show(first) + " " + show(others),
    (list: Json[]) => ".",
    (o: { [key: string]: Json }) => "object");
console.log(show([1.0, "s", true, null, { a: 1.0, b: 2.0 }]));

export {};


//// [staticMatchJson.js]
// `match` checks JSON data against the types that a program expects, also in depth and for recursive types.
import { console as __console } from "./ts-static-runtime.mjs";
const parse = (v) => typeof v === "object" && v !== null && !Array.isArray(v) && typeof v.host === "string" && typeof v.port === "number" && (v.tags === void 0 || (Array.isArray(v.tags) && v.tags.every(e => typeof e === "string"))) && (v.tls === void 0 || v.tls === null || (typeof v.tls === "object" && v.tls !== null && !Array.isArray(v.tls) && typeof v.tls.cert === "string")) ? ((config) => config)(__convert_1(v)) : (rest => "not a config")(v);
console.log(parse({ host: "h", port: 80.0 }));
console.log(parse({ host: "h", port: 80.0, tags: ["a"], tls: { cert: "c", other: 1.0 }, other: true }));
console.log(parse({ host: "h", port: 80.0, tls: null }));
console.log(parse({ host: "h", port: "80" }), parse({ host: "h" }), parse({ host: "h", port: 80.0, tags: ["a", 1.0] }), parse({ host: "h", port: 80.0, tls: {} }));
console.log(parse([]), parse(null), parse("s"));
const sum = (tree) => tree.value + sumAll(tree.children ?? []);
const sumAll = (trees) => trees.length > 0 ? (([first, ...others]) => sum(first) + sumAll(others))(trees) : (none => 0.0)(trees);
const tree = (v) => __fits_1(v) ? ((tree) => tree)(__convert_4(v)) : (rest => "not a tree")(v);
console.log(tree({ value: 1.0, children: [{ value: 2.0, name: "dropped" }, { value: 3.0, children: [{ value: 4.0 }] }] }));
console.log(tree({ value: 1.0, children: [{ value: 2.0 }, { value: "3" }] }), tree({ children: [] }));
console.log((v_1 => typeof v_1 === "string" ? ((s) => s)(v_1) : (t => sum(t))(v_1))(tree({ value: 1.0, children: [{ value: 2.0 }] })));
const mutual = (v) => typeof v === "object" && v !== null && !Array.isArray(v) && (v.a === null || __fits_2(v.a)) ? ((b) => "b")(__convert_7(v)) : (rest => "other")(v);
console.log(mutual({ a: null }), mutual({ a: {} }), mutual({ a: { b: { a: null } } }), mutual({ a: { b: { a: 1.0 } } }));
const data = (v) => typeof v === "string" || typeof v === "number" || __fits_3(v) ? ((d) => d)(v) : (rest => "other")(v);
__console.log(data("s"), data([1.0, ["a"]]), data([1.0, [true]]), data({}));
const add = (v) => Array.isArray(v) && v.length > 0 ? (([first, ...others]) => add(first) + add(others))(v) : typeof v === "number" ? ((d) => d)(v) : (rest => 0.0)(v);
console.log(add([1.0, [2.0, "3"], { x: 4.0 }]));
const show = (v) => typeof v === "string" ? ((s) => s)(v) : typeof v === "number" ? ((d) => "number")(v) : typeof v === "boolean" ? ((b) => b ? "yes" : "no")(v) : v === null ? ((n) => "null")(v) : Array.isArray(v) && v.length > 0 ? (([first, ...others]) => show(first) + " " + show(others))(v) : Array.isArray(v) ? ((list) => ".")(v) : ((o) => "object")(v);
console.log(show([1.0, "s", true, null, { a: 1.0, b: 2.0 }]));
function __convert_1(v) {
    return { host: v.host, port: v.port, ...(Object.hasOwn(v, "tags") && { tags: v.tags }), ...(Object.hasOwn(v, "tls") && { tls: __convert_2(v.tls) }) };
}
function __convert_2(v) {
    return v !== null ? __convert_3(v) : v;
}
function __convert_3(v) {
    return { cert: v.cert };
}
function __convert_4(v) {
    return { value: v.value, ...(Object.hasOwn(v, "children") && { children: __convert_5(v.children) }) };
}
function __convert_5(v) {
    return v.map(__convert_6);
}
function __convert_6(v) {
    return { value: v.value, ...(Object.hasOwn(v, "children") && { children: __convert_5(v.children) }) };
}
function __fits_1(v) {
    return typeof v === "object" && v !== null && !Array.isArray(v) && typeof v.value === "number" && (v.children === void 0 || (Array.isArray(v.children) && v.children.every(e => __fits_1(e))));
}
function __convert_7(v) {
    return { a: __convert_8(v.a) };
}
function __convert_8(v) {
    return v !== null ? __convert_9(v) : v;
}
function __convert_9(v) {
    return { ...(Object.hasOwn(v, "b") && { b: __convert_10(v.b) }) };
}
function __convert_10(v) {
    return { a: __convert_8(v.a) };
}
function __fits_2(v) {
    return typeof v === "object" && v !== null && !Array.isArray(v) && (v.b === void 0 || (typeof v.b === "object" && v.b !== null && !Array.isArray(v.b) && (v.b.a === null || __fits_2(v.b.a))));
}
function __fits_3(v) {
    return Array.isArray(v) && v.every(e => typeof e === "string" || typeof e === "number" || __fits_3(e));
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

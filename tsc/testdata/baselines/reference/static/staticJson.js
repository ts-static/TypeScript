//// [tests/cases/static/staticJson.ts] ////

//// [staticJson.ts]
// `JSON.parse` returns every number as an exact `decimal`, and an `Error` only for invalid JSON.

const show = (text: string) => console.log(JSON.parse(text));

// Data that looks like an error isn't one.
const describe = (v: Json | Error) => match(v, (e: Error) => "error", (j: Json) => "json");
console.log(describe(JSON.parse(`{"kind":"error"}`)), describe(JSON.parse(`{"message":"x"}`)), describe(JSON.parse("{")), describe(JSON.parse("")));
show(`{"kind":"error"}`);
show(`{"message":"x"}`);

// Every digit is kept.
show("[1e999, 9007199254740993, 0.10000000000000000001, -0.10000000000000000001]");
show("[1, 1.0, 10e-1, 100E-2, 0.01e2]");
show("[0, -0, 0.0, 0e999, -0E-5]");
show("[1e20, 1e21, 123456789012345678901, 1234567890123456789012, 12e20, 1.5e300, 0.000001, 0.0000001, 0.00000123, -1.25e-7]");
show("[1e999999999, 1e-999999999, 1.5e99999999999999999999999999, 100e99999999999999999999999998]");

// Every member can be reached.
const kind = (j: Json): string => match(j,
    (_: null) => "null", (b: boolean) => b ? "true" : "false", (d: decimal) => "decimal", (s: string) => "string " + s,
    (list: Json[]) => match(list, ([first]: [Json, ...Json[]]) => "array of " + kind(first), rest => "empty array"),
    (o: { [key: string]: Json }) => "object");
const kindOf = (text: string) => match(JSON.parse(text), (e: Error) => "error", (j: Json) => kind(j));
console.log(kindOf("null"), kindOf("true"), kindOf("false"), kindOf("1"), kindOf(`"a"`), kindOf("[]"), kindOf("[1.5]"), kindOf("[[null]]"), kindOf("{}"), kindOf(`{"digits":"1","exponent":0}`));

// Decoding.
type Server = { host: string; port: decimal; tags?: string[] };
const decode = (text: string): Server | Error => match(JSON.parse(text),
    (e: Error) => e,
    (s: Server) => s,
    _ => new Error("not a server"));
console.log(decode(`{"host":"a","port":8080}`), decode(`{"host":"a","port":1,"tags":["x"]}`), decode(`{"host":"a","port":"1"}`), decode("[1]"));

// Literals become `Json`.
const config: Json = { port: 8080, rate: 1.5, precise: 0.10000000000000000001, list: [1, -2, [3]], nested: { none: null, yes: true, text: "a" } };
console.log(config);
const known = { port: 8080, list: [1, "a"] } as const;
const fromKnown: Json = known;
console.log(fromKnown, kind(1), kind([2]));

// Unusual text.
show(`{"__proto__":1,"constructor":2,"a":3,"a":4}`);
show(` [ "\\u0041" , 1 ] `);
console.log(JSON.parse("01"), JSON.parse("NaN"), JSON.parse("[1,]"));

// The object is a value, and a program can use its name.
const other = { JSON };
const { parse } = JSON;
console.log(other.JSON.parse("1"), parse("2"));
const shadowed = (JSON: { parse: (text: string) => string }) => JSON.parse("text");
console.log(shadowed({ parse: text => text + "!" }));


//// [staticJson.js]
// `JSON.parse` returns every number as an exact `decimal`, and an `Error` only for invalid JSON.
import { Class as __Class, Error as __Error, JSON as __JSON, console as __console, decimal as __decimal, toDecimal as __toDecimal } from "./ts-static-runtime.mjs";
const show = (text) => console.log(__JSON.parse(text));
// Data that looks like an error isn't one.
const describe = (v) => v instanceof __Error ? ((e) => "error")(v) : ((j) => "json")(v);
console.log(describe(__JSON.parse(`{"kind":"error"}`)), describe(__JSON.parse(`{"message":"x"}`)), describe(__JSON.parse("{")), describe(__JSON.parse("")));
show(`{"kind":"error"}`);
show(`{"message":"x"}`);
// Every digit is kept.
show("[1e999, 9007199254740993, 0.10000000000000000001, -0.10000000000000000001]");
show("[1, 1.0, 10e-1, 100E-2, 0.01e2]");
show("[0, -0, 0.0, 0e999, -0E-5]");
show("[1e20, 1e21, 123456789012345678901, 1234567890123456789012, 12e20, 1.5e300, 0.000001, 0.0000001, 0.00000123, -1.25e-7]");
show("[1e999999999, 1e-999999999, 1.5e99999999999999999999999999, 100e99999999999999999999999998]");
// Every member can be reached.
const kind = (j) => j === null ? ((_) => "null")(j) : typeof j === "boolean" ? ((b) => b ? "true" : "false")(j) : j instanceof __decimal ? ((d) => "decimal")(j) : typeof j === "string" ? ((s) => "string " + s)(j) : Array.isArray(j) ? ((list) => list.length > 0 ? (([first]) => "array of " + kind(first))(list) : (rest => "empty array")(list))(j) : ((o) => "object")(j);
const kindOf = (text) => (v_1 => v_1 instanceof __Error ? ((e) => "error")(v_1) : ((j) => kind(j))(v_1))(__JSON.parse(text));
__console.log(kindOf("null"), kindOf("true"), kindOf("false"), kindOf("1"), kindOf(`"a"`), kindOf("[]"), kindOf("[1.5]"), kindOf("[[null]]"), kindOf("{}"), kindOf(`{"digits":"1","exponent":0}`));
const decode = (text) => (v_2 => v_2 instanceof __Error ? ((e) => e)(v_2) : typeof v_2 === "object" && v_2 !== null && !Array.isArray(v_2) && !(v_2 instanceof __Class) && typeof v_2.host === "string" && v_2.port instanceof __decimal && (v_2.tags === void 0 || (Array.isArray(v_2.tags) && v_2.tags.every(e => typeof e === "string"))) ? ((s) => s)(__convert_1(v_2)) : (_ => new __Error("not a server"))(v_2))(__JSON.parse(text));
console.log(decode(`{"host":"a","port":8080}`), decode(`{"host":"a","port":1,"tags":["x"]}`), decode(`{"host":"a","port":"1"}`), decode("[1]"));
// Literals become `Json`.
const config = { port: __toDecimal(8080n), rate: __toDecimal(1.5), precise: __toDecimal("0.10000000000000000001"), list: [__toDecimal(1n), __toDecimal(-2n), [__toDecimal(3n)]], nested: { none: null, yes: true, text: "a" } };
console.log(config);
const known = { port: 8080n, list: [1n, "a"] };
const fromKnown = __convert_2(known);
console.log(fromKnown, kind(__toDecimal(1n)), kind([__toDecimal(2n)]));
// Unusual text.
show(`{"__proto__":1,"constructor":2,"a":3,"a":4}`);
show(` [ "\\u0041" , 1 ] `);
__console.log(__JSON.parse("01"), __JSON.parse("NaN"), __JSON.parse("[1,]"));
// The object is a value, and a program can use its name.
const other = { JSON: __JSON };
const { parse } = __JSON;
__console.log(other.JSON.parse("1"), parse("2"));
const shadowed = (JSON) => JSON.parse("text");
console.log(shadowed({ parse: text => text + "!" }));
function __convert_1(v) {
    return { host: v.host, port: v.port, ...(Object.hasOwn(v, "tags") && { tags: v.tags }) };
}
function __convert_2(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "port" ? __toDecimal(e) : k === "list" ? __convert_3(e) : e]));
}
function __convert_3(v) {
    return v.map((e, i) => i === 0 ? __toDecimal(e) : e);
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

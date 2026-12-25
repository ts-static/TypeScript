//// [tests/cases/static/staticTemplates.ts] ////

//// [staticTemplates.ts]
// A text fits a template literal type if there is some way to split it into the fixed texts and the inserted values.

type Px = `${double}px`;
const px = (d: double): Px => `${d}px`;
const isPx = (v: string) => match(v, (p: Px) => true, rest => false);
console.log("computed", isPx(px(1.5)), isPx(px(1e21)), isPx(px(-0.0)), isPx(px(0.0 / 0.0)), isPx(px(-1.0 / 0.0)));
console.log("written", isPx("1.50px"), isPx("007px"), isPx("+.5e-3px"), isPx("5.px"));
console.log("others", isPx("px"), isPx(" 1px"), isPx("0x10px"), isPx(".px"), isPx("1px "), isPx("1px\n"), isPx("1_0px"));
console.log("exponents", isPx("1E3px"), isPx("1.5e-7px"), isPx("2e+3px"), isPx("1e400px"), isPx("1epx"), isPx("1e1.5px"), isPx("e3px"));
const date: `${bigint}-${bigint}-${bigint}` = "2026-12-05";
const signs: `${bigint}`[] = ["+7", "007", "-0"];
console.log(date, signs);
const literals: Px[] = ["1.50px", "NaNpx", "-Infinitypx"];
console.log(literals);

// Several parts, with more than one way to split the text.
type Size = `${double}${"px" | "%"}`;
const size = (v: string) => match(v, (s: Size) => s, rest => "none");
console.log(size("50%"), size("50px"), size("50"));
const signed: `${double}${string}` = "-1a";
const powers: `${double}e${bigint}` = "1e21e5";
const split = (v: string) => match(v, (s: `${double}e${bigint}`) => "power", (s: `${double}${string}`) => "number", rest => "other");
console.log(split(powers), split("1e5"), split(signed), split("a1"));
const route = (v: string) => match(v,
    (post: `/users/${string}/posts/${bigint}`) => "post",
    (user: `/users/${string}`) => "user",
    rest => "none");
console.log(route("/users/1/posts/2"), route("/users/1/posts/x"), route("/users/"), route("/user"));

// The other types that can be inserted.
const version = (v: string) => match(v, (n: `v${bigint}`) => "bigint", (d: `v${decimal}`) => "decimal", (d: `v${double}`) => "double", (b: `v${boolean}`) => "boolean", rest => "other");
const price: decimal = 1.10;
const priced: `v${decimal}` = `v${price}`;
console.log(version("v1"), version(priced), version("vNaN"), version("vtrue"), version("vnull"));

// Characters with a meaning in regular expressions, line breaks, and characters outside of the basic plane.
const special = (v: string) => match(v, (s: `a.*[(/\\${string}$^|?+{1}`) => "special", (s: `😀\n${string}\u2028`) => "lines", rest => "other");
console.log(special("a.*[(/\\\r\n$^|?+{1}"), special("abb[(/\\$^|?+{1}"), special("😀\n1\n2\u2028"));

// Members of unions, and parts of values.
type Route = `/users/${string}` | `/posts/${bigint}`;
const kind = (v: Route | bigint) => match(v, (u: `/users/${string}`) => "user", (p: `/posts/${bigint}`) => "post", rest => rest + 1);
console.log(kind("/users/1"), kind("/posts/1"), kind(1));
const overlap = (v: `a${string}` | `${string}b`) => match(v, (s: `${string}b`) => "ends with b", rest => rest);
console.log(overlap("ab"), overlap("ac"), overlap("cb"));
const mixed = (v: string | undefined) => match(v, (s: "none" | `a${string}` | undefined) => "yes", rest => rest);
console.log(mixed("none"), mixed("ab"), mixed(undefined), mixed("b"));
const part = (v: { x: `a${string}` } | { x: `b${string}` } | { x: { toString: bigint } }) =>
    match(v, (o: { x: `a${string}` }) => "a", (o: { x: `b${string}` }) => "b", rest => "record");
console.log(part({ x: "a1" }), part({ x: "b1" }), part({ x: { toString: 1 } }));
const convertible = (v: `a${string}` | `b${string}` | { toString: bigint }) => match(v, (s: `a${string}`) => "a", (s: `b${string}`) => "b", rest => "record");
console.log(convertible("a1"), convertible("b1"), convertible({ toString: 1 }));
const list = (v: (string | bigint)[]) => match(v, (xs: `${bigint}`[]) => "numbers", rest => "other");
console.log(list(["1", "2"]), list(["1", 2]), list(["1", "a"]), list([]));
const json = (v: Json) => match(v, ({ id }: { id: `id-${string}` }) => id, (s: `${double}`) => "number in a text", rest => "other");
console.log(json({ id: "id-7" }), json({ id: "7" }), json({ id: 7 }), json("1.0"), json(1), json(null));
const generic = <T>(v: T) => match(v, (s: `a${string}`) => "a", rest => "other");
console.log(generic("ab"), generic("b"), generic(1), generic({ x: "ab" }));

// The same type written out converts in both directions.
type Shade = `${"light" | "dark"}-${"red" | "blue"}`;
const writtenOut = (s: Shade): "light-red" | "light-blue" | "dark-red" | "dark-blue" => s;
const withChoices = (s: "dark-red" | "dark-blue"): Shade => s;
const sizes = (xs: Size[]): (`${double}px` | `${double}%`)[] => xs;
console.log(writtenOut("light-blue"), withChoices("dark-red"), sizes(["1px", "2%"]));

export {};


//// [staticTemplates.js]
// A text fits a template literal type if there is some way to split it into the fixed texts and the inserted values.
import { Class as __Class, console as __console, toDecimal as __toDecimal } from "./ts-static-runtime.mjs";
const px = (d) => `${d}px`;
const isPx = (v) => /^(?:[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)px$/.test(v) ? ((p) => true)(v) : (rest => false)(v);
console.log("computed", isPx(px(1.5)), isPx(px(1e21)), isPx(px(-0.0)), isPx(px(0.0 / 0.0)), isPx(px(-1.0 / 0.0)));
console.log("written", isPx("1.50px"), isPx("007px"), isPx("+.5e-3px"), isPx("5.px"));
console.log("others", isPx("px"), isPx(" 1px"), isPx("0x10px"), isPx(".px"), isPx("1px "), isPx("1px\n"), isPx("1_0px"));
console.log("exponents", isPx("1E3px"), isPx("1.5e-7px"), isPx("2e+3px"), isPx("1e400px"), isPx("1epx"), isPx("1e1.5px"), isPx("e3px"));
const date = "2026-12-05";
const signs = ["+7", "007", "-0"];
console.log(date, signs);
const literals = ["1.50px", "NaNpx", "-Infinitypx"];
console.log(literals);
const size = (v) => /^(?:[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)px$/.test(v) || /^(?:[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)%$/.test(v) ? ((s) => s)(v) : (rest => "none")(v);
__console.log(size("50%"), size("50px"), size("50"));
const signed = "-1a";
const powers = "1e21e5";
const split = (v) => /^(?:[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)e(?:[+-]?\d+)$/.test(v) ? ((s) => "power")(v) : /^(?:[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)[^]*$/.test(v) ? ((s) => "number")(v) : (rest => "other")(v);
console.log(split(powers), split("1e5"), split(signed), split("a1"));
const route = (v) => /^\/users\/[^]*\/posts\/(?:[+-]?\d+)$/.test(v) ? ((post) => "post")(v) : /^\/users\/[^]*$/.test(v) ? ((user) => "user")(v) : (rest => "none")(v);
console.log(route("/users/1/posts/2"), route("/users/1/posts/x"), route("/users/"), route("/user"));
// The other types that can be inserted.
const version = (v) => /^v(?:[+-]?\d+)$/.test(v) ? ((n) => "bigint")(v) : /^v(?:[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)$/.test(v) ? ((d) => "decimal")(v) : /^v(?:[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)$/.test(v) ? ((d) => "double")(v) : v === "vfalse" || v === "vtrue" ? ((b) => "boolean")(v) : (rest => "other")(v);
const price = __toDecimal(1.10);
const priced = `v${price}`;
console.log(version("v1"), version(priced), version("vNaN"), version("vtrue"), version("vnull"));
// Characters with a meaning in regular expressions, line breaks, and characters outside of the basic plane.
const special = (v) => /^a\.\*\[\(\/\\[^]*\$\^\|\?\+\{1\}$/.test(v) ? ((s) => "special")(v) : /^😀\u000a[^]*\u2028$/.test(v) ? ((s) => "lines")(v) : (rest => "other")(v);
console.log(special("a.*[(/\\\r\n$^|?+{1}"), special("abb[(/\\$^|?+{1}"), special("😀\n1\n2\u2028"));
const kind = (v) => typeof v === "string" && /^\/users\/[^]*$/.test(v) ? ((u) => "user")(v) : typeof v === "string" ? ((p) => "post")(v) : (rest => rest + 1n)(v);
console.log(kind("/users/1"), kind("/posts/1"), kind(1n));
const overlap = (v) => /^[^]*b$/.test(v) ? ((s) => "ends with b")(v) : (rest => rest)(v);
__console.log(overlap("ab"), overlap("ac"), overlap("cb"));
const mixed = (v) => v === void 0 || v === "none" || (typeof v === "string" && /^a[^]*$/.test(v)) ? ((s) => "yes")(v) : (rest => rest)(v);
__console.log(mixed("none"), mixed("ab"), mixed(undefined), mixed("b"));
const part = (v) => typeof v.x === "string" && /^a[^]*$/.test(v.x) && typeof v.x === "string" ? ((o) => "a")(v) : typeof v.x === "string" ? ((o) => "b")(v) : (rest => "record")(v);
console.log(part({ x: "a1" }), part({ x: "b1" }), part({ x: { toString: 1n } }));
const convertible = (v) => typeof v === "string" && /^a[^]*$/.test(v) ? ((s) => "a")(v) : typeof v === "string" ? ((s) => "b")(v) : (rest => "record")(v);
console.log(convertible("a1"), convertible("b1"), convertible({ toString: 1n }));
const list = (v) => v.every(e => typeof e === "string" && /^(?:[+-]?\d+)$/.test(e)) ? ((xs) => "numbers")(v) : (rest => "other")(v);
console.log(list(["1", "2"]), list(["1", 2n]), list(["1", "a"]), list([]));
const json = (v) => typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof __Class) && (typeof v.id === "string" && /^id-[^]*$/.test(v.id)) ? (({ id }) => id)(__convert_1(v)) : typeof v === "string" && /^(?:[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)$/.test(v) ? ((s) => "number in a text")(v) : (rest => "other")(v);
__console.log(json({ id: "id-7" }), json({ id: "7" }), json({ id: __toDecimal(7n) }), json("1.0"), json(__toDecimal(1n)), json(null));
const generic = (v) => typeof v === "string" && /^a[^]*$/.test(v) ? ((s) => "a")(v) : (rest => "other")(v);
console.log(generic("ab"), generic("b"), generic(1n), generic({ x: "ab" }));
const writtenOut = (s) => s;
const withChoices = (s) => s;
const sizes = (xs) => xs;
console.log(writtenOut("light-blue"), withChoices("dark-red"), sizes(["1px", "2%"]));
function __convert_1(v) {
    return { id: v.id };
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

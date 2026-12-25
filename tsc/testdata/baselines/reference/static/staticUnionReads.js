//// [tests/cases/static/staticUnionReads.ts] ////

//// [staticUnionReads.ts]
// A read from a union includes `undefined` if some member has the property or element only by its index signature.
type Named = { name: string } | { [key: string]: string };
type Kind = { kind: "a"; name: string } | { [key: string]: string };
type Names = [string] | string[];

const read = (v: Named): string | undefined => v.name;
console.log(read({ name: "x" }), read({}), read({ other: "x" }));

const orElse = (v: Named): string => v.name === undefined ? "none" : v.name;
const withDefault = ({ name = "none" }: Named): string => name;
const firstOr = ([first = "none"]: Names): string => first;
console.log(orElse({ name: "x" }), orElse({}), withDefault({ name: "x" }), withDefault({}), firstOr(["x"]), firstOr([]));

// A property tells the members apart, but the dictionary can have it too.
const byKind = (v: Kind): string => v.kind === "a" ? v.name ?? "none" : v.kind === undefined ? "no kind" : v.kind;
const some: { [key: string]: string } = { kind: "a" };
console.log(byKind({ kind: "a", name: "x" }), byKind(some), byKind({}), byKind({ kind: "b" }));

const chain = (v: { inner?: Names }): string => v.inner?.[0] ?? "none";
console.log(chain({}), chain({ inner: [] }), chain({ inner: ["x"] }));

// What was read is converted if it is there.
type Point = { x: bigint; y: bigint };
const converted = (v: { point: Point } | { [key: string]: Point }): { x: bigint } | undefined => v.point;
const inPattern = ({ point }: { point: Point } | { [key: string]: Point }): { p?: { x: bigint } } => ({ p: point });
console.log(converted({ point: { x: 1, y: 2 } }), converted({}), inPattern({ point: { x: 1, y: 2 } }), inPattern({}));

const generic = <T extends Named>(v: T): string | undefined => v.name;
const genericFirst = <T extends Names>(v: T): string => v[0] ?? "none";
const byKey = <T, K extends keyof T>(v: T, key: K): T[K] => v[key];
console.log(generic({ name: "x" }), generic<Named>({}), genericFirst<[string]>(["x"]), genericFirst<Names>([]), byKey<Named, "name">({}, "name"));

// If every member certainly has the property or element, the type has no `undefined`.
const known = (v: { name: string; age: bigint } | { name: string; [key: string]: string }): string => v.name;
const certain = (v: [string] | [string, bigint] | [string, ...bigint[]]): string => v[0];
const certainPattern = ([first]: [string] | [string, bigint] | [string, ...bigint[]]): string => first;
const inTuple = (v: [...string[], string] | [string, bigint]): string => v[0];
const length = (v: Names): bigint => v.length;
console.log(known({ name: "x", other: "y" }), certain(["x"]), certain(["x", 1]), certain(["x", 1, 2]), certainPattern(["x", 1]), inTuple(["x", 1]), length([]));


//// [staticUnionReads.js]
import { console as __console } from "./ts-static-runtime.mjs";
const read = (v) => v.name;
__console.log(read({ name: "x" }), read({}), read({ other: "x" }));
const orElse = (v) => v.name === undefined ? "none" : v.name;
const withDefault = ({ name = "none" }) => name;
const firstOr = ([first = "none"]) => first;
__console.log(orElse({ name: "x" }), orElse({}), withDefault({ name: "x" }), withDefault({}), firstOr(["x"]), firstOr([]));
// A property tells the members apart, but the dictionary can have it too.
const byKind = (v) => v.kind === "a" ? v.name ?? "none" : v.kind === undefined ? "no kind" : v.kind;
const some = { kind: "a" };
__console.log(byKind({ kind: "a", name: "x" }), byKind(some), byKind({}), byKind({ kind: "b" }));
const chain = (v) => v.inner?.[0] ?? "none";
__console.log(chain({}), chain({ inner: [] }), chain({ inner: ["x"] }));
const converted = (v) => __convert_1(v.point);
const inPattern = ({ point }) => __convert_3(({ p: point }));
console.log(converted({ point: { x: 1n, y: 2n } }), converted({}), inPattern({ point: { x: 1n, y: 2n } }), inPattern({}));
const generic = (v) => v.name;
const genericFirst = (v) => v[0] ?? "none";
const byKey = (v, key) => __get_1(v, key);
__console.log(generic({ name: "x" }), generic({}), genericFirst(["x"]), genericFirst([]), byKey({}, "name"));
// If every member certainly has the property or element, the type has no `undefined`.
const known = (v) => v.name;
const certain = (v) => v[0];
const certainPattern = ([first]) => first;
const inTuple = (v) => v[0];
const length = (v) => BigInt(v.length);
__console.log(known({ name: "x", other: "y" }), certain(["x"]), certain(["x", 1n]), certain(["x", 1n, 2n]), certainPattern(["x", 1n]), inTuple(["x", 1n]), length([]));
function __convert_1(v) {
    return typeof v === "object" ? __convert_2(v) : v;
}
function __convert_2(v) {
    return { x: v.x };
}
function __convert_3(v) {
    return { ...(v.p !== void 0 && { p: __convert_4(v.p) }) };
}
function __convert_4(v) {
    return { x: v.x };
}
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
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

//// [tests/cases/static/staticJoinedUnions.ts] ////

//// [staticJoinedUnions.ts]
// An inferred union drops nothing: `?:`, `??`, lists, several `return`s, `match` and spreads only join values, and only identical
// types are merged. See "Which member takes a value" in docs/ts-static/type-theory.md.


export {};

type User = { name: string; email: string } | { name: string };
const ann: User = { name: "Ann", email: "ann@example.org" };
const bob: User = { name: "Bob" };

const pick = (b: boolean, u: User, v: User): User => b ? u : v;
const orElse = (u: User | undefined, v: User): User => u ?? v;
const known = (u: User | null, v: User): User => match(u, (n: null) => v, rest => rest);
const same = (b: boolean, u: User, v: User): User => { if (b) return u; return v; };
console.log(pick(true, ann, bob), orElse(ann, bob), known(ann, bob), same(true, ann, bob));

type Admin = { name: string; rights: string[] };
type Guest = { name: string };
const admin: Admin = { name: "Eve", rights: ["edit"] };
const guest: Guest = { name: "Joe" };
const orNull = (b: boolean, u: Admin | Guest) => b ? u : null;
const both = (u: Admin | Guest, v: Admin | Guest) => [u, v];
const one = (u: Admin | Guest) => [u];
console.log(orNull(true, admin), both(guest, admin), one(admin));

// In either order, and the same as in a generic function.
const either = <S, T>(b: boolean, left: S, right: T): S | T => b ? left : right;
export const branch = (b: boolean) => b ? guest : admin;
export const swapped = (b: boolean) => b ? admin : guest;
export const fallback = (u: Guest | undefined) => u ?? admin;
export const returned = (n: bigint) => {
    if (n === 1) return guest;
    if (n === 2) return admin;
    return null;
};
export const matched = (v: bigint | string) => match(v, (n: bigint) => guest, text => admin);
export const rest = (v: Admin | string) => match(v, (text: string) => guest, rest => rest);
export const list = [guest, admin, guest];
export const spreadList = [...[guest], ...[admin]];
console.log(branch(false), swapped(true), fallback(undefined), returned(2), matched("x"), rest(admin), list, spreadList, either(false, guest, admin));

// Members that convert to each other.
type Width = { x: bigint; y?: string };
type Height = { x: bigint; z?: string };
const width: Width = { x: 1, y: "y" };
const height: Height = { x: 2, z: "z" };
export const size = (b: boolean) => b ? width : height;
console.log(size(true), size(false), [width, height]);

// A property that a later spread can leave out.
const change: { user?: Guest } = {};
export const spread = { ...{ user: admin }, ...change };
export const writtenFirst = { user: admin, ...change };
console.log(spread, writtenFirst);

// A type that isn't a record, next to one that it would be a subtype of.
export const orEmpty = (v: string | undefined) => v ?? {};
export const textOrEmpty = (b: boolean) => b ? "x" : {};
export const listWithEmpty = ["x", {}];
const none: { v?: {} } = {};
export const spreadWithEmpty = { v: "x", ...none };
const empty = <T extends string>(v: T, b: boolean) => b ? v : {};
export const arrayOrEmpty = (b: boolean) => b ? [1] : {};
export const functionOrEmpty = (b: boolean) => b ? () => "f" : {};
export const arrayOrOptional = (b: boolean, size: { size?: double }) => b ? [1] : size;
console.log(orEmpty("a"), orEmpty(undefined), textOrEmpty(true), textOrEmpty(false), listWithEmpty, spreadWithEmpty, empty("t", true), empty("t", false));
console.log(arrayOrEmpty(true), arrayOrEmpty(false), arrayOrOptional(true, { size: 1.5 }), arrayOrOptional(false, { size: 1.5 }));
class Point { readonly x: bigint; constructor(x: bigint) { this.x = x; } }
const pointOrEmpty = (b: boolean) => b ? new Point(1) : {};
console.log(match(pointOrEmpty(true), (p: Point) => p.x, _ => "empty"), match(pointOrEmpty(false), (p: Point) => p.x, _ => "empty"));

// Identical types are merged, however they are written.
export const points = [{ x: 1.5, y: 2.5 }, { x: 3.5, y: 4.5 }, { y: 5.5, x: 6.5 }];
export const merged = (b: boolean, first: { x: bigint; y: string }, second: { y: string; x: bigint }) => b ? first : second;

// Literals stay next to their base type.
export const oneOrCount = (b: boolean, count: bigint) => b ? 1 : count;
export const nameOrText = (b: boolean, text: string) => b ? "name" : text;
console.log(oneOrCount(true, 2), oneOrCount(false, 2), nameOrText(true, "text"), nameOrText(false, "text"));

// `v ?? w` with a primitive or an array on the left, and a `{}` from a parameter, a rest element and a generic function.
const orGiven = (name: string | undefined, none: {}) => name ?? none;
const numberOrRest = (n: bigint | undefined, { id, ...rest }: { id: bigint }) => n ?? rest;
const genericOrEmpty = <T>(v: T | undefined, w: {}) => v ?? w;
const flag = (b: boolean | undefined, w: {}) => b ?? w;
const half = (n: double | undefined, w: {}) => n ?? w;
const numbers = (n: bigint[] | undefined, w: {}) => n ?? w;
console.log(orGiven("Ann", {}), orGiven(undefined, {}), numberOrRest(2, { id: 1 }), genericOrEmpty("a", {}), flag(true, {}), half(1.5, {}), numbers([1], {}));


//// [staticJoinedUnions.js]
// An inferred union drops nothing: `?:`, `??`, lists, several `return`s, `match` and spreads only join values, and only identical
// types are merged. See "Which member takes a value" in docs/ts-static/type-theory.md.
import { console as __console } from "./ts-static-runtime.mjs";
import { Point as __Point } from "./staticJoinedUnions.classes.mjs";
const ann = { name: "Ann", email: "ann@example.org" };
const bob = { name: "Bob" };
const pick = (b, u, v) => b ? u : v;
const orElse = (u, v) => u ?? v;
const known = (u, v) => u === null ? ((n) => v)(u) : (rest => rest)(u);
const same = (b, u, v) => { if (b)
    return u; return v; };
console.log(pick(true, ann, bob), orElse(ann, bob), known(ann, bob), same(true, ann, bob));
const admin = { name: "Eve", rights: ["edit"] };
const guest = { name: "Joe" };
const orNull = (b, u) => b ? u : null;
const both = (u, v) => [u, v];
const one = (u) => [u];
console.log(orNull(true, admin), both(guest, admin), one(admin));
// In either order, and the same as in a generic function.
const either = (b, left, right) => b ? left : right;
export const branch = (b) => b ? guest : admin;
export const swapped = (b) => b ? admin : guest;
export const fallback = (u) => u ?? admin;
export const returned = (n) => {
    if (n === 1n)
        return guest;
    if (n === 2n)
        return admin;
    return null;
};
export const matched = (v) => typeof v === "bigint" ? ((n) => guest)(v) : (text => admin)(v);
export const rest = (v) => typeof v === "string" ? ((text) => guest)(v) : (rest => rest)(v);
export const list = [guest, admin, guest];
export const spreadList = [...[guest], ...[admin]];
console.log(branch(false), swapped(true), fallback(undefined), returned(2n), matched("x"), rest(admin), list, spreadList, either(false, guest, admin));
const width = { x: 1n, y: "y" };
const height = { x: 2n, z: "z" };
export const size = (b) => b ? width : height;
console.log(size(true), size(false), [width, height]);
// A property that a later spread can leave out.
const change = {};
export const spread = { ...{ user: admin }, ...change };
export const writtenFirst = { user: admin, ...change };
console.log(spread, writtenFirst);
// A type that isn't a record, next to one that it would be a subtype of.
export const orEmpty = (v) => v ?? {};
export const textOrEmpty = (b) => b ? "x" : {};
export const listWithEmpty = ["x", {}];
const none = {};
export const spreadWithEmpty = { v: "x", ...none };
const empty = (v, b) => b ? v : {};
export const arrayOrEmpty = (b) => b ? [1n] : {};
export const functionOrEmpty = (b) => b ? () => "f" : {};
export const arrayOrOptional = (b, size) => b ? [1n] : size;
__console.log(orEmpty("a"), orEmpty(undefined), textOrEmpty(true), textOrEmpty(false), listWithEmpty, spreadWithEmpty, empty("t", true), empty("t", false));
console.log(arrayOrEmpty(true), arrayOrEmpty(false), arrayOrOptional(true, { size: 1.5 }), arrayOrOptional(false, { size: 1.5 }));
class Point extends __Point {
    x;
    constructor(x) { super(); this.x = x; }
}
const pointOrEmpty = (b) => b ? new Point(1n) : {};
console.log((v_1 => v_1 instanceof __Point ? ((p) => p.x)(v_1) : (_ => "empty")(v_1))(pointOrEmpty(true)), (v_2 => v_2 instanceof __Point ? ((p) => p.x)(v_2) : (_ => "empty")(v_2))(pointOrEmpty(false)));
// Identical types are merged, however they are written.
export const points = [{ x: 1.5, y: 2.5 }, { x: 3.5, y: 4.5 }, { y: 5.5, x: 6.5 }];
export const merged = (b, first, second) => b ? first : second;
// Literals stay next to their base type.
export const oneOrCount = (b, count) => b ? 1n : count;
export const nameOrText = (b, text) => b ? "name" : text;
console.log(oneOrCount(true, 2n), oneOrCount(false, 2n), nameOrText(true, "text"), nameOrText(false, "text"));
// `v ?? w` with a primitive or an array on the left, and a `{}` from a parameter, a rest element and a generic function.
const orGiven = (name, none) => name ?? none;
const numberOrRest = (n, { id, ...rest }) => n ?? rest;
const genericOrEmpty = (v, w) => v ?? w;
const flag = (b, w) => b ?? w;
const half = (n, w) => n ?? w;
const numbers = (n, w) => n ?? w;
__console.log(orGiven("Ann", {}), orGiven(undefined, {}), numberOrRest(2n, { id: 1n }), genericOrEmpty("a", {}), flag(true, {}), half(1.5, {}), numbers([1n], {}));
//// [staticJoinedUnions.classes.mjs]
import { Class as __Class } from "./ts-static-runtime.mjs";
export class Point extends __Class {}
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

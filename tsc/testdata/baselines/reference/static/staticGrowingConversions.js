//// [tests/cases/static/staticGrowingConversions.ts] ////

//// [staticGrowingConversions.ts]
// Conversions between types that contain ever larger versions of themselves. They compile if no value changes, or if every level
// needs the same code, which is one function that calls itself. See staticGrowingConversionsErrors.ts for the errors.

type Nested<T> = { v: T; n?: Nested<T[]> };
type Plain<S> = { v: S; n?: Plain<S> };
type Named<S> = { v: S; w: string; n?: Named<S> };

// No value changes
const texts = (x: Nested<"a">): Nested<string> => x;
console.log(texts({ v: "a", n: { v: ["a"] } }));
const literals = (x: Nested<3>): Nested<bigint> => x;
console.log(literals({ v: 3, n: { v: [3] } }));
const plain = (x: Plain<[]>): Nested<string[]> => x;
console.log(plain({ v: [], n: { v: [] } }));

// Every level loses `w`
const named: Named<[]> = { v: [], w: "a", n: { v: [], w: "b", n: { v: [], w: "c" } } };
const nested: Nested<string[]> = named;
console.log(nested);

// In handlers of `match`
const count = (x: Plain<[]> | string): bigint => match(x, (n: Nested<string[]>) => n.v.length, rest => 1);
console.log(count({ v: [] }), count("a"));
const drop = (x: Named<[]> | string) => match(x, (n: Nested<string[]>) => n, rest => rest);
console.log(drop(named), drop("a"));
const inRecord = (x: { a: Named<[]> } | { a: string }) => match(x, (r: { a: Nested<string[]> }) => r, rest => rest);
console.log(inRecord({ a: named }), inRecord({ a: "a" }));

// Inside of other types
type Log = { at: Named<[]>; more: string; sub?: Log };
type ShortLog = { at: Nested<string[]>; sub?: ShortLog };
const log = (x: Log): ShortLog => x;
console.log(log({ at: { v: [], w: "a" }, more: "m", sub: { at: { v: [], w: "b" }, more: "m" } }));
const all = (x: { [key: string]: Named<[]>[] }): { [key: string]: (Nested<string[]> | null)[] } => x;
console.log(all({ x: [named] }));

// Unions, tuples and dictionaries that grow
type Tagged<T> = { kind: "leaf"; leaf: T; tag: string } | { kind: "node"; node: Tagged<[T, T]>; names: { [key: string]: T } };
type Tree<T> = { kind: "leaf"; leaf: T } | { kind: "node"; node: Tree<[T, T]>; names: { [key: string]: T } };
const tree = (x: Tagged<"a">): Tree<string> => x;
console.log(tree({ kind: "node", node: { kind: "leaf", leaf: ["a", "a"], tag: "t" }, names: { x: "a" } }));

// The part that changes is the same on every level
type Owned<S, T> = { v: S; owner: T | null; n?: Owned<S[], T> };
const owned = (x: Owned<"a", { name: string; mail: string }>): Owned<string, { name: string }> => x;
console.log(owned({ v: "a", owner: null, n: { v: ["a"], owner: { name: "Ann", mail: "ann@example.com" } } }));

// It depends on the level which member takes a value, but none of them changes it.
type Inner<S> = { v: S; n?: Inner<{ i: S }> };
type Either<S> = { v: { i: "a" } | S; n?: Either<{ i: S }> };
const either = (x: Inner<"a">): Either<string> => x;
console.log(either({ v: "a", n: { v: { i: "a" } } }));

// Functions: a parameter and a result lose a property on every level.
type Wide<T> = { f: (x: { p: T }) => { p: T; q: string }; n?: Wide<T[]> };
type Narrow<T> = { f: (x: { p: T; r: bigint }) => { p: T }; n?: Narrow<T[]> };
const narrow = (x: Wide<string>): Narrow<string> => x;
const functions = narrow({
    f: x => { console.log(x); return { p: x.p, q: "q" }; },
    n: { f: x => { console.log(x); return { p: x.p, q: "q" }; } },
});
console.log(functions.f({ p: "a", r: 1 }), functions.n?.f({ p: ["b"], r: 2 }));

// Generic code
type Named2<S> = { v: S; w: string; n?: Named2<S[]> };
type Maybe<S> = { v?: S | null; n?: Maybe<S[]> };
const generic = <T>(x: Named2<T>): Maybe<T> => x;
console.log(generic<string>({ v: "a", w: "a", n: { v: ["b"], w: "b" } }));

// Every version is the same type
type Left<S, T> = { v: S; n?: Left<T, S> };
type Right<S> = { v: { p: S }; n?: Right<S> };
const swap = (x: Left<{ p: string; q: string }, { p: string; q: string }>): Right<string> => x;
console.log(swap({ v: { p: "a", q: "b" }, n: { v: { p: "c", q: "d" } } }));

// The value has the type of a member on every level, so it stays as it is
type OrT<T> = { v: { p: string } | T; n?: OrT<T[]> };
const orT = (x: Nested<{ p: string; q: string }>): OrT<{ p: string; q: string }> => x;
console.log(orT({ v: { p: "a", q: "b" }, n: { v: [{ p: "c", q: "d" }] } }));

export {};


//// [staticGrowingConversions.js]
// Conversions between types that contain ever larger versions of themselves. They compile if no value changes, or if every level
// needs the same code, which is one function that calls itself. See staticGrowingConversionsErrors.ts for the errors.
import { console as __console } from "./ts-static-runtime.mjs";
// No value changes
const texts = (x) => x;
console.log(texts({ v: "a", n: { v: ["a"] } }));
const literals = (x) => x;
console.log(literals({ v: 3n, n: { v: [3n] } }));
const plain = (x) => x;
console.log(plain({ v: [], n: { v: [] } }));
// Every level loses `w`
const named = { v: [], w: "a", n: { v: [], w: "b", n: { v: [], w: "c" } } };
const nested = __convert_1(named);
console.log(nested);
// In handlers of `match`
const count = (x) => typeof x === "object" ? ((n) => BigInt(n.v.length))(x) : (rest => 1n)(x);
console.log(count({ v: [] }), count("a"));
const drop = (x) => typeof x === "object" ? ((n) => n)(__convert_1(x)) : (rest => rest)(x);
__console.log(drop(named), drop("a"));
const inRecord = (x) => typeof x.a === "object" ? ((r) => r)(__convert_2(x)) : (rest => rest)(x);
console.log(inRecord({ a: named }), inRecord({ a: "a" }));
const log = (x) => __convert_3(x);
console.log(log({ at: { v: [], w: "a" }, more: "m", sub: { at: { v: [], w: "b" }, more: "m" } }));
const all = (x) => __convert_4(x);
console.log(all({ x: [named] }));
const tree = (x) => __convert_6(x);
console.log(tree({ kind: "node", node: { kind: "leaf", leaf: ["a", "a"], tag: "t" }, names: { x: "a" } }));
const owned = (x) => __convert_11(x);
console.log(owned({ v: "a", owner: null, n: { v: ["a"], owner: { name: "Ann", mail: "ann@example.com" } } }));
const either = (x) => x;
console.log(either({ v: "a", n: { v: { i: "a" } } }));
const narrow = (x) => __convert_14(x);
const functions = narrow({
    f: x => { console.log(x); return { p: x.p, q: "q" }; },
    n: { f: x => { console.log(x); return { p: x.p, q: "q" }; } },
});
console.log(functions.f({ p: "a", r: 1n }), functions.n?.f({ p: ["b"], r: 2n }));
const generic = (x) => __convert_18(x);
console.log(generic({ v: "a", w: "a", n: { v: ["b"], w: "b" } }));
const swap = (x) => __convert_19(x);
console.log(swap({ v: { p: "a", q: "b" }, n: { v: { p: "c", q: "d" } } }));
const orT = (x) => x;
console.log(orT({ v: { p: "a", q: "b" }, n: { v: [{ p: "c", q: "d" }] } }));
function __convert_1(v) {
    return { v: v.v, ...(Object.hasOwn(v, "n") && { n: __convert_1(v.n) }) };
}
function __convert_2(v) {
    return { a: __convert_1(v.a) };
}
function __convert_3(v) {
    return { at: __convert_1(v.at), ...(Object.hasOwn(v, "sub") && { sub: __convert_3(v.sub) }) };
}
function __convert_4(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, __convert_5(e)]));
}
function __convert_5(v) {
    return v.map(__convert_1);
}
function __convert_6(v) {
    return v.kind === "leaf" ? __convert_10(v) : __convert_7(v);
}
function __convert_7(v) {
    return { kind: v.kind, node: __convert_8(v.node), names: v.names };
}
function __convert_8(v) {
    return v.kind === "leaf" ? __convert_9(v) : __convert_7(v);
}
function __convert_9(v) {
    return { kind: v.kind, leaf: v.leaf };
}
function __convert_10(v) {
    return { kind: v.kind, leaf: v.leaf };
}
function __convert_11(v) {
    return { v: v.v, owner: __convert_12(v.owner), ...(Object.hasOwn(v, "n") && { n: __convert_11(v.n) }) };
}
function __convert_12(v) {
    return v !== null ? __convert_13(v) : v;
}
function __convert_13(v) {
    return { name: v.name };
}
function __convert_14(v) {
    return { f: __convert_15(v.f), ...(Object.hasOwn(v, "n") && { n: __convert_14(v.n) }) };
}
function __convert_15(f) {
    return a1 => __convert_17(f(__convert_16(a1)));
}
function __convert_16(v) {
    return { p: v.p };
}
function __convert_17(v) {
    return { p: v.p };
}
function __convert_18(v) {
    return { v: v.v, ...(Object.hasOwn(v, "n") && { n: __convert_18(v.n) }) };
}
function __convert_19(v) {
    return { v: __convert_20(v.v), ...(Object.hasOwn(v, "n") && { n: __convert_21(v.n) }) };
}
function __convert_20(v) {
    return { p: v.p };
}
function __convert_21(v) {
    return { v: __convert_22(v.v), ...(Object.hasOwn(v, "n") && { n: __convert_19(v.n) }) };
}
function __convert_22(v) {
    return { p: v.p };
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

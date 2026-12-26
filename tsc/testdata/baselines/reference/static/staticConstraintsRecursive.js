//// [tests/cases/static/staticConstraintsRecursive.ts] ////

//// [staticConstraintsRecursive.ts]
// Whether a type argument satisfies its constraint, for types that contain themselves. TypeScript assumes that it does when
// it has looked at three levels, or when a type is compared with itself with other type arguments.

// Ever larger types are compared by their declarations
type N<T> = { v: T; n?: N<T[]> };
type O<T> = { v: T; w: string; n?: O<T[]> };
const first = <T extends N<string>>(t: T): string => t.v;
const second = <T extends N<string>>(t: T): string[] | undefined => t.n?.v;
console.log(first<N<"a">>({ v: "a" }), second<N<"a">>({ v: "a", n: { v: ["a", "a"] } }));
console.log(first<O<string>>({ v: "b", w: "w" }), second({ v: "b", n: { v: ["c"] } }));

// Also in unions, functions, dictionaries and tuples
type Tree<T> = null | { kind: "leaf"; leaf: T } | { kind: "node"; node: Tree<[T, T]>; names: { [key: string]: T } };
const isNode = <T extends Tree<string>>(t: T): boolean => match(t, (t: { kind: "node" }) => true, rest => false);
console.log(isNode<Tree<"a">>(null), isNode<Tree<"a">>({ kind: "node", node: null, names: {} }));
type Calls<T> = { call: (f: (v: T) => bigint) => bigint; n?: Calls<{ inner: T }> };
const call = <T extends Calls<string>>(t: T): bigint => t.call(v => v.length);
console.log(call<Calls<"a">>({ call: f => f("a") }));

// Two declarations that use each other
type Even<T> = { v: T; n?: Odd<T[]> };
type Odd<T> = { v: T; n?: Even<T[]>; odd?: true };
const even = <T extends Even<string>>(t: T): string => t.v;
console.log(even<Even<"a">>({ v: "a" }), even<Odd<"b">>({ v: "b", odd: true }));

// A type parameter of the function around
const outer = <U>(u: U): U => {
    const inner = <T extends N<U>>(t: T): U => t.v;
    return inner<O<U>>({ v: u, w: "w" });
};
console.log(outer("u"));

// Types that don't grow
type List<T> = { v: T; n?: List<T> };
const list = <T extends List<string>>(t: T): string | undefined => t.n?.v;
console.log(list<List<"a" | "b">>({ v: "a", n: { v: "b" } }));
type Swap<A, B> = { a: A; n?: Swap<B, A> };
const swap = <T extends Swap<string, bigint>>(t: T): bigint | undefined => t.n?.a;
console.log(swap<Swap<"a", 1>>({ a: "a", n: { a: 1 } }));
type Each<T> = T extends [infer H, ...infer R] ? { v: H; n: Each<R> } : null;
const fifth = <T extends Each<[1, 2, 3, 4, bigint]>>(t: T): bigint => t.n.n.n.n.v;
console.log(fifth<Each<[1, 2, 3, 4, 5]>>({ v: 1, n: { v: 2, n: { v: 3, n: { v: 4, n: { v: 5, n: null } } } } }));
const json = <T extends Json>(t: T): T => t;
console.log(json({ a: "x", b: ["y", null] }), json<{ [key: string]: string | (string | null)[] }>({ a: "x", b: ["y", null] }));

// Types that grow in two places
type Left<S, T> = { v: S; n?: Left<{ i: S }, T[]>; m?: Right<T, S> };
type Right<S, T> = { v: S; n?: Right<{ i: S }, T[]>; m?: Right<T, S> };
const both = <T extends Right<string, bigint>>(t: T): bigint | undefined => t.m?.v;
console.log(both<Left<"a", bigint>>({ v: "a", m: { v: 1, n: { v: { i: 2 } } } }));
type Maybe<S, T> = { v?: S; n?: Maybe<null | { i: S }, { [key: string]: T }>; m?: Wider<T, S> };
type Wider<S, T> = { v?: S; n?: Wider<null | { i: S }, { [key: string]: T }>; m?: Wider<T, S> };
const maybe = <T extends Wider<string, bigint>>(t: T): bigint | undefined => t.m?.v;
console.log(maybe<Maybe<"a", 3>>({ m: { v: 3 } }));


//// [staticConstraintsRecursive.js]
// Whether a type argument satisfies its constraint, for types that contain themselves. TypeScript assumes that it does when
// it has looked at three levels, or when a type is compared with itself with other type arguments.
import { console as __console } from "./ts-static-runtime.mjs";
const first = (t) => t.v;
const second = (t) => t.n?.v;
__console.log(first({ v: "a" }), second({ v: "a", n: { v: ["a", "a"] } }));
__console.log(first({ v: "b", w: "w" }), second({ v: "b", n: { v: ["c"] } }));
const isNode = (t) => t !== null && t.kind === "node" ? ((t) => true)(__convert_1(t)) : (rest => false)(t);
console.log(isNode(null), isNode({ kind: "node", node: null, names: {} }));
const call = (t) => t.call(v => BigInt(v.length));
console.log(call({ call: f => f("a") }));
const even = (t) => t.v;
__console.log(even({ v: "a" }), even({ v: "b", odd: true }));
// A type parameter of the function around
const outer = (u) => {
    const inner = (t) => t.v;
    return inner({ v: u, w: "w" });
};
console.log(outer("u"));
const list = (t) => t.n?.v;
console.log(list({ v: "a", n: { v: "b" } }));
const swap = (t) => t.n?.a;
console.log(swap({ a: "a", n: { a: 1n } }));
const fifth = (t) => t.n.n.n.n.v;
console.log(fifth({ v: 1n, n: { v: 2n, n: { v: 3n, n: { v: 4n, n: { v: 5n, n: null } } } } }));
const json = (t) => t;
console.log(json({ a: "x", b: ["y", null] }), json({ a: "x", b: ["y", null] }));
const both = (t) => t.m?.v;
console.log(both({ v: "a", m: { v: 1n, n: { v: { i: 2n } } } }));
const maybe = (t) => t.m?.v;
console.log(maybe({ m: { v: 3n } }));
function __convert_1(v) {
    return { kind: v.kind };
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

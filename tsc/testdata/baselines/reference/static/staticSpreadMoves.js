//// [tests/cases/static/staticSpreadMoves.ts] ////

//// [staticSpreadMoves.ts]
// An element after the spread of an optional one moves to its place if that one is missing, so it adds its type to all places
// that it can move to.
type A = [string?];
type B = [bigint?];

const both = (a: A, b: B) => [...a, ...b] as const;
const typed = (a: A, b: B): [...A, ...B] => [...a, ...b];
const wide: [(string | bigint)?, bigint?][] = [both([], [1]), typed(["a"], [1]), typed([], [])];
const first: string | bigint | undefined = both([], [1])[0];
console.log(wide, first);

// Required elements move too. The first place is never empty, but the second one can be.
const one = (a: A): [string | bigint, bigint?] => [...a, 1];
const [x, y] = one([]);
console.log(x, y, one(["a"]));
const array = (a: A): (string | bigint | undefined)[] => [...a, 1];
console.log(array([]));

// Rest elements
const rest = (a: A, b: bigint[]): [(string | bigint)?, ...bigint[]] => [...a, ...b];
const middle = (a: A, b: [bigint, ...boolean[]]): [string | bigint, (bigint | boolean)?, ...boolean[]] => [...a, ...b];
const atEnd = (a: A, b: bigint[]) => [...a, ...b, true] as const;
const last: [...(string | bigint)[], true] = atEnd([], [1]);
console.log(rest([], [1, 2]), rest(["a"], [1]), middle([], [1, true]), middle(["a"], [1]), last.length);

// Three spreads, and elements that can't move
const three = (a: [boolean, string?], b: B, c: A): [boolean, (string | bigint)?, (string | bigint)?, string?] => [...a, ...b, ...c];
const unmoved = (a: [string, bigint], b: A): [boolean, string, bigint, string?] => [true, ...a, ...b];
const alone = (a: [string?, bigint?]): [string?, bigint?] => [...a];
console.log(three([true], [], ["c"]), three([true, "a"], [1], ["c"]), unmoved(["a", 1], []), alone(["a"]));

// In generic code, the places depend on the type arguments.
type Values = (string | bigint | undefined)[];
type Join<X extends Values, Y extends Values> = [...X, ...Y];
const join = <X extends Values, Y extends Values>(x: X, y: Y): Join<X, Y> => [...x, ...y];
const joined: [(string | bigint)?, bigint?] = join<A, B>([], [1]);
const before = <T extends bigint[]>(a: A, t: T): [...A, ...T] => [...a, ...t];
const fixed: [string | bigint, bigint?] = before<[bigint]>([], [1]);
const open: [(string | bigint)?, ...bigint[]] = before([], [1, 2]);
const between = <T extends bigint[]>(a: A, t: T): string | bigint => ([...a, ...t, "end"] as const)[0];
console.log(joined, fixed, open, between([], []), between([], [1]), between(["a"], [1]));

// The moved elements are converted at their new places.
type Point = { x: bigint; y: bigint };
type Named = { x: bigint; name: string };
const points = (a: [Point?], b: [Named?]): [{ x: bigint }?, { x: bigint }?] => [...a, ...b];
const parts = (a: [Point?], b: [Named?]): [({ y: bigint } | { name: string })?, { name: string }?] => [...a, ...b];
console.log(points([], [{ x: 1, name: "a" }]), parts([], [{ x: 1, name: "a" }]), parts([{ x: 1, y: 2 }], [{ x: 3, name: "b" }]));
const doubles = (a: A): [string | double, double?] => [...a, 1];
console.log(doubles([]), doubles(["a"]));

// Parameters
const parameters = (...values: [...A, ...B]): string | bigint | undefined => values[0];
console.log(parameters(), parameters(1), parameters("a", 1));


//// [staticSpreadMoves.js]
import { console as __console } from "./ts-static-runtime.mjs";
const both = (a, b) => [...a, ...b];
const typed = (a, b) => [...a, ...b];
const wide = [both([], [1n]), typed(["a"], [1n]), typed([], [])];
const first = both([], [1n])[0];
console.log(wide, first);
// Required elements move too. The first place is never empty, but the second one can be.
const one = (a) => [...a, 1n];
const [x, y] = one([]);
__console.log(x, y, one(["a"]));
const array = (a) => [...a, 1n];
console.log(array([]));
// Rest elements
const rest = (a, b) => [...a, ...b];
const middle = (a, b) => [...a, ...b];
const atEnd = (a, b) => [...a, ...b, true];
const last = atEnd([], [1n]);
console.log(rest([], [1n, 2n]), rest(["a"], [1n]), middle([], [1n, true]), middle(["a"], [1n]), BigInt(last.length));
// Three spreads, and elements that can't move
const three = (a, b, c) => [...a, ...b, ...c];
const unmoved = (a, b) => [true, ...a, ...b];
const alone = (a) => [...a];
console.log(three([true], [], ["c"]), three([true, "a"], [1n], ["c"]), unmoved(["a", 1n], []), alone(["a"]));
const join = (x, y) => [...x, ...y];
const joined = join([], [1n]);
const before = (a, t) => [...a, ...t];
const fixed = before([], [1n]);
const open = before([], [1n, 2n]);
const between = (a, t) => [...a, ...t, "end"][0];
console.log(joined, fixed, open, between([], []), between([], [1n]), between(["a"], [1n]));
const points = (a, b) => __convert_1([...a, ...b]);
const parts = (a, b) => __convert_4([...a, ...b]);
console.log(points([], [{ x: 1n, name: "a" }]), parts([], [{ x: 1n, name: "a" }]), parts([{ x: 1n, y: 2n }], [{ x: 3n, name: "b" }]));
const doubles = (a) => __convert_9([...a, 1n]);
console.log(doubles([]), doubles(["a"]));
// Parameters
const parameters = (...values) => values[0];
__console.log(parameters(), parameters(1n), parameters("a", 1n));
function __convert_1(v) {
    return v.map((e, i) => i === 0 ? __convert_3(e) : i === 1 ? __convert_2(e) : e);
}
function __convert_2(v) {
    return { x: v.x };
}
function __convert_3(v) {
    return { x: v.x };
}
function __convert_4(v) {
    return v.map((e, i) => i === 0 ? __convert_6(e) : i === 1 ? __convert_5(e) : e);
}
function __convert_5(v) {
    return { name: v.name };
}
function __convert_6(v) {
    return Object.hasOwn(v, "y") ? __convert_8(v) : __convert_7(v);
}
function __convert_7(v) {
    return { name: v.name };
}
function __convert_8(v) {
    return { y: v.y };
}
function __convert_9(v) {
    return v.map((e, i) => i === 0 ? __convert_10(e) : i === 1 ? Number(e) : e);
}
function __convert_10(v) {
    return typeof v === "bigint" ? Number(v) : v;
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

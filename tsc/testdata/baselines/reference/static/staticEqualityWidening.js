//// [tests/cases/static/staticEqualityWidening.ts] ////

//// [one.ts]
const isOneOr = <T extends Data>(v: T | 1, w: T): boolean => v === w;
export const isOne = <T extends Data>(w: T): boolean => isOneOr(1, w);
export const areOnes = <T extends Data>(v: { x: T | 1 }[], w: { x: T }[]): boolean => v === w;

//// [main.ts]
import { areOnes, isOne } from "./one.js";

const one: bigint = 1;
const two: bigint = 2;
const three = 3;
const number = (n: double | bigint): double | bigint => n;
console.log("constant", number(3.0) === three, number(3) === three, number(3.0) === 3);

// Generic functions act as if they were written for each type argument.
console.log("generic", isOne(1.0), isOne(2.0), isOne(one), isOne("1"), isOne<decimal>(1), isOne<double | bigint>(one), isOne<double | bigint>(1.0));
console.log("part", areOnes<double>([{ x: 1 }], [{ x: 1.0 }]), areOnes<bigint>([{ x: 1 }], [{ x: one }]), areOnes<string>([{ x: 1 }], [{ x: "1" }]));

// In `w`, only a `double` comes from a literal.
const isPrice = (v: { x: decimal }, w: { x: 1.5 | bigint }): boolean => v === w;
console.log("literal and bigint", isPrice({ x: 1.5 }, { x: 1.5 }), isPrice({ x: 2 }, { x: two }));
const mixed = (v: 1 | decimal | string, w: 1 | 1.0 | boolean): boolean => v === w;
const several = (v: 2 | decimal | double, w: double): boolean => v === w;
console.log("both sides", mixed(1, 1.0), mixed("1", 1), several(2, 2.0));

// Recursive types
type Ones = { n: 1; next?: Ones } | { m: double; next?: Ones };
type Doubles = { n: double; next?: Doubles };
const areDoubles = (v: Ones, w: Doubles): boolean => v === w;
console.log("recursive", areDoubles({ n: 1, next: { n: 1 } }, { n: 1.0, next: { n: 1.0 } }), areDoubles({ n: 1, next: { n: 1 } }, { n: 1.0, next: { n: 2.0 } }), areDoubles({ n: 1 }, { n: 1.0, next: { n: 1.0 } }));

// `kind` tells the members apart, so `x` is a literal in only one of them.
type Left = { kind: "a"; x: 1 } | { kind: "b"; x: bigint };
type Right = { kind: "a"; x: double } | { kind: "b"; x: double | bigint };
const sameKind = (v: Left, w: Right): boolean => v === w;
console.log("kind", sameKind({ kind: "a", x: 1 }, { kind: "a", x: 1.0 }), sameKind({ kind: "a", x: 1 }, { kind: "a", x: 2.0 }), sameKind({ kind: "b", x: one }, { kind: "b", x: 1.0 }), sameKind({ kind: "b", x: one }, { kind: "b", x: one }));


//// [one.js]
const isOneOr = () => { };
export const isOne = () => { };
export const areOnes = () => { };
//// [main.js]
import { equal as __equal, equalLiteral as __equalLiteral, toDecimal as __toDecimal } from "./ts-static-runtime.mjs";
import { areOnes, isOne } from "./one.js";
const one = 1n;
const two = 2n;
const three = 3n;
const number = (n) => n;
console.log("constant", number(3.0) == three, number(3) == three, number(3.0) == 3n);
// Generic functions act as if they were written for each type argument.
console.log("generic", isOne_1(1.0), isOne_1(2.0), isOne_2(one), isOne_2("1"), isOne_3(__toDecimal(1n)), isOne_4(one), isOne_4(1.0));
console.log("part", areOnes_1([{ x: 1 }], [{ x: 1.0 }]), areOnes_2([{ x: 1n }], [{ x: one }]), areOnes_2([{ x: 1n }], [{ x: "1" }]));
// In `w`, only a `double` comes from a literal.
const isPrice = (v, w) => __equal(v, w, { x: (a, b) => __equalLiteral(a, b, void 0, "number") });
console.log("literal and bigint", isPrice({ x: __toDecimal(1.5) }, { x: 1.5 }), isPrice({ x: __toDecimal(2n) }, { x: two }));
const mixed = (v, w) => ((a, b) => (__equalLiteral(b, a) || __equalLiteral(a, b)))(v, w);
const several = (v, w) => __equalLiteral(w, v);
console.log("both sides", mixed(1n, 1.0), mixed("1", 1n), several(2n, 2.0));
const areDoubles = (v, w) => __equal(v, w, { n: (a, b) => a == b, next: function same_1(a, b) { return __equal(a, b, { n: (a, b) => a == b, next: same_1 }); } });
console.log("recursive", areDoubles({ n: 1n, next: { n: 1n } }, { n: 1.0, next: { n: 1.0 } }), areDoubles({ n: 1n, next: { n: 1n } }, { n: 1.0, next: { n: 2.0 } }), areDoubles({ n: 1n }, { n: 1.0, next: { n: 1.0 } }));
const sameKind = (v, w) => ((a, b) => (__equal(a, b) || __equal(a, b, { kind: (a, b) => a === "a" && a === b, x: (a, b) => a == b })))(v, w);
console.log("kind", sameKind({ kind: "a", x: 1n }, { kind: "a", x: 1.0 }), sameKind({ kind: "a", x: 1n }, { kind: "a", x: 2.0 }), sameKind({ kind: "b", x: one }, { kind: "b", x: 1.0 }), sameKind({ kind: "b", x: one }, { kind: "b", x: one }));
function isOne_1(w) { return isOneOr_1(1n, w); }
function isOneOr_1(v, w) { return __equalLiteral(w, v); }
function isOne_2(w) { return isOneOr_2(1n, w); }
function isOneOr_2(v, w) { return v === w; }
function isOne_3(w) { return isOneOr_3(1n, w); }
function isOneOr_3(v, w) { return __equalLiteral(w, v); }
function isOne_4(w) { return isOneOr_4(1n, w); }
function isOneOr_4(v, w) { return __equal(v, w); }
function areOnes_1(v, w) { return __equal(v, w, {}, (a, b) => __equal(a, b, { x: (a, b) => __equalLiteral(b, a) })); }
function areOnes_2(v, w) { return __equal(v, w); }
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

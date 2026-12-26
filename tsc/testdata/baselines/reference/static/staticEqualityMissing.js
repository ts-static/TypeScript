//// [tests/cases/static/staticEqualityMissing.ts] ////

//// [staticEqualityMissing.ts]
// Members of these unions are equal although their types have different properties or elements: a missing property equals
// `undefined`, and two empty lists are equal. Then the literals next to them still widen.

type Text = string;

const tuple = (a: Text | [{ k: undefined }, 2], b: Text | [{}, 2.0]): boolean => a === b;
console.log("tuple", tuple([{ k: undefined }, 2], [{}, 2.0]));

const optional = (a: Text | [{ k?: double }, 2 | 3], b: Text | [{}, 2.0]): boolean => a === b;
console.log("optional", optional([{}, 2], [{}, 2.0]), optional([{ k: 1.0 }, 2], [{}, 2.0]), optional([{}, 3], [{}, 2.0]));

const record = (a: Text | { p: { k: undefined }; n: 2 }, b: Text | { p: {}; n: 2.0 }): boolean => a === b;
console.log("record", record({ p: { k: undefined }, n: 2 }, { p: {}, n: 2.0 }));

const array = (a: Text | [{ k: undefined }[], 2], b: Text | [{}[], 2.0]): boolean => a === b;
console.log("array", array([[{ k: undefined }], 2], [[{}], 2.0]), array([[{ k: undefined }], 2], [[], 2.0]));

type Entries = { [key: string]: { k: undefined } };
type Empties = { [key: string]: {} };
const dictionary = (a: Text | { p: Entries; n: 2 }, b: Text | { p: Empties; n: 2.0 }): boolean => a === b;
console.log("dictionary", dictionary({ p: { x: { k: undefined } }, n: 2 }, { p: { x: {} }, n: 2.0 }), dictionary({ p: { x: { k: undefined } }, n: 2 }, { p: { y: {} }, n: 2.0 }));

type Counts = { [key: string]: double };
const recordOrDictionary = (a: Text | { p: { x: double }; n: 2 }, b: Text | { p: Counts; n: 2.0 }): boolean => a === b;
console.log("record or dictionary", recordOrDictionary({ p: { x: 1.0 }, n: 2 }, { p: { x: 1.0 }, n: 2.0 }));

const decimals = (a: Text | [{ k: undefined }, 1.5], b: Text | [{}, decimal]): boolean => a === b;
console.log("decimal", decimals([{ k: undefined }, 1.5], [{}, 1.5]));

const emptyArrays = (a: Text | [string[], 2], b: Text | [boolean[], 2.0]): boolean => a === b;
console.log("empty arrays", emptyArrays([[], 2], [[], 2.0]), emptyArrays([["a"], 2], [[true], 2.0]));

const emptyDictionaries = (a: Text | { p: { [key: string]: string }; n: 2 }, b: Text | { p: Counts; n: 2.0 }): boolean => a === b;
console.log("empty dictionaries", emptyDictionaries({ p: {}, n: 2 }, { p: {}, n: 2.0 }));

type Tree = { n: 2; note: undefined; children: Tree[] };
type Forest = { n: 2.0; children: Forest[] };
const recursive = (a: Text | [Tree, 2], b: Text | [Forest, 2.0]): boolean => a === b;
console.log("recursive", recursive([{ n: 2, note: undefined, children: [{ n: 2, note: undefined, children: [] }] }, 2], [{ n: 2.0, children: [{ n: 2.0, children: [] }] }, 2.0]));

// The type argument can be the other type.
const generic = <T extends Data>(a: Text | [T, 2], b: Text | [{ x: double }, 2.0]): boolean => a === b;
console.log("generic", generic<{ x: double }>([{ x: 1.0 }, 2], [{ x: 1.0 }, 2.0]), generic<{ x: double }>([{ x: 1.0 }, 2], [{ x: 3.0 }, 2.0]));
const twoGeneric = <T extends Data, U extends Data>(a: Text | [T, 2], b: Text | [U, 2.0]): boolean => a === b;
console.log("two generic", twoGeneric<string, string>(["a", 2], ["a", 2.0]), twoGeneric<string, double>(["a", 2], [1.0, 2.0]));
const genericText = <T extends Data>(a: boolean | [T, 2], b: boolean | [string, 2.0]): boolean => a === b;
console.log("generic text", genericText<string>(["a", 2], ["a", 2.0]));
const constrained = <T extends Data & { x: double }>(a: Text | [T, 2], b: Text | [{ x: double }, 2.0]): boolean => a === b;
console.log("constrained", constrained([{ x: 1.0 }, 2], [{ x: 1.0 }, 2.0]));

// The second member of `a` is never equal, because `y` can't be missing. So its `bigint` doesn't keep `1` from widening.
const told = (a: [{ x: double }, 1] | [{ x: double; y: string }, double | bigint], b: [{ x: double }, double]): boolean => a === b;
console.log("never equal", told([{ x: 1.0 }, 1], [{ x: 1.0 }, 1.0]), told([{ x: 1.0, y: "a" }, 1], [{ x: 1.0 }, 1.0]));


//// [staticEqualityMissing.js]
// Members of these unions are equal although their types have different properties or elements: a missing property equals
// `undefined`, and two empty lists are equal. Then the literals next to them still widen.
import { equal as __equal, equalLiteral as __equalLiteral, toDecimal as __toDecimal } from "./ts-static-runtime.mjs";
const tuple = (a, b) => __equal(a, b, { "1": (a, b) => a == b });
console.log("tuple", tuple([{ k: undefined }, 2n], [{}, 2.0]));
const optional = (a, b) => __equal(a, b, { "1": (a, b) => a == b });
console.log("optional", optional([{}, 2n], [{}, 2.0]), optional([{ k: 1.0 }, 2n], [{}, 2.0]), optional([{}, 3n], [{}, 2.0]));
const record = (a, b) => __equal(a, b, { n: (a, b) => a == b });
console.log("record", record({ p: { k: undefined }, n: 2n }, { p: {}, n: 2.0 }));
const array = (a, b) => __equal(a, b, { "1": (a, b) => a == b });
console.log("array", array([[{ k: undefined }], 2n], [[{}], 2.0]), array([[{ k: undefined }], 2n], [[], 2.0]));
const dictionary = (a, b) => __equal(a, b, { n: (a, b) => a == b });
console.log("dictionary", dictionary({ p: { x: { k: undefined } }, n: 2n }, { p: { x: {} }, n: 2.0 }), dictionary({ p: { x: { k: undefined } }, n: 2n }, { p: { y: {} }, n: 2.0 }));
const recordOrDictionary = (a, b) => __equal(a, b, { n: (a, b) => a == b });
console.log("record or dictionary", recordOrDictionary({ p: { x: 1.0 }, n: 2n }, { p: { x: 1.0 }, n: 2.0 }));
const decimals = (a, b) => __equal(a, b, { "1": (a, b) => __equalLiteral(b, a) });
console.log("decimal", decimals([{ k: undefined }, 1.5], [{}, __toDecimal(1.5)]));
const emptyArrays = (a, b) => __equal(a, b, { "1": (a, b) => a == b });
console.log("empty arrays", emptyArrays([[], 2n], [[], 2.0]), emptyArrays([["a"], 2n], [[true], 2.0]));
const emptyDictionaries = (a, b) => __equal(a, b, { n: (a, b) => a == b });
console.log("empty dictionaries", emptyDictionaries({ p: {}, n: 2n }, { p: {}, n: 2.0 }));
const recursive = (a, b) => __equal(a, b, { "0": function same_1(a, b) { return __equal(a, b, { children: function same_2(a, b) { return __equal(a, b, {}, same_1); }, n: (a, b) => a == b }); }, "1": (a, b) => a == b });
console.log("recursive", recursive([{ n: 2n, note: undefined, children: [{ n: 2n, note: undefined, children: [] }] }, 2n], [{ n: 2.0, children: [{ n: 2.0, children: [] }] }, 2.0]));
// The type argument can be the other type.
const generic = (a, b) => __equal(a, b, { "1": (a, b) => a == b });
console.log("generic", generic([{ x: 1.0 }, 2n], [{ x: 1.0 }, 2.0]), generic([{ x: 1.0 }, 2n], [{ x: 3.0 }, 2.0]));
const twoGeneric = (a, b) => __equal(a, b, { "1": (a, b) => a == b });
const twoGeneric_1 = (a, b) => __equal(a, b);
console.log("two generic", twoGeneric(["a", 2n], ["a", 2.0]), twoGeneric_1(["a", 2n], [1.0, 2.0]));
const genericText = (a, b) => __equal(a, b, { "1": (a, b) => a == b });
console.log("generic text", genericText(["a", 2n], ["a", 2.0]));
const constrained = (a, b) => __equal(a, b, { "1": (a, b) => a == b });
console.log("constrained", constrained([{ x: 1.0 }, 2n], [{ x: 1.0 }, 2.0]));
// The second member of `a` is never equal, because `y` can't be missing. So its `bigint` doesn't keep `1` from widening.
const told = (a, b) => __equal(a, b, { "1": (a, b) => a == b });
console.log("never equal", told([{ x: 1.0 }, 1n], [{ x: 1.0 }, 1.0]), told([{ x: 1.0, y: "a" }, 1], [{ x: 1.0 }, 1.0]));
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

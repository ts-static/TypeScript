//// [tests/cases/static/staticEqualityNumbers.ts] ////

//// [staticEqualityNumbers.ts]
type Number = double | bigint;

// A whole number is compared with a `double` as a `double`, and with a `bigint` as a `bigint`.
const isThree = (v: Number): boolean => v === 3;
const isNotThree = (v: Number | undefined): boolean => 3 !== v;
const isLarge = (v: Number): boolean => v === 9007199254740993;
const isDoubleThree = (v: Number): boolean => v === 3.0;
console.log([isThree(3), isThree(3.0), isThree(4), isThree(3.5)], [isNotThree(3), isNotThree(3.0), isNotThree(undefined)], [isDoubleThree(3.0), isDoubleThree((3 satisfies bigint))]);
const three: bigint = 3;
const large: bigint = 9007199254740993;
console.log(isThree(three), isDoubleThree(three), isLarge(large), isLarge(9007199254740992.0));

// JavaScript's `==` would be wrong for texts and booleans.
const isOne = (v: Number | string | boolean): boolean => v === 1;
const isMinusOne = (v: Number | string): boolean => v !== -1;
const one: bigint = 1;
console.log(isOne(one), isOne(1.0), isOne("1"), isOne(true), isMinusOne(-1.0), isMinusOne("-1"));
const read = (v: Number | string): Number | string => {
    console.log("read");
    return v;
};
console.log(read(1.0) === 1, read("1") === 1);

// Variables whose type is a literal.
const isSmall = (v: Number, w: 1 | 2): boolean => v === w;
const isSmallOrText = (v: Number | string, w: 1 | 2 | "1"): boolean => w === v;
console.log(isSmall(one, 1), isSmall(2.0, 2), isSmall(2.0, 1), isSmallOrText(1.0, 1), isSmallOrText("1", 1), isSmallOrText("1", "1"));

// Other values are different if one is a `bigint` and the other a `double`.
const same = (v: Number, w: Number): boolean => v === w;
console.log(same(one, 1.0), same(one, one), same(1.0, 1.0));

// `decimal`
const isPrice = (v: decimal): boolean => v === 1.50;
const isWhole = (v: decimal | undefined): boolean => 3 === v;
const isAny = (v: decimal | double | string): boolean[] => [v === 1.5, v === 3, v === "3"];
const isExact = (v: decimal | double): boolean => v === 0.10000000000000000001;
const isJson = (v: Json): boolean[] => [v === 3, v === 1.5, v === "3", v === null];
const sameDecimal = (v: decimal, w: decimal): boolean => v === w;
const price: decimal = 1.5;
const exact: decimal = 0.10000000000000000001;
const tenth: decimal = 0.1;
console.log(isPrice(price), isPrice(3), isWhole(3), isWhole(undefined), isAny(price), isAny(1.5), isAny(3.0), isAny("3"), sameDecimal(1.0, 1), sameDecimal(1, 2));
console.log(isExact(exact), isExact(tenth), isExact(0.1), match(JSON.parse("3"), (e: Error) => [], rest => isJson(rest)), isJson(1.5), isJson("3"));

// Properties and elements.
type Item = { count: Number; name: string };
const isItem = (v: Item, w: { count: 3; name: string }): boolean => v === w;
const isLiteral = (v: Item): boolean => v === { count: 3, name: "a" };
const areOnes = (v: Number[], w: 1[]): boolean => v === w;
const isPair = (v: [Number, decimal | string]): boolean => v !== [1, 2];
console.log(isItem({ count: 3.0, name: "a" }, { count: 3, name: "a" }), isItem({ count: three, name: "a" }, { count: 3, name: "b" }), isLiteral({ count: 3.0, name: "a" }), isLiteral({ count: three, name: "a" }));
console.log(areOnes([1.0, one], [1, 1]), areOnes([1.0], [1, 1]), isPair([1.0, 2]), isPair([one, "2"]));

// Narrowing.
const narrow = (v: 3.0 | bigint | string): 3 | 3.0 | undefined => v === 3 ? v : undefined;
const others = (v: 3 | 3.0 | 4 | "a"): 4 | "a" | undefined => v === 3 ? undefined : v;
const all = (v: Number | decimal): 3 | 3.0 | decimal | undefined => v === 3 ? v : undefined;
console.log(narrow(3.0), narrow(three), narrow("3"), others(3.0), others(3), others(4), others("a"), all(3.0));
type Tagged = { k: 3.0; a: string } | { k: 3; b: string } | { k: 4; c: string };
const tagged = (v: Tagged): string => v.k !== 3 ? v.c : match(v, ({ a }: { a: string }) => a, ({ b }) => b);
const open = (v: { k: 3.0; a: string } | { k: bigint; b: string }): string => v.k === 3 ? match(v, ({ a }) => a, ({ b }) => b) : "other";
console.log(tagged({ k: 3.0, a: "a" }), tagged({ k: 3, b: "b" }), tagged({ k: 4, c: "c" }), open({ k: 3.0, a: "a" }), open({ k: three, b: "b" }), open({ k: one, b: "b" }));

// All members of a union share one comparison, which must not compare a `double` as if it were a literal.
const nan: double = 0.0 / 0.0;
const isMember = (v: { k: "a"; x: 1 } | { k: "b"; x: string }, w: { k: "a"; x: double } | { k: "b"; x: string }): boolean => v === w;
const isEntry = (v: { [key: string]: 1 | null }, w: { [key: string]: 1.0 | null }): boolean => v === w;
const isSameList = (v: [2] | [string[]], w: [double] | [string[]]): boolean => v === w;
const isSmallList = (v: [double], w: [1 | double]): boolean => v === w;
const isCounted = (v: { [key: string]: 2.0 | null }, w: { [key: string]: decimal | null }): boolean => v === w;
console.log(isMember({ k: "a", x: 1 }, { k: "a", x: 1.0 }), isMember({ k: "b", x: "1" }, { k: "a", x: 1.0 }), isEntry({ a: 1 }, { a: 1.0 }), isEntry({ a: null }, {}));
console.log(isSameList([2], [2.0]), isSameList([["2"]], [["2"]]), isSameList([["2"]], [2.0]), isSmallList([nan], [nan]), isSmallList([1.0], [1]), isCounted({ a: 2.0 }, { a: 2 }), isCounted({ a: 2.0 }, { a: 3 }));


//// [staticEqualityNumbers.js]
import { Error as __Error, JSON as __JSON, console as __console, equal as __equal, equalLiteral as __equalLiteral, toDecimal as __toDecimal } from "./ts-static-runtime.mjs";
// A whole number is compared with a `double` as a `double`, and with a `bigint` as a `bigint`.
const isThree = (v) => v == 3n;
const isNotThree = (v) => 3n != v;
const isLarge = (v) => v === 9007199254740993n;
const isDoubleThree = (v) => v === 3.0;
console.log([isThree(3), isThree(3.0), isThree(4), isThree(3.5)], [isNotThree(3), isNotThree(3.0), isNotThree(undefined)], [isDoubleThree(3.0), isDoubleThree(3)]);
const three = 3n;
const large = 9007199254740993n;
console.log(isThree(three), isDoubleThree(three), isLarge(large), isLarge(9007199254740992.0));
// JavaScript's `==` would be wrong for texts and booleans.
const isOne = (v) => (v === 1n || v === 1);
const isMinusOne = (v) => (v !== -1n && v !== -1);
const one = 1n;
console.log(isOne(one), isOne(1.0), isOne("1"), isOne(true), isMinusOne(-1.0), isMinusOne("-1"));
const read = (v) => {
    console.log("read");
    return v;
};
console.log((v_1 => v_1 === 1n || v_1 === 1)(read(1.0)), (v_2 => v_2 === 1n || v_2 === 1)(read("1")));
// Variables whose type is a literal.
const isSmall = (v, w) => v == w;
const isSmallOrText = (v, w) => __equalLiteral(v, w);
console.log(isSmall(one, 1n), isSmall(2.0, 2n), isSmall(2.0, 1n), isSmallOrText(1.0, 1n), isSmallOrText("1", 1n), isSmallOrText("1", "1"));
// Other values are different if one is a `bigint` and the other a `double`.
const same = (v, w) => __equal(v, w);
console.log(same(one, 1.0), same(one, one), same(1.0, 1.0));
// `decimal`
const isPrice = (v) => __equal(v, __toDecimal(1.50));
const isWhole = (v) => __equal(__toDecimal(3n), v);
const isAny = (v) => [__equalLiteral(v, 1.5), __equalLiteral(v, 3n), v === "3"];
const isExact = (v) => __equalLiteral(v, 0.10000000000000000001, __toDecimal("0.10000000000000000001"));
const isJson = (v) => [__equal(v, __toDecimal(3n)), __equal(v, __toDecimal(1.5)), v === "3", v === null];
const sameDecimal = (v, w) => __equal(v, w);
const price = __toDecimal(1.5);
const exact = __toDecimal("0.10000000000000000001");
const tenth = __toDecimal(0.1);
console.log(isPrice(price), isPrice(__toDecimal(3n)), isWhole(__toDecimal(3n)), isWhole(undefined), isAny(price), isAny(__toDecimal(1.5)), isAny(__toDecimal(3.0)), isAny("3"), sameDecimal(__toDecimal(1.0), __toDecimal(1n)), sameDecimal(__toDecimal(1n), __toDecimal(2n)));
console.log(isExact(exact), isExact(tenth), isExact(__toDecimal(0.1)), (v_3 => v_3 instanceof __Error ? ((e) => [])(v_3) : (rest => isJson(rest))(v_3))(__JSON.parse("3")), isJson(__toDecimal(1.5)), isJson("3"));
const isItem = (v, w) => __equal(v, w, { count: (a, b) => a == b });
const isLiteral = (v) => __equal(v, { count: 3n, name: "a" }, { count: (a, b) => a == b });
const areOnes = (v, w) => __equal(v, w, {}, (a, b) => a == b);
const isPair = (v) => !__equal(v, [1n, 2n], { "0": (a, b) => a == b, "1": (a, b) => __equalLiteral(a, b) });
console.log(isItem({ count: 3.0, name: "a" }, { count: 3n, name: "a" }), isItem({ count: three, name: "a" }, { count: 3n, name: "b" }), isLiteral({ count: 3.0, name: "a" }), isLiteral({ count: three, name: "a" }));
console.log(areOnes([1.0, one], [1n, 1n]), areOnes([1.0], [1n, 1n]), isPair([1.0, __toDecimal(2n)]), isPair([one, "2"]));
// Narrowing.
const narrow = (v) => (v === 3n || v === 3) ? v : undefined;
const others = (v) => (v === 3n || v === 3) ? undefined : v;
const all = (v) => __equalLiteral(v, 3n) ? v : undefined;
console.log(narrow(3.0), narrow(three), narrow("3"), others(3.0), others(3n), others(4n), others("a"), all(3.0));
const tagged = (v) => v.k != 3n ? v.c : typeof v.k === "number" ? (({ a }) => a)(__convert_1(v)) : (({ b }) => b)(v);
const open = (v) => v.k == 3n ? typeof v.k === "number" ? (({ a }) => a)(v) : (({ b }) => b)(v) : "other";
__console.log(tagged({ k: 3.0, a: "a" }), tagged({ k: 3n, b: "b" }), tagged({ k: 4n, c: "c" }), open({ k: 3.0, a: "a" }), open({ k: three, b: "b" }), open({ k: one, b: "b" }));
// All members of a union share one comparison, which must not compare a `double` as if it were a literal.
const nan = 0.0 / 0.0;
const isMember = (v, w) => __equal(v, w, { x: (a, b) => __equalLiteral(b, a) });
const isEntry = (v, w) => __equal(v, w, {}, (a, b) => __equalLiteral(b, a));
const isSameList = (v, w) => __equal(v, w, { "0": (a, b) => __equalLiteral(b, a) });
const isSmallList = (v, w) => __equal(v, w, { "0": (a, b) => __equalLiteral(a, b) });
const isCounted = (v, w) => __equal(v, w, {}, (a, b) => __equalLiteral(b, a));
console.log(isMember({ k: "a", x: 1n }, { k: "a", x: 1.0 }), isMember({ k: "b", x: "1" }, { k: "a", x: 1.0 }), isEntry({ a: 1n }, { a: 1.0 }), isEntry({ a: null }, {}));
console.log(isSameList([2n], [2.0]), isSameList([["2"]], [["2"]]), isSameList([["2"]], [2.0]), isSmallList([nan], [nan]), isSmallList([1.0], [1n]), isCounted({ a: 2.0 }, { a: __toDecimal(2n) }), isCounted({ a: 2.0 }, { a: __toDecimal(3n) }));
function __convert_1(v) {
    return { a: v.a };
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

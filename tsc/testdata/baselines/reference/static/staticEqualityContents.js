//// [tests/cases/static/staticEqualityContents.ts] ////

//// [staticEqualityContents.ts]
type Point = { x: double; y?: string | undefined };
type Line = { from: Point; to: Point };

const same = (p: Line, q: Line): boolean => p === q;
const different = (p: Line, q: Line): boolean => p !== q;
const line: Line = { from: { x: 1.0 }, to: { x: 2.0, y: "b" } };
console.log(same(line, line), same(line, { from: { x: 1.0 }, to: { x: 2.0, y: "b" } }), different(line, { from: { x: 1.0 }, to: { x: 2.0, y: "c" } }));

// A missing optional property equals `undefined`, and the order of the properties doesn't matter.
const samePoint = (p: Point, q: Point): boolean => p === q;
console.log(samePoint({ x: 1.0 }, { x: 1.0, y: undefined }), samePoint({ x: 1.0, y: undefined }, { x: 1.0 }), samePoint({ x: 1.0 }, { x: 1.0, y: "" }), samePoint({ y: "a", x: 1.0 }, { x: 1.0, y: "a" }));

// Arrays and tuples. The length counts.
const sameLists = (p: Point[][], q: Point[][]): boolean => p === q;
const sameTuples = (p: [bigint, (string | undefined)?], q: [bigint, (string | undefined)?]): boolean => p === q;
const sameElements = (p: [double, double], q: double[]): boolean => p === q;
const isEmpty = (p: string[]): boolean => p === [];
console.log(sameLists([[{ x: 1.0 }], []], [[{ x: 1.0 }], []]), sameLists([[]], []), sameLists([[{ x: 1.0 }]], [[{ x: 2.0 }]]));
console.log(sameTuples([1], [1]), sameTuples([1], [1, undefined]), sameElements([1.0, 2.0], [1.0, 2.0]), sameElements([1.0, 2.0], [1.0]), isEmpty([]), isEmpty(["a"]));

// Dictionaries, also with names that every JavaScript object inherits.
type Counts = { [key: string]: bigint | undefined };
const sameCounts = (p: Counts, q: Counts): boolean => p === q;
console.log(sameCounts({ a: 1, toString: 2 }, { toString: 2, a: 1 }), sameCounts({ a: 1 }, { a: 1, b: undefined }), sameCounts({}, { constructor: 1 }), sameCounts({ a: 1 }, { b: 1 }));
type Odd = { toString?: string; constructor?: bigint };
const sameOdd = (p: Odd, q: Odd): boolean => p === q;
console.log(sameOdd({}, {}), sameOdd({ constructor: 1 }, { constructor: 1 }), sameOdd({}, { toString: "a" }));

// Members of unions are equal when their contents are.
type Shape = { kind: "circle"; radius: double } | { kind: "square"; side: double } | undefined;
const sameShape = (p: Shape, q: Shape): boolean => p === q;
const isCircle = (p: Shape, q: { kind: "circle"; radius: double }): boolean => p === q;
const mixed = (p: Point | string | null, q: Point | string[] | null): boolean => p === q;
console.log(sameShape({ kind: "circle", radius: 1.0 }, { kind: "circle", radius: 1.0 }), sameShape({ kind: "circle", radius: 1.0 }, { kind: "square", side: 1.0 }), sameShape(undefined, undefined), sameShape(undefined, { kind: "square", side: 1.0 }));
console.log(isCircle({ kind: "circle", radius: 1.0 }, { kind: "circle", radius: 1.0 }), mixed(null, null), mixed("a", ["a"]), mixed({ x: 1.0 }, { x: 1.0 }), mixed({ x: 1.0 }, null));

// The records of these unions have different properties, but both can be a `string`.
const common = (p: { x: double } | string, q: { x: double; y: double } | string): boolean => p === q;
console.log(common("a", "a"), common({ x: 1.0 }, { x: 1.0, y: 1.0 }));

// Literals.
console.log(samePoint({ x: 1.0 }, { x: 1.0 }), ((p: Point) => p === { x: 1 })({ x: 1.0 }), ((p: Point) => p !== { y: "a", x: 1.0 })({ x: 1.0 }), ((p: Point[]) => [{ x: 1.0 }] === p)([{ x: 1.0 }]));
const isWritten = (p: Json): boolean => p === { a: [1, null], b: "b" };
console.log(match(JSON.parse(`{ "b": "b", "a": [1.0, null] }`), (e: Error) => false, rest => isWritten(rest)), isWritten({ a: [] }), ((p: Counts) => p === { a: 1 })({ a: 1, b: undefined }));

// `NaN` equals itself, and so does everything that contains it.
const nan = 0.0 / 0.0;
const sameDouble = (a: double, b: double): boolean => a === b;
const notSameDouble = (a: double | string, b: double | undefined): boolean => a !== b;
console.log(sameDouble(nan, nan), notSameDouble(nan, nan), sameDouble(nan, 1.0), sameDouble(0.0, -0.0), sameDouble(1.5, 1.5), samePoint({ x: nan }, { x: nan }), samePoint({ x: 0.0 }, { x: -0.0 }));

// Nominal types.
const sameError = (a: Error | string, b: Error | string): boolean => a === b;
const sameJson = (a: Json | Error, b: Json | Error): boolean => a === b;
console.log(sameError(new Error("a"), new Error("a")), sameError(new Error("a"), new Error("b")), sameError(new Error("a"), "a"));
console.log(sameJson(JSON.parse(`{ "a": [1.0, null, { "b": 1e2 }] }`), JSON.parse(`{ "a": [1, null, { "b": 100 }] }`)), sameJson(JSON.parse("1"), JSON.parse(`"1"`)));
console.log(sameJson({ message: "a" }, new Error("a")), sameJson([], {}), sameJson({ digits: "1", exponent: null }, 1.0));

// Each operand is evaluated once.
const noisy = (p: Point): Point => {
    console.log("called");
    return p;
};
console.log(noisy({ x: 1.0 }) === noisy({ x: 1.0 }));

// Strings, booleans and `bigint` need no more than JavaScript.
const plain = (a: string, b: string, c: bigint, d: bigint, e: boolean, f: boolean, g: Point | undefined, h: string | undefined): boolean[] => [a === b, c === d, e !== f, g === h, g === undefined];
console.log(plain("a", "a", 1, 1, true, true, undefined, undefined));

// Only the value of a function on one side can be compared.
const optional = (f: (() => string) | undefined, g: undefined, h: (() => string)[]): boolean[] => [f === g, h === []];
console.log(optional(undefined, undefined, []), optional(() => "a", undefined, [() => "a"]));

// Recursive types.
type Tree = { value: bigint; children: Tree[]; parent?: Tree };
const sameTree = (p: Tree, q: Tree): boolean => p === q;
const leaf: Tree = { value: 1, children: [] };
console.log(sameTree({ value: 2, children: [leaf, leaf] }, { value: 2, children: [leaf, { value: 1, children: [] }] }), sameTree(leaf, { value: 1, children: [], parent: leaf }));

// A comparison with an object only rules out primitive values. `{}` can belong to either member.
type Named = { name?: string } | { size?: bigint };
const describe = (v: Named | undefined, w: { size?: bigint }): string => v === w ? match(v, (n: { name: string }) => "name", rest => "other") : "different";
console.log(describe({}, {}), describe({ name: "a" }, {}));


//// [staticEqualityContents.js]
import { Error as __Error, JSON as __JSON, console as __console, equal as __equal, equalLiteral as __equalLiteral, toDecimal as __toDecimal } from "./ts-static-runtime.mjs";
const same = (p, q) => __equal(p, q);
const different = (p, q) => !__equal(p, q);
const line = { from: { x: 1.0 }, to: { x: 2.0, y: "b" } };
console.log(same(line, line), same(line, { from: { x: 1.0 }, to: { x: 2.0, y: "b" } }), different(line, { from: { x: 1.0 }, to: { x: 2.0, y: "c" } }));
// A missing optional property equals `undefined`, and the order of the properties doesn't matter.
const samePoint = (p, q) => __equal(p, q);
console.log(samePoint({ x: 1.0 }, __convert_1({ x: 1.0, y: undefined })), samePoint(__convert_2({ x: 1.0, y: undefined }), { x: 1.0 }), samePoint({ x: 1.0 }, { x: 1.0, y: "" }), samePoint({ y: "a", x: 1.0 }, { x: 1.0, y: "a" }));
// Arrays and tuples. The length counts.
const sameLists = (p, q) => __equal(p, q);
const sameTuples = (p, q) => __equal(p, q);
const sameElements = (p, q) => __equal(p, q);
const isEmpty = (p) => __equal(p, []);
console.log(sameLists([[{ x: 1.0 }], []], [[{ x: 1.0 }], []]), sameLists([[]], []), sameLists([[{ x: 1.0 }]], [[{ x: 2.0 }]]));
console.log(sameTuples([1n], [1n]), sameTuples([1n], [1n, undefined]), sameElements([1.0, 2.0], [1.0, 2.0]), sameElements([1.0, 2.0], [1.0]), isEmpty([]), isEmpty(["a"]));
const sameCounts = (p, q) => __equal(p, q);
console.log(sameCounts({ a: 1n, toString: 2n }, { toString: 2n, a: 1n }), sameCounts({ a: 1n }, { a: 1n, b: undefined }), sameCounts({}, { constructor: 1n }), sameCounts({ a: 1n }, { b: 1n }));
const sameOdd = (p, q) => __equal(p, q);
console.log(sameOdd({}, {}), sameOdd({ constructor: 1n }, { constructor: 1n }), sameOdd({}, { toString: "a" }));
const sameShape = (p, q) => __equal(p, q);
const isCircle = (p, q) => __equal(p, q);
const mixed = (p, q) => __equal(p, q);
console.log(sameShape({ kind: "circle", radius: 1.0 }, { kind: "circle", radius: 1.0 }), sameShape({ kind: "circle", radius: 1.0 }, { kind: "square", side: 1.0 }), sameShape(undefined, undefined), sameShape(undefined, { kind: "square", side: 1.0 }));
console.log(isCircle({ kind: "circle", radius: 1.0 }, { kind: "circle", radius: 1.0 }), mixed(null, null), mixed("a", ["a"]), mixed({ x: 1.0 }, { x: 1.0 }), mixed({ x: 1.0 }, null));
// The records of these unions have different properties, but both can be a `string`.
const common = (p, q) => __equal(p, q);
console.log(common("a", "a"), common({ x: 1.0 }, { x: 1.0, y: 1.0 }));
// Literals.
console.log(samePoint({ x: 1.0 }, { x: 1.0 }), ((p) => __equal(p, { x: 1n }, { x: (a, b) => a == b }))({ x: 1.0 }), ((p) => !__equal(p, { y: "a", x: 1.0 }))({ x: 1.0 }), ((p) => __equal([{ x: 1.0 }], p))([{ x: 1.0 }]));
const isWritten = (p) => __equal(p, { a: [1n, null], b: "b" }, { a: (a, b) => __equal(a, b, {}, (a, b) => __equalLiteral(a, b)) });
console.log((v_1 => v_1 instanceof __Error ? ((e) => false)(v_1) : (rest => isWritten(rest))(v_1))(__JSON.parse(`{ "b": "b", "a": [1.0, null] }`)), isWritten({ a: [] }), ((p) => __equal(p, { a: 1n }))({ a: 1n, b: undefined }));
// `NaN` equals itself, and so does everything that contains it.
const nan = 0.0 / 0.0;
const sameDouble = (a, b) => __equal(a, b);
const notSameDouble = (a, b) => !__equal(a, b);
console.log(sameDouble(nan, nan), notSameDouble(nan, nan), sameDouble(nan, 1.0), sameDouble(0.0, -0.0), sameDouble(1.5, 1.5), samePoint({ x: nan }, { x: nan }), samePoint({ x: 0.0 }, { x: -0.0 }));
// Nominal types.
const sameError = (a, b) => __equal(a, b);
const sameJson = (a, b) => __equal(a, b);
console.log(sameError(new __Error("a"), new __Error("a")), sameError(new __Error("a"), new __Error("b")), sameError(new __Error("a"), "a"));
console.log(sameJson(__JSON.parse(`{ "a": [1.0, null, { "b": 1e2 }] }`), __JSON.parse(`{ "a": [1, null, { "b": 100 }] }`)), sameJson(__JSON.parse("1"), __JSON.parse(`"1"`)));
console.log(sameJson({ message: "a" }, new __Error("a")), sameJson([], {}), sameJson({ digits: "1", exponent: null }, __toDecimal(1.0)));
// Each operand is evaluated once.
const noisy = (p) => {
    console.log("called");
    return p;
};
console.log(__equal(noisy({ x: 1.0 }), noisy({ x: 1.0 })));
// Strings, booleans and `bigint` need no more than JavaScript.
const plain = (a, b, c, d, e, f, g, h) => [a === b, c === d, e !== f, g === h, g === undefined];
console.log(plain("a", "a", 1n, 1n, true, true, undefined, undefined));
// Only the value of a function on one side can be compared.
const optional = (f, g, h) => [f === g, __equal(h, [])];
console.log(optional(undefined, undefined, []), optional(() => "a", undefined, [() => "a"]));
const sameTree = (p, q) => __equal(p, q);
const leaf = { value: 1n, children: [] };
console.log(sameTree({ value: 2n, children: [leaf, leaf] }, { value: 2n, children: [leaf, { value: 1n, children: [] }] }), sameTree(leaf, { value: 1n, children: [], parent: leaf }));
const describe = (v, w) => __equal(v, w) ? typeof v.name === "string" ? ((n) => "name")(v) : (rest => "other")(__convert_3(v)) : "different";
__console.log(describe({}, {}), describe({ name: "a" }, {}));
function __convert_1(v) {
    return { x: v.x };
}
function __convert_2(v) {
    return { x: v.x };
}
function __convert_3(v) {
    return !Object.hasOwn(v, "size") ? v : __convert_4(v);
}
function __convert_4(v) {
    return {};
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

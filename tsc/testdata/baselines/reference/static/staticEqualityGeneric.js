//// [tests/cases/static/staticEqualityGeneric.ts] ////

//// [staticEqualityGeneric.ts]
type Point = { x: double; y?: string };

const same = <T extends Data>(v: T, w: T): boolean => v === w;
const isAbsent = <T extends Data>(v: T | undefined, w: T): boolean => v !== w;
const nan = 0.0 / 0.0;
console.log(same("a", "a"), same(nan, nan), same({ x: 1.0, y: "a" }, { x: 1.0, y: "a" }), same([1, 2], [1, 3]), same<Point | undefined>(undefined, { x: 1.0 }), isAbsent(undefined, 1), isAbsent<bigint>(1, 1));

const contains = <T extends Data>(list: T[], value: T): boolean => list.filter(v => v === value).length > 0;
console.log(contains([{ x: 1.0 }, { x: 2.0 }], { x: 2.0 }), contains<Json>([null, 1.5], 1.5), contains(["a"], "b"), contains([[nan]], [nan]));

// The constraint can also require properties.
const sameItem = <T extends Data & { id: bigint }>(v: T, w: T): boolean => v === w && v.id === w.id;
const byId = <T extends { id: bigint } & Data>(list: T[], id: bigint, other: T): T[] => list.filter(v => v.id === id && v !== other);
console.log(sameItem({ id: 1, name: "a" }, { id: 1, name: "a" }), sameItem({ id: 1, name: "a" }, { id: 1, name: "b" }), byId([{ id: 1, x: 1.0 }, { id: 1, x: 2.0 }], 1, { id: 1, x: 1.0 }));

// One type parameter can depend on another.
const unique = <T extends Data>(list: T[]): T[] => match(list, ([]: []) => [], ([first, ...rest]: [T, ...T[]]) => [first, ...unique(rest.filter(v => v !== first))]);
const pairs = <T extends Data, U extends T>(v: T, w: U, x: U): boolean[] => [same<T>(v, w), w === x, { v } === { v: w }];
console.log(unique([1.5, 2.5, 1.5]), unique([["a"], ["b"], ["a"]]), pairs<Point, Point>({ x: 1.0 }, { x: 1.0 }, { x: 2.0 }));

// Types that contain a type parameter.
const samePair = <T extends Data>(v: [T, T[]], w: [T, T[]]): boolean => v === w;
const sameWithout = <T extends Data & { x: double }>(v: T, w: T): boolean => ({ ...v, x: 0.0 }) === { ...w, x: 0.0 };
console.log(samePair(["a", ["b"]], ["a", ["b"]]), sameWithout({ x: 1.0, y: "a" }, { x: 2.0, y: "a" }));

// Constraints that rule functions out by themselves need no `Data`.
const sameText = <T extends string | double>(v: T, w: T): boolean => v === w;
const sameJson = <T extends Json>(v: T, w: T): boolean => v === w;
console.log(sameText("a", "a"), sameText(nan, nan), sameJson([null], [null]));

// Comparing with a primitive needs no constraint.
const isThree = <T>(v: T): boolean => v === 3;
const isHalf = <T>(v: T): boolean => v === 0.5;
const isText = <T extends Data>(v: T): boolean => v === "3";
const three: bigint = 3;
const decimalThree: decimal = 3;
console.log(isThree(three), isThree(3.0), isThree(decimalThree), isThree("3"), isThree(() => 3), isHalf<decimal>(0.5), isHalf(0.5), isText("3"), isText(three));

// Generic functions as values.
const equal: (v: Point, w: Point) => boolean = same;
const equalLists: <T extends Data>(v: T[], w: T[]) => boolean = same;
console.log(equal({ x: 1.0 }, { x: 1.0 }), equalLists([1], [1]));

// A value that is only known by a constraint can have more properties, which don't count.
const sameInner = <T extends { inner: { x: double } }>(v: T, w: T): boolean => v.inner === w.inner;
console.log(sameInner({ inner: { x: 1.0, y: 1.0 } }, { inner: { x: 1.0, y: 2.0 } }));
type Box<T extends Data> = { value: T };
const sameBox = <T extends Data>(v: Box<T>, w: Box<T>): boolean => v === w;
console.log(sameBox({ value: "a" }, { value: "a" }));

// Types that contain ever larger types.
type Growing<T> = { value: T; next?: Growing<T[]> };
const sameGrowing = (v: Growing<double>, w: Growing<double>): boolean => v === w;
const sameGrowingOf = <T extends Data>(v: Growing<T>, w: Growing<T>): boolean => v === w;
const isSameOrAbsent = (v: Growing<double> | undefined, w: Growing<double>): boolean => v === w;
const one: Growing<double> = { value: 1.0, next: { value: [2.0], next: { value: [[nan]] } } };
const other: Growing<double> = { value: 1.0, next: { value: [2.0], next: { value: [[4.0]] } } };
console.log(sameGrowing(one, { value: 1.0, next: { value: [2.0], next: { value: [[nan]] } } }), sameGrowing(one, other), sameGrowing(one, { value: 1.0 }));
console.log(sameGrowingOf(one, one), sameGrowingOf(one, other), sameGrowingOf<Point>({ value: { x: 1.0 } }, { value: { x: 1.0 } }), isSameOrAbsent(undefined, one), isSameOrAbsent(one, one));
console.log(same(one, one), same(one, other), same<Growing<double>[]>([one], [other]), contains([one, other], other));

// Several types can grow together, also in dictionaries, tuples and unions.
type Even<T> = { even: T; odds: { [key: string]: Odd<[T, T]> } } | null;
type Odd<T> = { odd: T | string; inner: { evens: Even<{ item: T }>[] } };
const sameEven = (v: Even<bigint>, w: Even<bigint>): boolean => v === w;
const sameEvenOf = <T extends Data>(v: Even<T>, w: Even<T>): boolean => v === w;
const makeEven = (last: bigint): Even<bigint> => ({ even: 1, odds: { a: { odd: [1, 2], inner: { evens: [null, { even: { item: [3, last] }, odds: {} }] } } } });
console.log(sameEven(makeEven(4), makeEven(4)), sameEven(makeEven(4), makeEven(5)), sameEven(null, null));

// A literal widens next to an ever larger type.
const sameCount = (v: { count: 3; list: Growing<double> }, w: { count: double; list: Growing<double> }): boolean => v === w;
console.log(sameCount({ count: 3, list: one }, { count: 3.0, list: one }), sameCount({ count: 3, list: one }, { count: 3.0, list: other }));

// The properties of a mapped type aren't known, but all of them are data.
type Names<T> = { [K in keyof T]: string };
type Record<K extends string, T> = { [P in K]: T };
const sameNames = <T>(v: Names<T>, w: Names<T>): boolean => v === w;
const sameNamesByCall = <T>(v: Names<T>, w: Names<T>): boolean => same(v, w);
const sameLists = <T extends Data>(v: { [K in keyof T]?: T[] }, w: { [K in keyof T]?: T[] }): boolean => v === w;
const sameRecord = <K extends string>(v: Record<K, double>, w: Record<K, double>): boolean => v === w;
console.log(sameNames<Point>({ x: "a" }, { x: "a" }), sameNames<Point>({ x: "a" }, { x: "b" }), sameNamesByCall<Point>({ x: "a" }, { x: "a" }));
console.log(sameLists<Point>({ x: [{ x: 1.0 }] }, { x: [{ x: 1.0 }] }), sameLists<Point>({ x: [{ x: 1.0 }] }, {}), sameRecord<"a" | "b">({ a: 1.0, b: nan }, { a: 1.0, b: nan }));

// The fields of a class are searched too, also next to an ever larger type, but not its methods.
class Counter {
    readonly count: bigint;
    readonly history: Growing<double>;
    constructor(count: bigint) {
        this.count = count;
        this.history = one;
    }
    next(): Counter {
        return new Counter(this.count + 1);
    }
}
type Counted<T> = { value: T; counter: Counter; next?: Counted<T[]> };
const sameCounted = (v: Counted<double>, w: Counted<double>): boolean => v === w;
const counted: Counted<double> = { value: 1.0, counter: new Counter(1) };
console.log(sameCounted(counted, counted), sameCounted(counted, { value: 1.0, counter: new Counter(1).next() }));

// Type arguments that are only known by a constraint. Calls of the first two are still an error, see ticket 131.
const samePart = <T extends { x: double }>(v: Growing<T["x"]>, w: Growing<T["x"]>): boolean => v === w;
const sameRest = <T extends Data>(v: Growing<Omit<T, "x">>, w: Growing<Omit<T, "x">>): boolean => v === w;
const sameChoice = <T extends Data>(v: T extends string ? Growing<double> : Growing<T>, w: T extends string ? Growing<double> : Growing<T>): boolean => v === w;
console.log(sameChoice<string>(one, one), sameChoice<string>(one, other), sameChoice<bigint>({ value: 1 }, { value: 1 }));


//// [staticEqualityGeneric.js]
import { equal as __equal, equalLiteral as __equalLiteral, toDecimal as __toDecimal } from "./ts-static-runtime.mjs";
import { Counter as __Counter } from "./staticEqualityGeneric.classes.mjs";
const same = (v, w) => __equal(v, w);
const isAbsent = (v, w) => !__equal(v, w);
const nan = 0.0 / 0.0;
console.log(same("a", "a"), same(nan, nan), same({ x: 1.0, y: "a" }, { x: 1.0, y: "a" }), same([1n, 2n], [1n, 3n]), same(undefined, { x: 1.0 }), isAbsent(undefined, 1n), isAbsent(1n, 1n));
const contains = (list, value) => BigInt(list.filter(v => __equal(v, value)).length) > 0n;
console.log(contains([{ x: 1.0 }, { x: 2.0 }], { x: 2.0 }), contains([null, __toDecimal(1.5)], __toDecimal(1.5)), contains(["a"], "b"), contains([[nan]], [nan]));
// The constraint can also require properties.
const sameItem = (v, w) => __equal(v, w) && v.id === w.id;
const byId = (list, id, other) => list.filter(v => v.id === id && !__equal(v, other));
console.log(sameItem({ id: 1n, name: "a" }, { id: 1n, name: "a" }), sameItem({ id: 1n, name: "a" }, { id: 1n, name: "b" }), byId([{ id: 1n, x: 1.0 }, { id: 1n, x: 2.0 }], 1n, { id: 1n, x: 1.0 }));
// One type parameter can depend on another.
const unique = (list) => list.length <= 0 ? (([]) => [])(list) : (([first, ...rest]) => [first, ...unique(rest.filter(v => !__equal(v, first)))])(list);
const pairs = (v, w, x) => [same(v, w), __equal(w, x), __equal({ v }, { v: w })];
console.log(unique([1.5, 2.5, 1.5]), unique([["a"], ["b"], ["a"]]), pairs({ x: 1.0 }, { x: 1.0 }, { x: 2.0 }));
// Types that contain a type parameter.
const samePair = (v, w) => __equal(v, w);
const sameWithout = (v, w) => __equal(({ ...v, x: 0.0 }), { ...w, x: 0.0 });
console.log(samePair(["a", ["b"]], ["a", ["b"]]), sameWithout({ x: 1.0, y: "a" }, { x: 2.0, y: "a" }));
// Constraints that rule functions out by themselves need no `Data`.
const sameText = (v, w) => __equal(v, w);
const sameJson = (v, w) => __equal(v, w);
console.log(sameText("a", "a"), sameText(nan, nan), sameJson([null], [null]));
// Comparing with a primitive needs no constraint.
const isThree = (v) => __equalLiteral(v, 3n);
const isHalf = (v) => __equalLiteral(v, 0.5);
const isText = (v) => v === "3";
const three = 3n;
const decimalThree = __toDecimal(3n);
console.log(isThree(three), isThree(3.0), isThree(decimalThree), isThree("3"), isThree(() => 3n), isHalf(__toDecimal(0.5)), isHalf(0.5), isText("3"), isText(three));
// Generic functions as values.
const equal = same;
const equalLists = same;
console.log(equal({ x: 1.0 }, { x: 1.0 }), equalLists([1n], [1n]));
// A value that is only known by a constraint can have more properties, which don't count.
const sameInner = (v, w) => __equal(__convert_1(v.inner), __convert_1(w.inner));
console.log(sameInner({ inner: { x: 1.0, y: 1.0 } }, { inner: { x: 1.0, y: 2.0 } }));
const sameBox = (v, w) => __equal(v, w);
console.log(sameBox({ value: "a" }, { value: "a" }));
const sameGrowing = (v, w) => __equal(v, w);
const sameGrowingOf = (v, w) => __equal(v, w);
const isSameOrAbsent = (v, w) => __equal(v, w);
const one = { value: 1.0, next: { value: [2.0], next: { value: [[nan]] } } };
const other = { value: 1.0, next: { value: [2.0], next: { value: [[4.0]] } } };
console.log(sameGrowing(one, { value: 1.0, next: { value: [2.0], next: { value: [[nan]] } } }), sameGrowing(one, other), sameGrowing(one, { value: 1.0 }));
console.log(sameGrowingOf(one, one), sameGrowingOf(one, other), sameGrowingOf({ value: { x: 1.0 } }, { value: { x: 1.0 } }), isSameOrAbsent(undefined, one), isSameOrAbsent(one, one));
console.log(same(one, one), same(one, other), same([one], [other]), contains([one, other], other));
const sameEven = (v, w) => __equal(v, w);
const sameEvenOf = (v, w) => __equal(v, w);
const makeEven = (last) => ({ even: 1n, odds: { a: { odd: [1n, 2n], inner: { evens: [null, { even: { item: [3n, last] }, odds: {} }] } } } });
console.log(sameEven(makeEven(4n), makeEven(4n)), sameEven(makeEven(4n), makeEven(5n)), sameEven(null, null));
// A literal widens next to an ever larger type.
const sameCount = (v, w) => __equal(v, w, { count: (a, b) => a == b });
console.log(sameCount({ count: 3n, list: one }, { count: 3.0, list: one }), sameCount({ count: 3n, list: one }, { count: 3.0, list: other }));
const sameNames = (v, w) => __equal(v, w);
const sameNamesByCall = (v, w) => same(v, w);
const sameLists = (v, w) => __equal(v, w);
const sameRecord = (v, w) => __equal(v, w);
console.log(sameNames({ x: "a" }, { x: "a" }), sameNames({ x: "a" }, { x: "b" }), sameNamesByCall({ x: "a" }, { x: "a" }));
console.log(sameLists({ x: [{ x: 1.0 }] }, { x: [{ x: 1.0 }] }), sameLists({ x: [{ x: 1.0 }] }, {}), sameRecord({ a: 1.0, b: nan }, { a: 1.0, b: nan }));
// The fields of a class are searched too, also next to an ever larger type, but not its methods.
class Counter extends __Counter {
    count;
    history;
    constructor(count) {
        super();
        this.count = count;
        this.history = one;
    }
    next() {
        return new Counter(this.count + 1n);
    }
}
const sameCounted = (v, w) => __equal(v, w);
const counted = { value: 1.0, counter: new Counter(1n) };
console.log(sameCounted(counted, counted), sameCounted(counted, { value: 1.0, counter: new Counter(1n).next() }));
// Type arguments that are only known by a constraint. Calls of the first two are still an error, see ticket 131.
const samePart = (v, w) => __equal(v, w);
const sameRest = (v, w) => __equal(v, w);
const sameChoice = (v, w) => __equal(v, w);
console.log(sameChoice(one, one), sameChoice(one, other), sameChoice({ value: 1n }, { value: 1n }));
function __convert_1(v) {
    return { x: v.x };
}
//// [staticEqualityGeneric.classes.mjs]
import { Class as __Class } from "./ts-static-runtime.mjs";
export class Counter extends __Class {}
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

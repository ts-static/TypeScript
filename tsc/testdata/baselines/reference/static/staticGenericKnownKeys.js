//// [tests/cases/static/staticGenericKnownKeys.ts] ////

//// [read.ts]
export const read = <T, K extends keyof T>(values: T, key: K): T[K] => values[key];

//// [main.ts]
import { read as readOfOtherFile } from "./read.js";

type Prices = { shipping: 5; [item: string]: double };
const prices: Prices = { shipping: 5, tea: 2.5 };
const item: string = "shipping";
const read = <T, K extends keyof T>(values: T, key: K): T[K] => values[key];

// A literal widens only when the read forgets its type.
const five: 5 = read(prices, "shipping");
const forgotten: double | undefined = read<Prices, string>(prices, "shipping");
console.log("literal", five, forgotten, read(prices, item), read(prices, "tea"), read<Prices, "shipping" | "tea">(prices, "shipping"));
console.log("other file", readOfOtherFile(prices, "shipping"), readOfOtherFile(prices, item));
const record: { a: 1; b: double } = { a: 1, b: 2 };
console.log("record", read(record, "a"), read<{ a: 1; b: double }, "a" | "b">(record, "a"), read(record, "b"));

// The object or the key is known in part.
const byConstraint = <T extends Prices, K extends string>(values: T, key: K) => values[key];
const ofPrices = <K extends string>(key: K) => prices[key];
const ofPart = <T extends { prices: Prices }, K extends string>(values: T, key: K) => values.prices[key];
const anyKey = <T>(values: T, key: keyof T): T[keyof T] => values[key];
const intersection = <T, K extends keyof (T & { own: 1 })>(values: T & { own: 1 }, key: K) => values[key];
console.log("constraint", byConstraint(prices, "shipping"), byConstraint(prices, item), ofPrices("shipping"), ofPrices(item));
console.log("part", ofPart({ prices }, "shipping"), ofPart({ prices }, item), anyKey(prices, item));
console.log("intersection", intersection<{ [key: string]: double }, string>({ own: 1 }, "own"), intersection<{ [key: string]: double }, "own">({ own: 1 }, "own"));
const written = (values: { own: 1 } & { [key: string]: double }, key: string) => values[key];
console.log("without generic code", written({ own: 1 }, "own"));
const template = <K extends `a${string}`>(values: { a1: 1; b: "s"; [key: `a${string}`]: double }, key: K) => values[key];
console.log("template", template<`a${string}`>({ a1: 1, b: "s" }, "a1"), template({ a1: 1, b: "s" }, "a1"));
const amounts = <K extends string>(values: { a: 1.5; [key: string]: decimal }, key: K) => values[key];
console.log("decimal", amounts<string>({ a: 1.5 }, "a") === 1.5, amounts({ a: 1.5 }, "a"));

// Around the read
const optional = <T, K extends keyof T>(values: T | undefined, key: K) => values?.[key];
const inLiteral = <T, K extends keyof T>(values: T, key: K) => ({ value: values[key], list: [values[key]], isMissing: values[key] === undefined });
const byDefault = <T, K extends keyof T>(values: T, key: K, other: T[K]) => values[key] ?? other;
const matched = <T, K extends keyof T>(values: T, key: K) => match(values[key], (u: undefined) => "none", rest => [rest]);
const twice = <K extends string>(values: { [key: string]: Prices }, key: K, item: K) => values[key]?.[item];
console.log("optional", optional<Prices, string>(prices, "shipping"), optional<Prices, string>(undefined, "shipping"), optional<Prices, "shipping">(prices, "shipping"));
console.log("literals", inLiteral(prices, item), inLiteral(prices, "shipping"), inLiteral<Prices, string>(prices, "z"));
console.log("operators", byDefault<Prices, string>(prices, "shipping", 1), byDefault<Prices, string>(prices, "z", 1), matched(prices, item), matched(prices, "shipping"));
console.log("twice", twice({ shipping: prices }, item, item));

// Calls inside of other generic functions, and functions that are used as values
const inner = <T, K extends keyof T>(values: T, key: K) => {
    const again = <L extends keyof T>(other: L) => [values[key], values[other]];
    return again<K>(key);
};
const outer = <T extends Prices>(values: T, key: string) => read<T, string>(values, key);
const curried = <T, K extends keyof T>(key: K) => (values: T): T[K] => values[key];
const asValue: (values: Prices, key: string) => double | undefined = read;
const instantiated = read<Prices, string>;
console.log("inner", inner(prices, item), inner(prices, "shipping"), outer(prices, "shipping"));
console.log("values", curried<Prices, string>("shipping")(prices), asValue(prices, "shipping"), instantiated(prices, "shipping"));
const mapped = <T, K extends keyof T>(values: { [P in keyof T]: { v: T[P] } }, key: K) => values[key];
console.log("mapped", mapped<Prices, string>({ shipping: { v: 5 } }, "shipping"), mapped<Prices, "shipping">({ shipping: { v: 5 } }, "shipping"));

// Records lose the properties that the type of the entries doesn't declare.
type Item = { price: double };
type Items = { tea: { price: 3; origin: string }; [name: string]: Item };
const items: Items = { tea: { price: 3, origin: "Assam" }, milk: { price: 1 } };
const name: string = "tea";
const tea: { price: 3; origin: string } = read(items, "tea");
console.log("records", tea, read(items, name), read(items, "milk"));
console.log("some keys", read<Items, "tea" | "milk">(items, "tea"), read(items, name) === { price: 3 });

// Functions get the labels that the type `T[K]` needs.
type OnNumber = () => bigint;
type OnText = () => string;
type Handlers = { first: OnNumber; [name: string]: OnNumber | OnText };
const show = (f: OnNumber | OnText | undefined): string => match(f, (g: OnNumber) => `number ${g() + 1}`, (g: OnText) => `text ${g()}`, (u: undefined) => "none");
const handlers: Handlers = { first: () => 1, second: () => "b", third: () => 3 };
const ofHandlers = <K extends string>(key: K) => show(handlers[key]);
const inConstraint = <T extends { handlers: Handlers }, K extends string>(v: T, key: K) => show(v.handlers[key]);
for (const key of ["first", "second", "third", "z"]) console.log("labels", show(read(handlers, key)), ofHandlers(key), inConstraint({ handlers }, key));
console.log("known", show(read(handlers, "first")), read(handlers, "first")(), show(read<Handlers, "first" | "second">(handlers, "first")));
const pair: { a: OnNumber; b: OnText } = { a: () => 1, b: () => "b" };
const names: ("a" | "b")[] = ["a", "b"];
for (const key of names) console.log("labels in a record", show(read(pair, key)));
type Nested = { a: { run: OnNumber; x: bigint }; [key: string]: { run: OnNumber | OnText } };
const nested: Nested = { a: { run: () => 1, x: 1 }, b: { run: () => "b" } };
for (const key of ["a", "b"]) console.log("labels in records", show(read(nested, key)?.run));

// These need no versions, so they can still be stored while they are generic.
export const stored = {
    literals: <T extends { a: bigint; b: string }, K extends "a" | "b">(values: T, key: K) => values[key],
    single: <T, K extends "a">(values: { a: T }, key: K) => values[key],
    sameEntries: <T, K extends keyof T>(values: { [P in keyof T]: bigint }, key: K) => values[key],
    dictionary: <T, K extends string>(values: { [key: string]: T }, key: K) => values[key],
    known: <K extends string>(values: { a: OnNumber; [key: string]: OnNumber }, key: K) => values[key],
    length: <T extends string[], K extends "length">(values: T, key: K) => values[key],
};
console.log("stored", stored.literals({ a: 1, b: "s" }, "b"), stored.dictionary({ a: 1 }, "a"), stored.sameEntries<Prices, string>({ shipping: 2 }, "shipping"));


//// [read.js]
export const read = () => { };
//// [main.js]
import { equal as __equal, toDecimal as __toDecimal } from "./ts-static-runtime.mjs";
import { read as readOfOtherFile } from "./read.js";
const prices = { shipping: 5n, tea: 2.5 };
const item = "shipping";
const read = (values, key) => __get_1(values, key);
const read_1 = (values, key) => __convert_1(__get_1(values, key));
const read_2 = (values, key) => __convert_2(__get_1(values, key));
const read_3 = (values, key) => __get_1(__convert_4(values), key);
const read_4 = (values, key) => __get_1(__convert_5(values), key);
const read_5 = (values, key) => __get_1(__convert_6(values), key);
const read_6 = (values, key) => __convert_7(__get_1(values, key));
// A literal widens only when the read forgets its type.
const five = read(prices, "shipping");
const forgotten = read_1(prices, "shipping");
console.log("literal", five, forgotten, read_1(prices, item), read(prices, "tea"), read(prices, "shipping"));
console.log("other file", read_7(prices, "shipping"), read_8(prices, item));
const record = { a: 1n, b: 2 };
console.log("record", read(record, "a"), read(record, "a"), read(record, "b"));
// The object or the key is known in part.
const byConstraint = (values, key) => __get_1(values, key);
const byConstraint_1 = (values, key) => __convert_1(__get_1(values, key));
const ofPrices = (key) => __get_1(prices, key);
const ofPrices_1 = (key) => __convert_9(__get_1(prices, key));
const ofPart = (values, key) => __get_1(values.prices, key);
const ofPart_1 = (values, key) => __convert_10(__get_1(values.prices, key));
const anyKey = (values, key) => __convert_1(__get_1(values, key));
const intersection = (values, key) => __convert_11(__get_1(values, key));
const intersection_1 = (values, key) => __get_1(values, key);
console.log("constraint", byConstraint(prices, "shipping"), byConstraint_1(prices, item), ofPrices("shipping"), ofPrices_1(item));
console.log("part", ofPart({ prices }, "shipping"), ofPart_1({ prices }, item), anyKey(prices, item));
console.log("intersection", intersection({ own: 1n }, "own"), intersection_1({ own: 1n }, "own"));
const written = (values, key) => __convert_12(__get_1(values, key));
console.log("without generic code", written({ own: 1n }, "own"));
const template = (values, key) => __convert_13(__get_1(values, key));
const template_1 = (values, key) => __get_1(values, key);
console.log("template", template({ a1: 1n, b: "s" }, "a1"), template_1({ a1: 1n, b: "s" }, "a1"));
const amounts = (values, key) => __convert_14(__get_1(values, key));
const amounts_1 = (values, key) => __get_1(values, key);
console.log("decimal", __equal(amounts({ a: 1.5 }, "a"), __toDecimal(1.5)), amounts_1({ a: 1.5 }, "a"));
// Around the read
const optional = (values, key) => __convert_1(__get_1(values, key));
const optional_1 = (values, key) => __get_1(values, key);
const inLiteral = (values, key) => ({ value: __convert_1(__get_1(values, key)), list: [__convert_1(__get_1(values, key))], isMissing: __convert_1(__get_1(values, key)) === undefined });
const inLiteral_1 = (values, key) => ({ value: __get_1(values, key), list: [__get_1(values, key)], isMissing: __get_1(values, key) === undefined });
const byDefault = (values, key, other) => __convert_1(__get_1(values, key)) ?? other;
const matched = (values, key) => (v_1 => v_1 === void 0 ? ((u) => "none")(v_1) : (rest => [rest])(v_1))(__convert_1(__get_1(values, key)));
const matched_1 = (values, key) => (v_2 => v_2 === void 0 ? ((u) => "none")(v_2) : (rest => [rest])(v_2))(__get_1(values, key));
const twice = (values, key, item) => __convert_15(__get_1(__get_1(values, key), item));
console.log("optional", optional(prices, "shipping"), optional(undefined, "shipping"), optional_1(prices, "shipping"));
console.log("literals", inLiteral(prices, item), inLiteral_1(prices, "shipping"), inLiteral(prices, "z"));
console.log("operators", byDefault(prices, "shipping", 1), byDefault(prices, "z", 1), matched(prices, item), matched_1(prices, "shipping"));
console.log("twice", twice({ shipping: prices }, item, item));
// Calls inside of other generic functions, and functions that are used as values
const inner = (values, key) => {
    const again = (other) => [__convert_1(__get_1(values, key)), __convert_1(__get_1(values, other))];
    return again(key);
};
const inner_1 = (values, key) => {
    const again = (other) => [__get_1(values, key), __get_1(values, other)];
    return again(key);
};
const outer = (values, key) => read_1(values, key);
const curried = (key) => (values) => __convert_1(__get_1(values, key));
const asValue = read_1;
const instantiated = read_1;
console.log("inner", inner(prices, item), inner_1(prices, "shipping"), outer(prices, "shipping"));
console.log("values", curried("shipping")(prices), asValue(prices, "shipping"), instantiated(prices, "shipping"));
const mapped = (values, key) => __convert_16(__get_1(values, key));
const mapped_1 = (values, key) => __get_1(values, key);
console.log("mapped", mapped({ shipping: { v: 5n } }, "shipping"), mapped_1({ shipping: { v: 5n } }, "shipping"));
const items = { tea: { price: 3n, origin: "Assam" }, milk: { price: 1 } };
const name = "tea";
const tea = read(items, "tea");
console.log("records", tea, read_2(items, name), read(items, "milk"));
console.log("some keys", read(items, "tea"), __equal(read_2(items, name), { price: 3n }, { price: (a, b) => a == b }));
const show = (f) => typeof f === "function" && f.label === 0 ? ((g) => `number ${g() + 1n}`)(f) : typeof f === "function" ? ((g) => `text ${g()}`)(f) : ((u) => "none")(f);
const handlers = __convert_18({ first: () => 1n, second: () => "b", third: () => 3n });
const ofHandlers = (key) => show(__get_1(__convert_19(handlers), key));
const inConstraint = (v, key) => show(__get_1(__convert_20(v.handlers), key));
for (const key of ["first", "second", "third", "z"])
    console.log("labels", show(read_3(handlers, key)), ofHandlers(key), inConstraint({ handlers }, key));
console.log("known", show(__label_1(read(handlers, "first"), 0)), read(handlers, "first")(), show(read_4(handlers, "first")));
const pair = { a: () => 1n, b: () => "b" };
const names = ["a", "b"];
for (const key of names)
    console.log("labels in a record", show(read_5(pair, key)));
const nested = __convert_21({ a: { run: () => 1n, x: 1n }, b: { run: () => "b" } });
for (const key of ["a", "b"])
    console.log("labels in records", show(read_6(nested, key)?.run));
// These need no versions, so they can still be stored while they are generic.
export const stored = {
    literals: (values, key) => values[key],
    single: (values, key) => values[key],
    sameEntries: (values, key) => __get_1(values, key),
    dictionary: (values, key) => __get_1(values, key),
    known: (values, key) => __get_1(values, key),
    length: (values, key) => BigInt(values[key]),
};
console.log("stored", stored.literals({ a: 1n, b: "s" }, "b"), stored.dictionary({ a: 1n }, "a"), stored.sameEntries({ shipping: 2n }, "shipping"));
function read_7(values, key) { return __get_1(values, key); }
function read_8(values, key) { return __convert_1(__get_1(values, key)); }
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
function __convert_1(v) {
    return typeof v === "bigint" || typeof v === "number" ? Number(v) : v;
}
function __convert_2(v) {
    return typeof v === "object" ? __convert_3(v) : v;
}
function __convert_3(v) {
    return { price: Number(v.price) };
}
function __convert_4(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "first" ? __label_1(e, 0) : e]));
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_5(v) {
    return { ...(Object.hasOwn(v, "second") && { second: v.second }), first: __label_1(v.first, 0) };
}
function __convert_6(v) {
    return { a: __label_1(v.a, 0), b: __label_1(v.b, 1) };
}
function __convert_7(v) {
    return typeof v === "object" && Object.hasOwn(v, "x") ? __convert_8(v) : v;
}
function __convert_8(v) {
    return { run: __label_1(v.run, 0) };
}
function __convert_9(v) {
    return typeof v === "bigint" || typeof v === "number" ? Number(v) : v;
}
function __convert_10(v) {
    return typeof v === "bigint" || typeof v === "number" ? Number(v) : v;
}
function __convert_11(v) {
    return typeof v === "bigint" || typeof v === "number" ? Number(v) : v;
}
function __convert_12(v) {
    return typeof v === "bigint" || typeof v === "number" ? Number(v) : v;
}
function __convert_13(v) {
    return typeof v === "bigint" || typeof v === "number" ? Number(v) : v;
}
function __convert_14(v) {
    return typeof v === "number" ? __toDecimal(v) : v;
}
function __convert_15(v) {
    return typeof v === "bigint" || typeof v === "number" ? Number(v) : v;
}
function __convert_16(v) {
    return typeof v === "object" && typeof v.v === "bigint" ? __convert_17(v) : v;
}
function __convert_17(v) {
    return { v: Number(v.v) };
}
function __convert_18(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "second" ? __label_1(e, 1) : k === "third" ? __label_1(e, 0) : e]));
}
function __convert_19(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "first" ? __label_1(e, 0) : e]));
}
function __convert_20(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "first" ? __label_1(e, 0) : e]));
}
function __convert_21(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "b" ? __convert_22(e) : e]));
}
function __convert_22(v) {
    return { run: __label_1(v.run, 1) };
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

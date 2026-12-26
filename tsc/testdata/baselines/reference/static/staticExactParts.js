//// [tests/cases/static/staticExactParts.ts] ////

//// [staticExactParts.ts]
// A read through a constraint has the type that the constraint declares, and drops what the type argument adds. A value converts to
// `T["a"]` or `keyof T` if it fits for every `T`.


export {};

type Size = { width: double; height: double };
type Sizes = { small: double; large: double };
type Box = { width: double; height: double; unit: string };
type Pick<T, K extends keyof T> = { [P in K]: T[P] };
type Optional<T> = { [P in keyof T]?: bigint };
const box: Box = { width: 2, height: 3, unit: "cm" };
const product = { size: box, parts: { first: box }, list: [box], nick: "tiny" };

// Reads drop undeclared properties.
const byName = <T extends { size: Size }>(t: T) => t.size;
const byKey = <T extends { size: Size }>(t: T) => t["size"];
const byPattern = <T extends { size: Size }>({ size }: T) => size;
const byInnerPattern = <T extends { parts: { first: Size } }>(t: T) => { const { parts: { first } } = t; return first; };
const nested = <T extends { parts: { first: Size } }>(t: T) => t.parts.first;
const element = <T extends Size[]>(t: T) => t[0];
const ofTuple = <T extends [Size, string]>(t: T) => t[0];
const mapped = <T extends Size>(sizes: T[]) => sizes.map((size: Size) => size);
const nick = <T extends { nick?: string }>(t: T): string | undefined => t.nick;
const boxAndText: [Box, string] = [box, "x"];
console.log("by name", byName(product), byKey(product), byPattern(product));
console.log("nested", nested(product), byInnerPattern(product));
console.log("elements", element([box]), ofTuple(boxAndText), mapped([box]));
console.log("optional", nick(product), nick<{ nick?: string; other: 1 }>({ other: 1 }));

// A type with a name stays exact, and so does a generic key.
const named = <S extends Size>(t: { size: S }): S => t.size;
const namedElement = <S extends Size>(sizes: S[]): S | undefined => sizes[0];
const ofKey = <T, K extends keyof T>(t: T, k: K): T[K] => t[k];
const ofLiteralKey = <T extends { size: Size }, K extends "size">(t: T, k: K): T[K] => t[k];
const same = <T extends { size: Size }>(size: T["size"]): T["size"] => size;
const list = <T extends { size: Size }>(size: T["size"]): (T["size"] | string)[] => { const all: T["size"][] = [size]; return [...all, "end"]; };
const unit: string = named(product).unit;
console.log("exact", unit, namedElement([box]), ofKey(product, "size"), ofLiteralKey(product, "size"), same<{ size: Box }>(box), list<{ size: Box }>(box));

// The whole value has the exact types of its parts.
const pick = <T extends { size: Size; nick?: string }>(t: T): Pick<T, "size"> => t;
const part = <T extends { size: Size; nick?: string }>(t: T): { size: T["size"]; nick?: string } => t;
const deepPart = <T extends { parts: { first: Size } }>(t: T): { parts: { first: T["parts"]["first"] } } => t;
const elements = <T extends Size[]>(t: T): T[bigint][] => t;
const spreadElements = <T extends bigint[]>(t: T): T[bigint][] => [...t];
const wider = <T extends bigint[]>(t: T): (T[bigint] | string)[] => t;
const both = <T extends [Size, string]>(t: T): [T[0], T[1]] => t;
console.log("whole", pick(product), pick<{ size: Box; x: 1 }>({ size: box, x: 1 }), part(product), deepPart(product));
console.log("whole lists", elements([box]), spreadElements([1, 2]), wider([1]), both(boxAndText));

type F = () => string;
type G = () => bigint;
const show = (v: F | G | undefined): string => match(v, (f: F) => `F ${f()}`, (g: G) => `G ${g() + 1}`, (u: undefined) => "none");
const functions: [F, G] = [() => "f", () => 1];
const withLabels = <T extends (F | G)[]>(t: T): T[bigint][] => t;
const spreadWithLabels = <T extends (F | G)[]>(t: T): T[bigint][] => [...t];
const partWithLabels = <T extends { f: F | G; g?: F | G }>(t: T): { f: T["f"]; g?: T["g"] } => t;
const labelled = withLabels(functions);
const spread = spreadWithLabels(functions);
const record: { f: F | G; g?: F | G } = partWithLabels<{ f: G; g: F }>({ f: () => 2, g: () => "h" });
console.log("labels", show(labelled[0]), show(labelled[1]), show(spread[0]), show(spread[1]), show(record.f), show(record.g));

// The same goes for a fixed type with a generic key, see also staticNeverKeys. A new value needs the type of the properties.
const sizes: Sizes = { small: 1, large: 2 };
const ofFixed = <K extends keyof Sizes>(k: K): Sizes[K] => sizes[k];
const zero = <K extends keyof Sizes>(k: K): double => 0.0;
console.log("fixed", ofFixed("small"), zero("small"));

// Conversions of a read
const fold = <T, R>(values: T[], start: R, f: (result: R, value: T) => R): R =>
    match(values, ([first, ...rest]: [T, ...T[]]) => fold(rest, f(start, first), f), _ => start);
const total = <T extends { price: double }>(first: T, rest: T[]) => fold(rest, first.price, (sum, item) => sum + item.price);
const before = <T extends { size: Size }>(t: T) => ({ unit: "cm", ...t.size });
const after = <T extends { size: Size }>(t: T) => ({ ...t.size, unit: "cm" });
const equal = <T extends { size: Size }>(a: T, b: T) => a.size === b.size;
const other: { size: Box } = { size: { width: 2, height: 3, unit: "inch" } };
const metre: { size: Box } = { size: { width: 1, height: 1, unit: "m" } };
console.log("total", total<{ price: 1.5; x: 1 }>({ price: 1.5, x: 1 }, [{ price: 1.5, x: 1 }]));
console.log("spread", before(metre), after(metre));
console.log("equality", equal<{ size: Box }>({ size: box }, other));

// Changing one property keeps the others.
const double = <T extends { price: double }>(v: T) => ({ ...v, price: v.price * 2.0 });
const doubled = <T extends { price: double }>(v: T): Omit<T, "price"> & { price: double } => ({ ...v, price: v.price * 2.0 });
console.log("changed", double({ price: 1.5, name: "tea" }), doubled({ price: 1.5, name: "tea" }).name);

// Conversions, arguments and results of `match`
const choose = <T extends { a: string | bigint }>(t: T, value: T["a"], use: boolean): T["a"] | null => match(use, (yes: true) => value, (no: false) => null);
const tested = <T extends { a: string | bigint }>(value: T["a"]): string => match(value, (s: string) => `text ${s}`, (n: bigint) => `number ${n}`);
const passed = <T extends { a: Size }>(value: T["a"], f: (v: T["a"]) => string): string => f(value);
const widened = <T extends { a: Size }>(value: T["a"]): Size => value;
console.log("match", choose({ a: "x" }, "x", true), choose({ a: "x" }, "x", false), tested<{ a: "x" }>("x"), tested<{ a: 1 }>(1));
console.log("passed", passed<{ a: Box }>(box, b => b.unit), widened<{ a: Box }>(box));

// Keys that the constraint requires
const required = <T extends { a: bigint; b?: bigint } & { c: string }>(): (keyof T)[] => ["a", "c"];
const inBoth = <T extends { a: 1; b: 2 } | { a: 2; c: 3 }>(): keyof T => "a";
const requiredByCopy = <U extends { a: 1; b?: 2 }, T extends { [P in keyof U]: bigint }>(): keyof T => "a";
const requiredByEach = <U, T extends { [P in keyof U]-?: bigint }, K extends keyof U>(k: K): keyof T => k;
const ofEntries = <T extends { [name: string]: bigint }>(): keyof T => "any";
const ofIntersection = <T>(k: keyof T): keyof (T & { own?: 1 }) => k;
const ofRest = <T>(k: keyof T): keyof Unmatched<T, null> => k;
const inner = <T extends { a: bigint; b?: bigint }>(t: T): [T["a"], bigint] => [ofKey(t, "a"), ofKey<T, "a">(t, "a")];
const present = <T extends { a: bigint; b?: bigint }>(): Optional<T> => ({ a: 1 });
console.log("keys", required<{ a: 1; c: "" }>(), inBoth<{ a: 1; b: 2 }>(), requiredByCopy<{ a: 1 }, { a: 1 }>(), requiredByEach<{ a: 1 }, { a: 1 }, "a">("a"));
console.log("more keys", ofEntries<{ [name: string]: bigint }>(), ofIntersection<{ a: 1 }>("a"), ofRest<{ a: 1 }>("a"), inner({ a: 1 }), present<{ a: 1 }>());

// An optional key can still be read. If the type argument doesn't declare it, the type is `unknown`.
const readOptional = <T extends { a?: bigint; b: bigint }, K extends "a" | "b">(t: T, k: K): bigint | undefined => t[k];
const readOfWider = <T, U extends T, K extends keyof T>(u: U, k: K) => u[k];
console.log("optional keys", readOptional<{ b: 1 }, "a">({ b: 1 }, "a"), readOptional({ a: 2, b: 1 }, "a"), readOfWider<{ a: 1 }, { a: 1; b: 2 }, "a">({ a: 1, b: 2 }, "a"));

// Types with a type argument are compared by what they contain.
type Keys<T> = { key: keyof T };
type Value<T extends { a: string }> = { value: T["a"] };
const keys: Keys<{ a: 1; b: 2 }> = ((k: Keys<{ a: 1 }>): Keys<{ a: 1 }> => k)({ key: "a" });
const value: Value<{ a: string }> = ((v: Value<{ a: "x" }>): Value<{ a: "x" }> => v)({ value: "x" });
console.log("arguments", keys, value);
const boundKeys = <T>(k: Keys<T>): Keys<T & { own: 1 }> => k;
console.log("bound", boundKeys<{ a: 1 }>({ key: "a" }));


//// [staticExactParts.js]
// A read through a constraint has the type that the constraint declares, and drops what the type argument adds. A value converts to
// `T["a"]` or `keyof T` if it fits for every `T`.
import { equal as __equal } from "./ts-static-runtime.mjs";
const box = { width: 2, height: 3, unit: "cm" };
const product = { size: box, parts: { first: box }, list: [box], nick: "tiny" };
// Reads drop undeclared properties.
const byName = (t) => __convert_1(t.size);
const byKey = (t) => __convert_1(t["size"]);
const byPattern = ({ size }) => __convert_1(size);
const byInnerPattern = (t) => { const { parts: { first } } = t; return __convert_1(first); };
const nested = (t) => __convert_1(t.parts.first);
const element = (t) => __convert_2(t[0]);
const ofTuple = (t) => __convert_1(t[0]);
const mapped = (sizes) => sizes.map(__convert_3((size) => size));
const nick = (t) => t.nick;
const boxAndText = [box, "x"];
console.log("by name", byName(product), byKey(product), byPattern(product));
console.log("nested", nested(product), byInnerPattern(product));
console.log("elements", element([box]), ofTuple(boxAndText), mapped([box]));
console.log("optional", nick(product), nick({ other: 1n }));
// A type with a name stays exact, and so does a generic key.
const named = (t) => t.size;
const namedElement = (sizes) => sizes[0];
const ofKey = (t, k) => __get_1(t, k);
const ofLiteralKey = (t, k) => t[k];
const same = (size) => size;
const list = (size) => { const all = [size]; return [...all, "end"]; };
const unit = named(__convert_4(product)).unit;
console.log("exact", unit, namedElement([box]), ofKey(product, "size"), ofLiteralKey(product, "size"), same(box), list(box));
// The whole value has the exact types of its parts.
const pick = (t) => __convert_5(t);
const part = (t) => __convert_6(t);
const deepPart = (t) => __convert_7(t);
const elements = (t) => t;
const spreadElements = (t) => [...t];
const wider = (t) => t;
const both = (t) => t;
console.log("whole", pick(product), pick({ size: box, x: 1n }), part(product), deepPart(product));
console.log("whole lists", elements([box]), spreadElements([1n, 2n]), wider([1n]), both(boxAndText));
const show = (v) => typeof v === "function" && v.label === 0 ? ((f) => `F ${f()}`)(v) : typeof v === "function" ? ((g) => `G ${g() + 1n}`)(v) : ((u) => "none")(v);
const functions = [() => "f", () => 1n];
const withLabels = (t) => __convert_9(t);
const spreadWithLabels = (t) => [...__convert_9(t)];
const partWithLabels = (t) => t;
const labelled = withLabels(functions);
const spread = spreadWithLabels(functions);
const record = __convert_10(partWithLabels({ f: () => 2n, g: () => "h" }));
console.log("labels", show(labelled[0]), show(labelled[1]), show(spread[0]), show(spread[1]), show(record.f), show(record.g));
// The same goes for a fixed type with a generic key, see also staticNeverKeys. A new value needs the type of the properties.
const sizes = { small: 1, large: 2 };
const ofFixed = (k) => sizes[k];
const zero = (k) => 0.0;
console.log("fixed", ofFixed("small"), zero("small"));
// Conversions of a read
const fold = (values, start, f) => values.length > 0 ? (([first, ...rest]) => fold(rest, f(start, first), f))(values) : (_ => start)(values);
const total = (first, rest) => fold(rest, first.price, (sum, item) => sum + item.price);
const before = (t) => ({ unit: "cm", ...__convert_1(t.size) });
const after = (t) => ({ ...__convert_1(t.size), unit: "cm" });
const equal = (a, b) => __equal(__convert_1(a.size), __convert_1(b.size));
const other = { size: { width: 2, height: 3, unit: "inch" } };
const metre = { size: { width: 1, height: 1, unit: "m" } };
console.log("total", total({ price: 1.5, x: 1n }, [{ price: 1.5, x: 1n }]));
console.log("spread", before(metre), after(metre));
console.log("equality", equal({ size: box }, other));
// Changing one property keeps the others.
const double = (v) => ({ ...v, price: v.price * 2.0 });
const doubled = (v) => ({ ...v, price: v.price * 2.0 });
console.log("changed", double({ price: 1.5, name: "tea" }), doubled({ price: 1.5, name: "tea" }).name);
// Conversions, arguments and results of `match`
const choose = (t, value, use) => use === true ? ((yes) => value)(use) : ((no) => null)(use);
const tested = (value) => typeof value === "string" ? ((s) => `text ${s}`)(value) : ((n) => `number ${n}`)(value);
const passed = (value, f) => f(value);
const widened = (value) => __convert_1(value);
console.log("match", choose({ a: "x" }, "x", true), choose({ a: "x" }, "x", false), tested("x"), tested(1n));
console.log("passed", passed(box, b => b.unit), widened(box));
// Keys that the constraint requires
const required = () => ["a", "c"];
const inBoth = () => "a";
const requiredByCopy = () => "a";
const requiredByEach = (k) => k;
const ofEntries = () => "any";
const ofIntersection = (k) => k;
const ofRest = (k) => k;
const inner = (t) => [ofKey(t, "a"), ofKey(t, "a")];
const present = () => ({ a: 1n });
console.log("keys", required(), inBoth(), requiredByCopy(), requiredByEach("a"));
console.log("more keys", ofEntries(), ofIntersection("a"), ofRest("a"), inner({ a: 1n }), present());
// An optional key can still be read. If the type argument doesn't declare it, the type is `unknown`.
const readOptional = (t, k) => t[k];
const readOfWider = (u, k) => __get_1(u, k);
console.log("optional keys", readOptional({ b: 1n }, "a"), readOptional({ a: 2n, b: 1n }, "a"), readOfWider({ a: 1n, b: 2n }, "a"));
const keys = ((k) => k)({ key: "a" });
const value = ((v) => v)({ value: "x" });
console.log("arguments", keys, value);
const boundKeys = (k) => k;
console.log("bound", boundKeys({ key: "a" }));
function __convert_1(v) {
    return { width: v.width, height: v.height };
}
function __convert_2(v) {
    return typeof v === "object" ? __convert_1(v) : v;
}
function __convert_3(f) {
    return a1 => f(__convert_1(a1));
}
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
function __convert_4(v) {
    return { size: v.size };
}
function __convert_5(v) {
    return { size: v.size };
}
function __convert_6(v) {
    return { size: v.size, ...(Object.hasOwn(v, "nick") && { nick: v.nick }) };
}
function __convert_7(v) {
    return { parts: __convert_8(v.parts) };
}
function __convert_8(v) {
    return { first: v.first };
}
function __convert_9(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 0) : i === 1 ? __label_1(e, 1) : e);
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_10(v) {
    return { f: __label_1(v.f, 1), ...(Object.hasOwn(v, "g") && { g: __label_1(v.g, 0) }) };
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

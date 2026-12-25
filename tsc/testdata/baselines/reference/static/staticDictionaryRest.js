//// [tests/cases/static/staticDictionaryRest.ts] ////

//// [staticDictionaryRest.ts]
// The rest of a dictionary next to a computed key forgets every named key that the computed key could match. Their values are
// converted to the type of the entries.


export {};

type Prices = { shipping: 5; [item: string]: double };
type Plain = { [item: string]: double };
const prices: Prices = { shipping: 5, tea: 2.5 };
const without = (prices: Prices, item: string): Plain => {
    const { [item]: _, ...rest } = prices;
    return rest;
};
console.log(without(prices, "tea"), without(prices, "shipping"), without(prices, "milk"));
const inferred = (prices: Prices, item: string) => { const { [item]: price, ...rest } = prices; return { price, rest }; };
const plain: Plain = inferred(prices, "tea").rest;
console.log(inferred(prices, "tea"), inferred(prices, "shipping"), plain);

// Without named keys, the type stays the same for every type of key.
const plainRest = (prices: Plain, item: string): Plain => { const { [item]: _, ...rest } = prices; return rest; };
const twoKeys = (prices: Plain, item: "tea" | "milk"): Plain => { const { [item]: _, ...rest } = prices; return rest; };
const genericKey = <K extends string>(prices: Plain, item: K): Plain => { const { [item]: _, ...rest } = prices; return rest; };
const genericEntries = <V>(values: { [key: string]: V }, key: string): { [key: string]: V } => { const { [key]: _, ...rest } = values; return rest; };
const drinks: Plain = { tea: 2.5, milk: 1.5 };
console.log("plain", plainRest(drinks, "tea"), twoKeys(drinks, "milk"), genericKey(drinks, "tea"), genericKey<string>(drinks, "z"), genericEntries({ a: "x", b: "y" }, "a"));

// A named key that the computed key can't match stays, and so does its type.
const keepsShipping = (prices: Prices, item: "tea" | "milk"): Prices => { const { [item]: _, ...rest } = prices; return rest; };
const kept: 5 = keepsShipping(prices, "tea").shipping;
const keepsByTemplate = (values: { a1: 1; b: "s"; [key: `a${string}`]: double }, key: `a${string}`): { b: "s"; [key: `a${string}`]: double } => {
    const { [key]: _, ...rest } = values;
    return rest;
};
const genericTea = <K extends "tea" | "milk">(prices: Prices, item: K): Prices => { const { [item]: _, ...rest } = prices; return rest; };
console.log("kept", keepsShipping(prices, "tea"), kept, keepsByTemplate({ a1: 1, a2: 2, b: "s" }, "a2"), keepsByTemplate({ a1: 1, b: "s" }, "a1"), genericTea(prices, "tea"));

// Several keys: one with a fixed name is left out as before.
const named = (values: { a: double; b: 1; [key: string]: double }, key: string): Plain => { const { a, [key]: _, ...rest } = values; return rest; };
const fixed = (prices: Prices, item: string): Plain => { const { ["tea"]: tea, [item]: _, ...rest } = prices; return rest; };
const two = (prices: Prices, first: string, second: string): Plain => { const { [first]: _, [second]: other, ...rest } = prices; return rest; };
console.log("several", named({ a: 0, b: 1, c: 2 }, "c"), fixed(prices, "z"), two({ shipping: 5, tea: 1, milk: 2 }, "tea", "milk"));

// Records in the entries lose the properties that the type of the entries doesn't declare.
type Item = { price: double };
type Items = { tea: { price: 3; origin: string }; [name: string]: Item };
const items: Items = { tea: { price: 3, origin: "Assam" }, milk: { price: 1 } };
const withoutItem = (items: Items, name: string): { [name: string]: Item } => { const { [name]: _, ...rest } = items; return rest; };
const priceOf = (items: Items, name: string) => { const { [name]: { price } = { price: 0.5 }, ...rest } = items; return { price, rest }; };
console.log("records", withoutItem(items, "milk"), withoutItem(items, "tea"), withoutItem(items, "milk") === { tea: { price: 3 } });
console.log("nested in the key", priceOf(items, "milk"), priceOf(items, "z"));

// Decimals, unions of dictionaries, and entries that mention `undefined`
const amounts = (values: { a: 1.5; [key: string]: decimal }, key: string): { [key: string]: decimal } => { const { [key]: _, ...rest } = values; return rest; };
const either = (values: Prices | { name: "x"; [key: string]: string }, key: string): Plain | { [key: string]: string } => { const { [key]: _, ...rest } = values; return rest; };
const known = (values: { a: undefined; [key: string]: double | undefined }, key: string) => { const { [key]: _, ...rest } = values; return rest; };
console.log("others", amounts({ a: 1.5, b: 2 }, "b") === { a: 1.5 }, either(prices, "tea"), either({ name: "x", b: "y" }, "b"), known({ a: undefined }, "b"));

// All places of a pattern
const byDefault = (prices: Prices, item: string) => { const { [item]: price = 0.25, ...rest } = prices; return [price, rest] as const; };
const nested = (v: { prices: Prices; id: bigint }[], item: string) => { const [{ prices: { [item]: _, ...rest }, id } = { prices, id: 0 }] = v; return { rest, id }; };
const parameter = (item: string, { [item]: _, ...rest }: Prices): Plain => rest;
const optional = (v: { prices?: Prices }, item: string): Plain => { const { prices: { [item]: _, ...rest } = prices } = v; return rest; };
const handler = (v: Prices | null, item: string): Plain => match(v, (n: null) => ({}), ({ [item]: _, ...rest }: Prices) => rest);
const loop = (all: Prices[], item: string) => { for (const { [item]: _, ...rest } of all) console.log("loop", rest); };
console.log("places", byDefault(prices, "tea"), byDefault(prices, "z"), nested([{ prices, id: 1 }], "tea"), nested([], "shipping"));
console.log("places", parameter("tea", prices), optional({}, "tea"), optional({ prices: { shipping: 5 } }, "tea"), handler(prices, "tea"), handler(null, "tea"));
loop([prices, { shipping: 5 }], "tea");

// Generic code around it
const ofConstraint = <T extends { prices: Prices }>(v: T, item: string): Plain => { const { [item]: _, ...rest } = v.prices; return rest; };
const inVersion = <T>(values: { a: { v: T; w: 1 }; [key: string]: { v: T } }, key: string): { [key: string]: { v: T } } => { const { [key]: _, ...rest } = values; return rest; };
console.log("generic", ofConstraint({ prices }, "tea"), inVersion<string>({ a: { v: "s", w: 1 }, b: { v: "t" } }, "b"));

// Functions get the labels that the type of the entries needs.
type OnNumber = () => bigint;
type OnText = () => string;
type Handlers = { first: OnNumber; [name: string]: OnNumber | OnText };
const show = (f: OnNumber | OnText | undefined): string => match(f, (g: OnNumber) => `number ${g() + 1}`, (g: OnText) => `text ${g()}`, (u: undefined) => "none");
const handlers: Handlers = { first: () => 1, second: () => "b" };
const withoutHandler = (handlers: Handlers, name: string): { [name: string]: OnNumber | OnText } => { const { [name]: _, ...rest } = handlers; return rest; };
const keptHandler = (handlers: Handlers, name: "second" | "third") => { const { [name]: f, ...rest } = handlers; return `${show(f)}, ${show(rest.first)}, ${show(rest["second"])}`; };
const oneOfTwo = (handlers: Handlers, name: "first" | "second") => { const { [name]: f, ...rest } = handlers; return `${show(f)}, ${show(rest["first"])}, ${show(rest["second"])}`; };
type Nested = { a: { run: OnNumber; x: 1 }; [key: string]: { run: OnNumber | OnText } };
const withoutNested = (values: Nested, key: string) => { const { [key]: _, ...rest } = values; return rest; };
for (const name of ["first", "second", "z"]) {
    const rest = withoutHandler(handlers, name);
    console.log("labels", show(rest["first"]), show(rest["second"]), show(withoutNested({ a: { run: () => 1, x: 1 } }, name)["a"]?.run));
}
console.log("labels", keptHandler(handlers, "second"), keptHandler(handlers, "third"), oneOfTwo(handlers, "first"));

// Keys that JavaScript's objects inherit
const inherited = (values: { [key: string]: string }, key: string) => { const { [key]: value = "none", ...rest } = values; return [value, rest] as const; };
console.log("inherited", inherited({ a: "x" }, "constructor"), inherited({ constructor: "c", a: "x" }, "constructor"));


//// [staticDictionaryRest.js]
// The rest of a dictionary next to a computed key forgets every named key that the computed key could match. Their values are
// converted to the type of the entries.
import { equal as __equal, equalLiteral as __equalLiteral, toDecimal as __toDecimal } from "./ts-static-runtime.mjs";
const prices = { shipping: 5n, tea: 2.5 };
const without = (prices, item) => {
    const { [item]: _, ...rest } = __convert_1(prices);
    return rest;
};
console.log(without(prices, "tea"), without(prices, "shipping"), without(prices, "milk"));
const inferred = (prices, item) => { const { [item]: price, ...rest } = __convert_2(prices); return { price, rest }; };
const plain = inferred(prices, "tea").rest;
console.log(inferred(prices, "tea"), inferred(prices, "shipping"), plain);
// Without named keys, the type stays the same for every type of key.
const plainRest = (prices, item) => { const { [item]: _, ...rest } = __convert_3(prices); return rest; };
const twoKeys = (prices, item) => { const { [item]: _, ...rest } = prices; return rest; };
const genericKey = (prices, item) => { const { [item]: _, ...rest } = __convert_4(prices); return rest; };
const genericEntries = (values, key) => { const { [key]: _, ...rest } = __convert_5(values); return rest; };
const drinks = { tea: 2.5, milk: 1.5 };
console.log("plain", plainRest(drinks, "tea"), twoKeys(drinks, "milk"), genericKey(drinks, "tea"), genericKey(drinks, "z"), genericEntries({ a: "x", b: "y" }, "a"));
// A named key that the computed key can't match stays, and so does its type.
const keepsShipping = (prices, item) => { const { [item]: _, ...rest } = prices; return rest; };
const kept = keepsShipping(prices, "tea").shipping;
const keepsByTemplate = (values, key) => {
    const { [key]: _, ...rest } = __convert_6(values);
    return rest;
};
const genericTea = (prices, item) => { const { [item]: _, ...rest } = prices; return rest; };
console.log("kept", keepsShipping(prices, "tea"), kept, keepsByTemplate({ a1: 1n, a2: 2, b: "s" }, "a2"), keepsByTemplate({ a1: 1n, b: "s" }, "a1"), genericTea(prices, "tea"));
// Several keys: one with a fixed name is left out as before.
const named = (values, key) => { const { a, [key]: _, ...rest } = __convert_7(values); return rest; };
const fixed = (prices, item) => { const { ["tea"]: tea, [item]: _, ...rest } = __convert_8(prices); return rest; };
const two = (prices, first, second) => { const { [first]: _, [second]: other, ...rest } = __convert_9(prices); return rest; };
console.log("several", named({ a: 0, b: 1n, c: 2 }, "c"), fixed(prices, "z"), two({ shipping: 5n, tea: 1, milk: 2 }, "tea", "milk"));
const items = { tea: { price: 3n, origin: "Assam" }, milk: { price: 1 } };
const withoutItem = (items, name) => { const { [name]: _, ...rest } = __convert_10(items); return rest; };
const priceOf = (items, name) => { const { [name]: { price } = { price: 0.5 }, ...rest } = __convert_12(items); return { price, rest }; };
console.log("records", withoutItem(items, "milk"), withoutItem(items, "tea"), __equal(withoutItem(items, "milk"), { tea: { price: 3n } }, { tea: (a, b) => __equal(a, b, { price: (a, b) => a == b }) }));
console.log("nested in the key", priceOf(items, "milk"), priceOf(items, "z"));
// Decimals, unions of dictionaries, and entries that mention `undefined`
const amounts = (values, key) => { const { [key]: _, ...rest } = __convert_13(values); return rest; };
const either = (values, key) => { const { [key]: _, ...rest } = __convert_14(values); return rest; };
const known = (values, key) => { const { [key]: _, ...rest } = __convert_17(values); return rest; };
console.log("others", __equal(amounts({ a: 1.5, b: __toDecimal(2n) }, "b"), { a: 1.5 }, { a: (a, b) => __equalLiteral(a, b) }), either(prices, "tea"), either({ name: "x", b: "y" }, "b"), known({ a: undefined }, "b"));
// All places of a pattern
const byDefault = (prices, item) => { const { [item]: price = 0.25, ...rest } = __convert_18(prices); return [price, rest]; };
const nested = (v, item) => { const [{ prices: { [item]: _, ...rest }, id } = __convert_19({ prices, id: 0n })] = __convert_21(v); return { rest, id }; };
const parameter = (item, p_1) => {
    const { [item]: _, ...rest } = __convert_24(p_1);
    return rest;
};
const optional = (v, item) => { const { prices: { [item]: _, ...rest } = __convert_25(prices) } = __convert_26(v); return rest; };
const handler = (v, item) => v === null ? ((n) => ({}))(v) : __convert_29(((p_2) => {
    const { [item]: _, ...rest } = __convert_28(p_2);
    return rest;
})(v));
const loop = (all, item) => { for (const { [item]: _, ...rest } of __convert_30(all))
    console.log("loop", rest); };
console.log("places", byDefault(prices, "tea"), byDefault(prices, "z"), nested([{ prices, id: 1n }], "tea"), nested([], "shipping"));
console.log("places", parameter("tea", prices), optional({}, "tea"), optional({ prices: { shipping: 5n } }, "tea"), handler(prices, "tea"), handler(null, "tea"));
loop([prices, { shipping: 5n }], "tea");
// Generic code around it
const ofConstraint = (v, item) => { const { [item]: _, ...rest } = __convert_32(v.prices); return rest; };
const inVersion = (values, key) => { const { [key]: _, ...rest } = __convert_33(values); return rest; };
console.log("generic", ofConstraint({ prices }, "tea"), inVersion({ a: { v: "s", w: 1n }, b: { v: "t" } }, "b"));
const show = (f) => typeof f === "function" && f.label === 0 ? ((g) => `number ${g() + 1n}`)(f) : typeof f === "function" ? ((g) => `text ${g()}`)(f) : ((u) => "none")(f);
const handlers = __convert_35({ first: () => 1n, second: () => "b" });
const withoutHandler = (handlers, name) => { const { [name]: _, ...rest } = __convert_36(handlers); return rest; };
const keptHandler = (handlers, name) => { const { [name]: f, ...rest } = handlers; return `${show(f)}, ${show(__label_1(rest.first, 0))}, ${show(rest["second"])}`; };
const oneOfTwo = (handlers, name) => { const { [name]: f, ...rest } = __convert_37(handlers); return `${show(f)}, ${show(rest["first"])}, ${show(rest["second"])}`; };
const withoutNested = (values, key) => { const { [key]: _, ...rest } = __convert_38(values); return rest; };
for (const name of ["first", "second", "z"]) {
    const rest = withoutHandler(handlers, name);
    console.log("labels", show(rest["first"]), show(rest["second"]), show(withoutNested({ a: { run: () => 1n, x: 1n } }, name)["a"]?.run));
}
console.log("labels", keptHandler(handlers, "second"), keptHandler(handlers, "third"), oneOfTwo(handlers, "first"));
// Keys that JavaScript's objects inherit
const inherited = (values, key) => { const { [key]: value = "none", ...rest } = __convert_40(values); return [value, rest]; };
console.log("inherited", inherited({ a: "x" }, "constructor"), inherited({ constructor: "c", a: "x" }, "constructor"));
function __convert_1(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "shipping" ? Number(e) : e])) };
}
function __convert_2(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "shipping" ? Number(e) : e])) };
}
function __convert_3(v) {
    return { __proto__: null, ...v };
}
function __convert_4(v) {
    return { __proto__: null, ...v };
}
function __convert_5(v) {
    return { __proto__: null, ...v };
}
function __convert_6(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a1" ? Number(e) : e])) };
}
function __convert_7(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "b" ? Number(e) : e])) };
}
function __convert_8(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "shipping" ? Number(e) : e])) };
}
function __convert_9(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "shipping" ? Number(e) : e])) };
}
function __convert_10(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "tea" ? __convert_11(e) : e])) };
}
function __convert_11(v) {
    return { price: Number(v.price) };
}
function __convert_12(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "tea" ? __convert_11(e) : e])) };
}
function __convert_13(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? __toDecimal(e) : e])) };
}
function __convert_14(v) {
    return (!Object.hasOwn(v, "name") || typeof v.name === "number") && Object.hasOwn(v, "shipping") && typeof v.shipping === "bigint" && Object.entries(v).every(([k, e]) => k === "name" || k === "shipping" || typeof e === "number") ? __convert_16(v) : __convert_15(v);
}
function __convert_15(v) {
    return { __proto__: null, ...v };
}
function __convert_16(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "shipping" ? Number(e) : e])) };
}
function __convert_17(v) {
    return { __proto__: null, ...v };
}
function __convert_18(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "shipping" ? Number(e) : e])) };
}
function __convert_19(v) {
    return { prices: __convert_20(v.prices), id: v.id };
}
function __convert_20(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "shipping" ? Number(e) : e])) };
}
function __convert_21(v) {
    return v.map((e, i) => i === 0 ? __convert_22(e) : e);
}
function __convert_22(v) {
    return { prices: __convert_23(v.prices), id: v.id };
}
function __convert_23(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "shipping" ? Number(e) : e])) };
}
function __convert_24(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "shipping" ? Number(e) : e])) };
}
function __convert_25(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "shipping" ? Number(e) : e])) };
}
function __convert_26(v) {
    return { ...(Object.hasOwn(v, "prices") && { prices: __convert_27(v.prices) }) };
}
function __convert_27(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "shipping" ? Number(e) : e])) };
}
function __convert_28(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "shipping" ? Number(e) : e])) };
}
function __convert_29(v) {
    return {};
}
function __convert_30(v) {
    return v.map(__convert_31);
}
function __convert_31(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "shipping" ? Number(e) : e])) };
}
function __convert_32(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "shipping" ? Number(e) : e])) };
}
function __convert_33(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? __convert_34(e) : e])) };
}
function __convert_34(v) {
    return { v: v.v };
}
function __convert_35(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "second" ? __label_1(e, 1) : e]));
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_36(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "first" ? __label_1(e, 0) : e])) };
}
function __convert_37(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "first" ? __label_1(e, 0) : e]));
}
function __convert_38(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? __convert_39(e) : e])) };
}
function __convert_39(v) {
    return { run: __label_1(v.run, 0) };
}
function __convert_40(v) {
    return { __proto__: null, ...v };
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

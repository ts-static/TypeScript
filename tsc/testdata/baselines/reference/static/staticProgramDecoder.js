//// [tests/cases/static/staticProgramDecoder.ts] ////

//// [staticProgramDecoder.ts]
// Decoding that says where data doesn't fit. Decoders are functions, and larger ones are made from smaller ones.

type Decoder<T> = (json: Json, path: string) => T | Error;

const expected = (what: string, path: string): Error => new Error(`${path}: expected ${what}`);

const text: Decoder<string> = (json, path) => match(json, (s: string) => s, _ => expected("a string", path));
const number: Decoder<double> = (json, path) => match(json, (d: decimal) => toDouble(d), _ => expected("a number", path));

const list = <T>(element: Decoder<T>): Decoder<T[]> => {
    const decodeFrom = (items: Json[], index: bigint, path: string): T[] | Error =>
        match(
            items,
            ([first, ...rest]: [Json, ...Json[]]) =>
                match(
                    element(first, `${path}[${index}]`),
                    (e: Error) => e,
                    v => match(decodeFrom(rest, index + 1, path), (e: Error) => e, vs => [v, ...vs]),
                ),
            _ => [],
        );
    return (json, path) => match(json, (items: Json[]) => decodeFrom(items, 0, path), _ => expected("a list", path));
};

const field = <T>(name: string, decoder: Decoder<T>): Decoder<T> => (json, path) =>
    match(
        json,
        (record: { [name: string]: Json; }) => match(record[name], (_: undefined) => new Error(`${path}: '${name}' is missing`), (value: Json) => decoder(value, `${path}.${name}`)),
        _ => expected("an object", path),
    );

// `object({ name: text, amount: number })` can't be written yet: its result is a mapped type. Fields are combined in pairs.
const both = <A, B, R>(a: Decoder<A>, b: Decoder<B>, combine: (a: A, b: B) => R): Decoder<R> => (json, path) =>
    match(
        a(json, path),
        (e: Error) => e,
        first => match(b(json, path), (e: Error) => e, second => combine(first, second)),
    );

type Item = {
    name: string;
    amount: double;
};
type Order = {
    customer: string;
    items: Item[];
};
const item: Decoder<Item> = both(field("name", text), field("amount", number), (name, amount) => ({ name, amount }));
const order: Decoder<Order> = both(field("customer", text), field("items", list(item)), (customer, items) => ({ customer, items }));

const examples = [
    `{ "customer": "Ann", "items": [{ "name": "tea", "amount": 1.5 }] }`,
    `{ "customer": "Ann", "items": [{ "name": "tea", "amount": 1.5 }, { "name": "milk", "amount": "2" }] }`,
    `{ "customer": "Ann", "items": [{ "amount": 1.5 }] }`,
    `{ "customer": null }`,
    `[`,
];
for (const example of examples) {
    console.log(match(JSON.parse(example), (_: Error) => "invalid JSON", json => match(order(json, "order"), ({ message }: Error) => message, o => o)));
}


//// [staticProgramDecoder.js]
// Decoding that says where data doesn't fit. Decoders are functions, and larger ones are made from smaller ones.
import { Class as __Class, Error as __Error, JSON as __JSON, decimal as __decimal, toDouble as __toDouble } from "./ts-static-runtime.mjs";
const expected = (what, path) => new __Error(`${path}: expected ${what}`);
const text = (json, path) => typeof json === "string" ? ((s) => s)(json) : (_ => expected("a string", path))(json);
const number = (json, path) => json instanceof __decimal ? ((d) => __toDouble(d))(json) : (_ => expected("a number", path))(json);
const list = (element) => {
    const decodeFrom = (items, index, path) => items.length > 0 ? (([first, ...rest]) => (v_1 => v_1 instanceof __Error ? ((e) => e)(v_1) : (v => (v_2 => v_2 instanceof __Error ? ((e) => e)(v_2) : (vs => [v, ...vs])(v_2))(decodeFrom(rest, index + 1n, path)))(v_1))(element(first, `${path}[${index}]`)))(items) : (_ => [])(items);
    return (json, path) => Array.isArray(json) ? ((items) => decodeFrom(items, 0n, path))(json) : (_ => expected("a list", path))(json);
};
const field = (name, decoder) => (json, path) => json !== null && typeof json === "object" && !(json instanceof __Class) && !Array.isArray(json) ? ((record) => (v_3 => v_3 === void 0 ? ((_) => new __Error(`${path}: '${name}' is missing`))(v_3) : ((value) => decoder(value, `${path}.${name}`))(v_3))(__get_1(record, name)))(json) : (_ => expected("an object", path))(json);
// `object({ name: text, amount: number })` can't be written yet: its result is a mapped type. Fields are combined in pairs.
const both = (a, b, combine) => (json, path) => (v_4 => v_4 instanceof __Error ? ((e) => e)(v_4) : (first => (v_5 => v_5 instanceof __Error ? ((e) => e)(v_5) : (second => combine(first, second))(v_5))(b(json, path)))(v_4))(a(json, path));
const item = both(field("name", text), field("amount", number), (name, amount) => ({ name, amount }));
const order = both(field("customer", text), field("items", list(item)), (customer, items) => ({ customer, items }));
const examples = [
    `{ "customer": "Ann", "items": [{ "name": "tea", "amount": 1.5 }] }`,
    `{ "customer": "Ann", "items": [{ "name": "tea", "amount": 1.5 }, { "name": "milk", "amount": "2" }] }`,
    `{ "customer": "Ann", "items": [{ "amount": 1.5 }] }`,
    `{ "customer": null }`,
    `[`,
];
for (const example of examples) {
    console.log((v_6 => v_6 instanceof __Error ? ((_) => "invalid JSON")(v_6) : (json => (v_7 => v_7 instanceof __Error ? (({ message }) => message)(v_7) : (o => o)(v_7))(order(json, "order")))(v_6))(__JSON.parse(example)));
}
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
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

//// [tests/cases/static/staticMemberChoiceErrors.ts] ////

//// [staticMemberChoiceErrors.ts]
// It is an error if a later member of a union that could also take a value would keep something that is lost.
// See docs/ts-static/member-choice.md and ADR 0004.


export {};

type Titled = { title: string };
type Numbered = { title?: string; id: bigint };
type Draft = Titled | Numbered;
type Full = { title: string; id: bigint };
const full: Full = { title: "Go", id: 7 };

// Every place where a value meets the union.
const direct: Draft = full;
const literal: Draft = { title: "Go", id: 7 };
const box: { item: Draft } = { item: full };
const list: Draft[] = [full];
const tuple: [Draft] = [full];
const entries: { [key: string]: Draft } = { a: full };
const lists: Titled[] | Numbered[] = [full];
const returned = (): Draft => full;
const twoReturns = (b: boolean): Draft => { if (b) return full; return { title: "x" }; };
const keep = (d: Draft) => d;
keep(full);
const branch = (b: boolean): Draft => b ? full : { title: "x" };
const operand = (v: Full | undefined): Draft => v ?? { title: "x" };
const handled = (v: Full | string) => match(v, (d: Draft) => d, _ => "text");
const result = (v: Full | string): Draft => match(v, (s: string) => ({ title: s }), rest => rest);
class Shelf { readonly item: Draft; constructor(item: Draft) { this.item = item; } }
new Shelf(full);

// Functions that are passed on.
const kindOfFull: (d: Full) => string = (d: Draft) => "draft";
const kind = (d: Draft) => "draft";
const kindLater: (d: Full) => string = kind;
[full].map(keep);
const makeFull = () => full;
const make: () => Draft = makeFull;

// Nothing is lost, or no later member would keep it.
const typed: Numbered = full;
const fine: Draft = typed;
const swapped: Numbered | Titled = full;
const plain: Titled = full;
const titled: Draft = { title: "x" };
const amount: double | bigint = 3;

// Each member keeps something that the other one loses.
const found: { id: bigint } | { name: string; city: string } = { id: 1, name: "Ann", city: "Graz" };
type A = { x: 1; y?: string };
type B = { x: 1; z?: string };
const joined = (b: boolean, first: A, second: B) => b ? first : second;
const both = (): A | B => ({ x: 1, y: "y", z: "z" });
const a: A = { x: 1 };
const b: B = { x: 1 };
const either = joined(true, a, b);
const passed = (v: { x: 1; y: string; z: string }, f: (v: typeof either) => string) => f(v);

// The entries of a dictionary, a union of literals, a number that changes, and parts that are deeper.
const texts: { a: string } | { [key: string]: string } = { a: "1", b: "2" };
type Status = { kind: "ok" } | { kind: "ok" | "error"; message: string };
const status: Status = { kind: "ok", message: "fine" };
const point: { x: double } | { x: bigint; y: string } = { x: 3, y: "y" };
type Tree = { label: string } | { label?: string; kids: Tree[] };
type Named = { label: string; kids: Named[] };
const root: Named = { label: "root", kids: [{ label: "leaf", kids: [] }] };
const tree: Tree = root;

type Outer = { v: Titled; w: string } | { v: Numbered; w?: string };
const outer: Outer = { v: full, w: "w" };

// A record that is split by its literals.
type Split = { kind: "a"; x: bigint } | { kind: "b"; x: bigint } | { kind: "a"; x?: bigint; y: string };
const split = (v: { kind: "a" | "b"; x: bigint; y: string }): Split => v;

// Types that grow.
type Deep<T> = { v: { title: T } | { title?: T; id: bigint }; n?: Deep<T[]> };
type Exact<T> = { v: { title: T; id: bigint }; n?: Exact<T[]> };
const deep = (exact: Exact<string>): Deep<string> => exact;

// A function loses a property of its result, a property of an argument, or a way to call it.
const load: (() => Titled) | (() => Numbered) = makeFull;
const describe = (d: { title?: string; id?: bigint }) => `${d.title ?? "none"} ${d.id ?? "none"}`;
const handler: ((d: Titled) => string) | ((d: Numbered) => string) = describe;
const silent = () => "silent";
const listener: ((name: string) => string) | ((count: bigint) => string) = silent;
const optional = (a: string, b?: bigint) => a;
const arguments2: ((a: string) => string) | ((a: string, b: bigint) => bigint | string) = optional;
const discarded: ((a: string) => void) | ((a: bigint) => string) = silent;
const fineFunction: ((name: string) => string) | bigint = silent;

// Generic code: the types that are known where the conversion is written decide.
const orNumbered = <T>(v: T): T | Numbered => full;
const orDraft = <T>(v: T): T | Draft => full;
const withItem = <T>(item: T): { a: string } | { a?: string; item: T } => ({ a: "a", item });
const constrained = <T extends Full>(v: T): Draft => v;
const same = <T>(v: T): T => v;
same<Draft>(full);
const apply = <T>(v: T, f: (v: T) => string) => f(v);
apply(full, kind);
const known = <T>(v: T) => match(v, (_: null) => "none", rest => rest);
known<Draft | null>(full);

// A declared type and a parameter still can't have members that convert to each other, or to an earlier one.
type Declared = A | B;
const parameter = (v: A | B) => v;
const variable: A | B = { x: 1 };
const handlerOf = (v: A | string) => match(v, (r: A | B) => "record", _ => "text");
type Late = Titled | Full;
type Returned = () => A | B;
const written = (b: boolean, first: A, second: B): A | B => b ? first : second;


//// [staticMemberChoiceErrors.js]
// It is an error if a later member of a union that could also take a value would keep something that is lost.
// See docs/ts-static/member-choice.md and ADR 0004.
import { Shelf as __Shelf } from "./staticMemberChoiceErrors.classes.mjs";
const full = { title: "Go", id: 7n };
// Every place where a value meets the union.
const direct = full;
const literal = { title: "Go", id: 7n };
const box = { item: full };
const list = [full];
const tuple = [full];
const entries = { a: full };
const lists = [full];
const returned = () => full;
const twoReturns = (b) => { if (b)
    return full; return { title: "x" }; };
const keep = (d) => d;
keep(full);
const branch = (b) => b ? full : { title: "x" };
const operand = (v) => v ?? { title: "x" };
const handled = (v) => match(v, (d) => d, _ => "text");
const result = (v) => typeof v === "string" ? ((s) => ({ title: s }))(v) : (rest => rest)(v);
class Shelf extends __Shelf {
    item;
    constructor(item) { super(); this.item = item; }
}
new Shelf(full);
// Functions that are passed on.
const kindOfFull = (d) => "draft";
const kind = (d) => "draft";
const kindLater = kind;
[full].map(keep);
const makeFull = () => full;
const make = makeFull;
// Nothing is lost, or no later member would keep it.
const typed = full;
const fine = typed;
const swapped = full;
const plain = __convert_1(full);
const titled = { title: "x" };
const amount = 3;
// Each member keeps something that the other one loses.
const found = { id: 1n, name: "Ann", city: "Graz" };
const joined = (b, first, second) => b ? first : second;
const both = () => ({ x: 1n, y: "y", z: "z" });
const a = { x: 1n };
const b = { x: 1n };
const either = joined(true, a, b);
const passed = (v, f) => f(v);
// The entries of a dictionary, a union of literals, a number that changes, and parts that are deeper.
const texts = { a: "1", b: "2" };
const status = { kind: "ok", message: "fine" };
const point = { x: 3n, y: "y" };
const root = { label: "root", kids: [{ label: "leaf", kids: [] }] };
const tree = root;
const outer = { v: full, w: "w" };
const split = (v) => v;
const deep = (exact) => exact;
// A function loses a property of its result, a property of an argument, or a way to call it.
const load = makeFull;
const describe = (d) => `${d.title ?? "none"} ${d.id ?? "none"}`;
const handler = describe;
const silent = () => "silent";
const listener = silent;
const optional = (a, b) => a;
const arguments2 = optional;
const discarded = silent;
const fineFunction = silent;
// Generic code: the types that are known where the conversion is written decide.
const orNumbered = (v) => full;
const orDraft = (v) => full;
const withItem = (item) => ({ a: "a", item });
const constrained = (v) => v;
const same = (v) => v;
same(full);
const apply = (v, f) => f(v);
apply(full, kind);
const known = (v) => v === null ? ((_) => "none")(v) : (rest => rest)(v);
known(full);
const parameter = (v) => v;
const variable = { x: 1n };
const handlerOf = (v) => typeof v === "object" ? ((r) => "record")(v) : (_ => "text")(v);
const written = (b, first, second) => b ? first : second;
function __convert_1(v) {
    return { title: v.title };
}
//// [staticMemberChoiceErrors.classes.mjs]
import { Class as __Class } from "./ts-static-runtime.mjs";
export class Shelf extends __Class {}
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

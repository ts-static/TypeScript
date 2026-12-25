//// [tests/cases/static/staticRestParameters.ts] ////

//// [staticRestParameters.ts]
// Functions that convert to a type with a rest parameter. A parameter that takes its value from there is `undefined` if it is missing.
type F = (...r: string[]) => string;
type R = string | undefined;
const show = (f: F): void => console.log(f(), f("x"), f("x", "y"));
show(() => "none");
show((x?: string) => x ?? "-");
show((x: string | undefined, y: string | undefined) => `${x ?? "-"}${y ?? "-"}`);
show(x => x ?? "-");
show((x, y = "d") => `${x ?? "-"}${y}`);
show((x = "a", y: string = "d") => `${x}${y}`);
show((...r) => r.join("+"));
show((x, ...r) => `${x ?? "-"}${r.join("+")}`);
show((x?: string, ...r: string[]) => `${x ?? "-"}${r.join("+")}`);
const id: (...r: string[]) => R = <T>(x: T): T => x;
const first: (...r: string[]) => R = <T>(...x: T[]): T | undefined => x[0];
const pair: (...r: string[]) => R[] = <T>(x: T, y: T): T[] => [x, y];
console.log(id(), id("x"), first(), first("x"), pair("x"));
const fixed: (x: string, ...r: string[]) => string = (x: string) => x;
const fixed2: (x: string, ...r: string[]) => string = (x, y) => y ?? x;
console.log(fixed("a", "b"), fixed2("a"), fixed2("a", "b"));
const tuple: (...r: [string, ...string[]]) => string = (x, y) => y ?? x;
console.log(tuple("a"), tuple("a", "b"));
const tupleOnly: (...r: [string, string]) => string = (x: string, y: string) => y;
const tupleOptional: (...r: [string, string?]) => string = (x, y) => y ?? x;
console.log(tupleOnly("a", "b"), tupleOptional("a"));
const generic = <T extends string[]>(...r: T): string => r.join("+");
const g1 = <T extends string[]>(f: (...r: T) => string, ...r: T): string => f(...r);
console.log(g1((x: string, y: string) => y, "a", "b"), g1((x, y) => y, "a", "b"), g1(() => "none"));
type P = { a: bigint; b: bigint };
const rec: (...r: P[]) => { a: bigint } | undefined = (x?: { a: bigint }) => x;
console.log(rec(), rec({ a: 1, b: 2 }));
const cb: (f: (x: string | undefined) => string) => string = (g: F) => g("q");
console.log(cb(x => x ?? "-"));

// Functions as arguments, versions and labels
type S = () => string;
type B = () => bigint;
const name = (f: S | B | undefined): string => match(f, (g: S) => "S " + g(), (g: B) => `B ${g()}`, (u: undefined) => "none");
const labels: (...r: B[]) => string = (f?: S | B) => name(f);
const inferred: (...r: (S | B)[]) => string = f => name(f);
const version = <T>(f: (...r: T[]) => T | undefined, x: T): (T | undefined)[] => [f(), f(x)];
console.log(labels(), labels(() => 1), inferred(), inferred(() => "s"), version<B>(f => f, () => 1).map(name), version((x?: bigint) => x, 5));

// Conditional types and constraints use the same rule.
type Handles<H> = H extends F ? "yes" : "no";
const yes: Handles<(x?: string) => string> = "yes";
const no: Handles<(x: string) => string> = "no";
const needs = <H extends F>(h: H): string => h();
console.log(yes, no, needs((x?: string): string => x ?? "missing"));

// The function of a class, and a parameter that is a pattern
class C { v: string; constructor(v: string) { this.v = v; } get1(x?: string): string { return this.v + (x ?? "-"); } }
const { get1 } = new C("c");
show(get1);
const pattern: (...r: { a: string }[]) => string = ({ a } = { a: "default" }) => a;
console.log(pattern(), pattern({ a: "x" }));


//// [staticRestParameters.js]
import { console as __console } from "./ts-static-runtime.mjs";
import { C as __C } from "./staticRestParameters.classes.mjs";
const show = (f) => __console.log(f(), f("x"), f("x", "y"));
show(() => "none");
show((x) => x ?? "-");
show((x, y) => `${x ?? "-"}${y ?? "-"}`);
show(x => x ?? "-");
show((x, y = "d") => `${x ?? "-"}${y}`);
show((x = "a", y = "d") => `${x}${y}`);
show((...r) => r.join("+"));
show((x, ...r) => `${x ?? "-"}${r.join("+")}`);
show((x, ...r) => `${x ?? "-"}${r.join("+")}`);
const id = (x) => x;
const first = (...x) => x[0];
const pair = (x, y) => [x, y];
__console.log(id(), id("x"), first(), first("x"), pair("x"));
const fixed = (x) => x;
const fixed2 = (x, y) => y ?? x;
__console.log(fixed("a", "b"), fixed2("a"), fixed2("a", "b"));
const tuple = (x, y) => y ?? x;
__console.log(tuple("a"), tuple("a", "b"));
const tupleOnly = (x, y) => y;
const tupleOptional = (x, y) => y ?? x;
__console.log(tupleOnly("a", "b"), tupleOptional("a"));
const generic = (...r) => r.join("+");
const g1 = (f, ...r) => f(...r);
__console.log(g1((x, y) => y, "a", "b"), g1((x, y) => y, "a", "b"), g1(() => "none"));
const rec = __convert_1((x) => x);
console.log(rec(), rec({ a: 1n, b: 2n }));
const cb = (g) => g("q");
console.log(cb(x => x ?? "-"));
const name = (f) => typeof f === "function" && f.label === 0 ? ((g) => "S " + g())(f) : typeof f === "function" ? ((g) => `B ${g()}`)(f) : ((u) => "none")(f);
const labels = __convert_3((f) => name(f));
const inferred = f => name(f);
const version = (f, x) => [f(), f(x)];
__console.log(labels(), labels(() => 1n), inferred(), inferred(__label_1(() => "s", 0)), version(f => f, () => 1n).map(__convert_5(name)), version((x) => x, 5n));
const yes = "yes";
const no = "no";
const needs = (h) => h();
console.log(yes, no, needs((x) => x ?? "missing"));
// The function of a class, and a parameter that is a pattern
class C extends __C {
    v;
    constructor(v) { super(); this.v = v; }
    get1(x) { return this.v + (x ?? "-"); }
}
const { get1 } = __convert_7(new C("c"));
show(get1);
const pattern = ({ a } = { a: "default" }) => a;
__console.log(pattern(), pattern({ a: "x" }));
function __convert_1(f) {
    return (...r) => f(...r.map(__convert_2));
}
function __convert_2(v) {
    return { a: v.a };
}
function __convert_3(f) {
    return (...r) => f(...r.map(__convert_4));
}
function __convert_4(f) {
    return __label_1(f, 1);
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_5(f) {
    return a1 => f(__convert_6(a1));
}
function __convert_6(v) {
    return typeof v === "function" ? __label_1(v, 1) : v;
}
function __convert_7(v) {
    return { get1: __bind_1(v, "get1") };
}
function __bind_1(v, name) {
    const f = v?.[name];
    return f === void 0 || Object.hasOwn(v, name) ? f : f.bind(v);
}
//// [staticRestParameters.classes.mjs]
import { Class as __Class } from "./ts-static-runtime.mjs";
export class C extends __Class {}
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

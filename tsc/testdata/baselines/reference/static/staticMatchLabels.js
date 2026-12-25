//// [tests/cases/static/staticMatchLabels.ts] ////

//// [staticMatchLabels.ts]
// Functions fit by their current type. Where only this type tells two members apart, the test looks at the label.

type F = () => string;
type G = () => double;
type H = () => boolean;
const f: F = () => "f";
const g: G = () => 1.5;
const h: H = () => true;

const call = (v: F | G) => match(v, (s: F) => s() + "!", d => d() + 1.0);
console.log(call(f), call(g));
const stored: G = () => 1.0;
const fits = (v: F | (() => double)) => match(v, (d: () => double) => d(), rest => "other");
console.log(fits(stored), fits(f));

// The handler for the rest may need other labels.
const rest = (v: F | G | H) => match(v, (s: F) => s(), others => again(others));
const again = (v: G | H) => match(v, (b: H) => b(), d => d());
console.log(rest(f), rest(g), rest(h));
const two = (v: F | G | H) => match(v, (gh: H | G) => again(gh), s => s());
console.log(two(f), two(g), two(h));

// The results get labels too.
const results = (v: string | double) => match(v, (s: string) => f, d => g);
console.log(call(results("s")), call(results(1.0)));

// A function with fewer parameters also has the type of the other one.
type A = (() => string) | ((name: string) => string);
const named = (v: A) => match(v, (none: () => string) => none(), one => one("name"));
console.log(named(() => "none"), named(name => name));
const both = (v: A) => match(v, (one: (name: string) => string) => one("name"));
console.log(both(() => "none"), both(name => name));

// The current type counts, not the type of the function itself.
const one = (v: (() => 1.0) | (() => double)) => match(v, (d: () => 1.0) => "1.0", rest => "double");
console.log(one((): 1.0 => 1.0), one(stored));

// Functions in records and arrays, where the contents decide about another property.
const inRecord = (v: { x: 1; f: F } | { x: 1; f: G }) => match(v, (o: { f: F }) => o.f() + "!", o => o.f() + 1.0);
console.log(inRecord({ x: 1, f }), inRecord({ x: 1, f: g }));
type Sized = { f: G; k: double };
const sum = (l: Sized[]): double => match(l, (e: []) => 0.0, ([o, ...others]: [Sized, ...Sized[]]) => o.f() + o.k + sum(others));
const inArray = (v: { f: F | G; k: string | double }[]) => match(v, (l: Sized[]) => sum(l), rest => rest.length);
console.log(inArray([{ f: g, k: 1.5 }]), inArray([{ f: g, k: 1.5 }, { f, k: 1.5 }]), inArray([{ f: g, k: "k" }]), inArray([]));
const namedInRecord = (v: { f: A; k: string | double }) => match(v, (o: { f: () => string; k: string }) => o.f() + o.k, rest => "other");
console.log(namedInRecord({ f: () => "none", k: "k" }), namedInRecord({ f: name => name, k: "k" }), namedInRecord({ f: () => "none", k: 1.5 }));

// The rest goes to a function whose union has another order.
const reversed = (v: { f: H } | { f: G } | null) => match(v, (n: null) => "null", (o: { f: G }) => o.f() + 1.0, o => o.f());
const restInRecord = (v: { f: F } | { f: G } | { f: H }) => match(v, (o: { f: F }) => o.f(), others => reversed(others));
console.log(restInRecord({ f }), restInRecord({ f: g }), restInRecord({ f: h }));

export {};


//// [staticMatchLabels.js]
// Functions fit by their current type. Where only this type tells two members apart, the test looks at the label.
import { console as __console } from "./ts-static-runtime.mjs";
const f = () => "f";
const g = () => 1.5;
const h = () => true;
const call = (v) => v.label === 0 ? ((s) => s() + "!")(v) : (d => d() + 1.0)(v);
__console.log(call(__label_1(f, 0)), call(__label_1(g, 1)));
const stored = () => 1.0;
const fits = (v) => v.label === 1 ? ((d) => d())(v) : (rest => "other")(v);
console.log(fits(__label_1(stored, 1)), fits(__label_1(f, 0)));
// The handler for the rest may need other labels.
const rest = (v) => v.label === 0 ? ((s) => s())(v) : (others => again(others))(__convert_1(v));
const again = (v) => v.label === 1 ? ((b) => b())(v) : (d => d())(v);
__console.log(rest(__label_1(f, 0)), rest(__label_1(g, 1)), rest(__label_1(h, 2)));
const two = (v) => v.label === 1 || v.label === 2 ? ((gh) => again(__convert_2(gh)))(__convert_3(v)) : (s => s())(v);
__console.log(two(__label_1(f, 0)), two(__label_1(g, 1)), two(__label_1(h, 2)));
// The results get labels too.
const results = (v) => typeof v === "string" ? __label_1(((s) => f)(v), 0) : __label_1((d => g)(v), 1);
__console.log(call(results("s")), call(results(1.0)));
const named = (v) => v.label === 0 ? ((none) => none())(v) : (one => one("name"))(v);
__console.log(named(__label_1(() => "none", 0)), named(__label_1(name => name, 1)));
const both = (v) => ((one) => one("name"))(v);
__console.log(both(__label_1(() => "none", 0)), both(__label_1(name => name, 1)));
// The current type counts, not the type of the function itself.
const one = (v) => v.label === 0 ? ((d) => "1.0")(v) : (rest => "double")(v);
console.log(one(__label_1(() => 1.0, 0)), one(__label_1(stored, 1)));
// Functions in records and arrays, where the contents decide about another property.
const inRecord = (v) => v.f?.label === 0 ? ((o) => o.f() + "!")(__convert_4(v)) : (o => o.f() + 1.0)(v);
__console.log(inRecord(__convert_5({ x: 1n, f })), inRecord(__convert_6({ x: 1n, f: g })));
const sum = (l) => l.length <= 0 ? ((e) => 0.0)(l) : (([o, ...others]) => o.f() + o.k + sum(others))(l);
const inArray = (v) => v.every(e => e.f.label === 1 && typeof e.k === "number") ? ((l) => sum(l))(v) : (rest => BigInt(rest.length))(v);
console.log(inArray(__convert_7([{ f: g, k: 1.5 }])), inArray(__convert_11([__convert_9({ f: g, k: 1.5 }), __convert_10({ f, k: 1.5 })])), inArray(__convert_15([{ f: g, k: "k" }])), inArray([]));
const namedInRecord = (v) => v.f.label === 0 && typeof v.k === "string" ? ((o) => o.f() + o.k)(v) : (rest => "other")(v);
__console.log(namedInRecord(__convert_17({ f: () => "none", k: "k" })), namedInRecord(__convert_18({ f: name => name, k: "k" })), namedInRecord(__convert_19({ f: () => "none", k: 1.5 })));
// The rest goes to a function whose union has another order.
const reversed = (v) => v === null ? ((n) => "null")(v) : v.f?.label === 1 ? ((o) => o.f() + 1.0)(v) : (o => o.f())(v);
const restInRecord = (v) => v.f?.label === 0 ? ((o) => o.f())(v) : (others => reversed(__convert_20(others)))(__convert_23(v));
__console.log(restInRecord(__convert_26({ f })), restInRecord(__convert_27({ f: g })), restInRecord(__convert_28({ f: h })));
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_1(v) {
    return v.label === 1 ? __label_1(v, 0) : __label_1(v, 1);
}
function __convert_2(v) {
    return v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
function __convert_3(v) {
    return v.label === 1 ? v : __label_1(v, 0);
}
function __convert_4(v) {
    return { f: v.f };
}
function __convert_5(v) {
    return { x: v.x, f: __label_1(v.f, 0) };
}
function __convert_6(v) {
    return { x: v.x, f: __label_1(v.f, 1) };
}
function __convert_7(v) {
    return v.map(__convert_8);
}
function __convert_8(v) {
    return { f: __label_1(v.f, 1), k: v.k };
}
function __convert_9(v) {
    return { f: __label_1(v.f, 0), k: v.k };
}
function __convert_10(v) {
    return { f: __label_1(v.f, 1), k: v.k };
}
function __convert_11(v) {
    return v.map(__convert_12);
}
function __convert_12(v) {
    return v.f?.label === 0 ? __convert_14(v) : __convert_13(v);
}
function __convert_13(v) {
    return { f: __label_1(v.f, 0), k: v.k };
}
function __convert_14(v) {
    return { f: __label_1(v.f, 1), k: v.k };
}
function __convert_15(v) {
    return v.map(__convert_16);
}
function __convert_16(v) {
    return { f: __label_1(v.f, 1), k: v.k };
}
function __convert_17(v) {
    return { f: __label_1(v.f, 0), k: v.k };
}
function __convert_18(v) {
    return { f: __label_1(v.f, 1), k: v.k };
}
function __convert_19(v) {
    return { f: __label_1(v.f, 0), k: v.k };
}
function __convert_20(v) {
    return v.f?.label === 0 ? __convert_22(v) : __convert_21(v);
}
function __convert_21(v) {
    return { f: __label_1(v.f, 0) };
}
function __convert_22(v) {
    return { f: __label_1(v.f, 1) };
}
function __convert_23(v) {
    return v.f?.label === 1 ? __convert_25(v) : __convert_24(v);
}
function __convert_24(v) {
    return { f: __label_1(v.f, 1) };
}
function __convert_25(v) {
    return { f: __label_1(v.f, 0) };
}
function __convert_26(v) {
    return { f: __label_1(v.f, 0) };
}
function __convert_27(v) {
    return { f: __label_1(v.f, 1) };
}
function __convert_28(v) {
    return { f: __label_1(v.f, 2) };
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

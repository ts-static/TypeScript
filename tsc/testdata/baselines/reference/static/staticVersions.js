//// [tests/cases/static/staticVersions.ts] ////

//// [staticVersions.ts]
// A generic function is emitted several times if its behaviour depends on a type argument and contents can't show it.

type F = () => string;
type G = () => double;
const f: F = () => "f";
const g: G = () => 1.5;

// The type of a function.
const show = <T>(v: T): string => match(v, (s: string) => s, (f: () => string) => f(), rest => "other");
console.log(show("s"), show(f), show(g), show(1.5), show({ x: 1 }), show<F | G>(f), show<F | G>(g), show<string | F>(f));

// The inner types of `nest` are records, for which `show` behaves the same.
const nest = <T>(v: T, n: bigint): string => n === 0 ? show(v) : nest({ inner: v }, n - 1);
console.log(nest("s", 0), nest(f, 0), nest(g, 0), nest(f, 1), nest("s", 3));

// Passed at one type.
const map = <T, U>(xs: T[], convert: (v: T) => U): U[] => match(xs, (e: []) => [], ([first, ...rest]: [T, ...T[]]) => [convert(first), ...map(rest, convert)]);
console.log(map([f, f], show), map([g], show), map(["a", "b"], show), map([1.5], show<double>));
const stored: (v: F) => string = show;
console.log(stored(f));

// A type parameter in a handler.
const isT = <T>(v: string | double | null, w: T): string => match(v, (t: T) => "T", rest => "rest");
console.log(isT("s", "s"), isT("s", 1.5), isT(null, "s"), isT<string | null>(null, "s"), isT<{ x: 1 }>("s", { x: 1 }));
const inRecord = <T>(v: { x: string | double }, w: T) => match(v, (o: { x: T }) => o.x, rest => "rest");
console.log(inRecord({ x: "s" }, "t"), inRecord({ x: 1.5 }, "t"), inRecord({ x: 1.5 }, 2.5));
const either = <T, U>(v: T | U, w: T): string => match(v, (t: T) => "T", rest => "U");
console.log(either<string, double>("s", "s"), either<string, double>(1.5, "s"), either<{ x: 1 }, { x: 1; y: 2 }>({ x: 1, y: 2 }, { x: 1 }));

// What is left of a record that mentions T.
const cut = <T>(v: { x: T } | string) => match(v, (o: { x: 1 }) => null, rest => rest);
const uncut: { x: double } | string | null = cut<double>({ x: 1.5 });
console.log(uncut, cut<1 | "a">({ x: 1 }));

// The member that a value belongs to depends on T.
const drop = <T>(v: T | { x: 1; y: 2 }): T | { x: 1 } => v;
const written = (v: { x: 1; y: 2 } | null): { x: 1; y: 2 } | null | { x: 1 } => v;
console.log(drop<string>("s"), drop<string>({ x: 1, y: 2 }), drop<{ x: 1; y: 2 } | null>({ x: 1, y: 2 }), written({ x: 1, y: 2 }));
const dropped = <T>(v: T | { x: 1; y: 2 }, w: T): T | { x: 1 } => v;
console.log(dropped({ x: 1, y: 2 }, 1.5), dropped({ x: 1, y: 2 }, { x: 1, y: 2 }), dropped<{ x: 1 }>({ x: 1, y: 2 }, { x: 1 }));

// Labels of functions that have type T.
const orF = <T>(v: T, b: boolean): T | F => b ? v : f;
const call = (v: F | G): string => match(v, (f: F) => `F ${f()}`, (g: G) => `G ${g()}`);
const flip = (v: G | F): string => match(v, (g: G) => `G ${g()}`, (f: F) => `F ${f()}`);
const textOr = (v: double | F) => match(v, (d: double) => d, f => f());
console.log(textOr(orF(1.5, true)), flip(orF(g, true)), flip(orF(g, false)), call(orF(f, true)));
const pair = <T, U>(v: T, w: U, b: boolean): T | U => b ? v : w;
console.log(call(pair(f, g, true)), call(pair(f, g, false)), pair(1.5, "s", true));

// The function that a constraint describes accepts fewer properties.
const xy: { x: 1; y: 2 } = { x: 1, y: 2 };
const pass = <T extends { f: (v: { x: 1 }) => string }>(v: T): string => v.f(xy);
console.log(pass({ f: (v: { x: 1 }) => "x" }), pass({ f: (v: {}) => show(v) }));

// Local functions.
const outer = <T>(v: T) => {
    const inner = <U>(w: U): string => match(w, (t: T) => "T", (f: F) => `F ${f()}`, rest => "rest");
    return [inner(v), inner("s"), inner(f), inner(g)];
};
console.log(outer("s"), outer(f), outer(1.5));
function declared<T>(v: T): string { return show([v]) + show(v); }
console.log(declared(f), declared("s"));

// Functions of type T that are read from a union.
type Holder<T> = { k: 1; h: T } | { k: 2; h: F };
export const read = <T>(o: Holder<T>): T | F => o.h;
const pattern = <T>({ h }: Holder<T>): T | F => h;
const variable = <T>(o: Holder<T>): T | F => { const { h } = o; return h; };
console.log(call(read<G>({ k: 1, h: g })), call(pattern<G>({ k: 1, h: g })), call(variable<G>({ k: 2, h: f })), match(read({ k: 1, h: "s" }), (s: string) => s, f => f()));

// Other places that refer to a version.
const first = <T>(v: T): string => show(v), used = [first(f), first(1.5)];
const tools = { show: show<F>, first: (v: F): string => first(v) };
function byDefault<T>(v: T, s: string = show(v)): string { return s; }
const shadows = <T>(v: T): string => { const show_1 = "s"; return show(v); };
console.log(used, tools.show(f), tools.first(f), byDefault(f), byDefault(1.5), shadows(f), shadows(1.5));

// `Dog` converts to `Animal`, but not to a type parameter.
type Animal = { name: string };
type Dog = { name: string; bark: string };
const dog: Dog = { name: "d", bark: "w" };
const animal: Animal = { name: "a" };
const pick = <T, U>(t: T, u: U, b: boolean): T | U => b ? t : u;
const picked: Dog | Animal = pick<Animal, Dog>(animal, dog, false);
const swap = <T, U>(v: T | U): T | U => v;
console.log(picked, swap<Animal, Dog>(dog));

export {};


//// [staticVersions.js]
// A generic function is emitted several times if its behaviour depends on a type argument and contents can't show it.
import { console as __console } from "./ts-static-runtime.mjs";
const f = () => "f";
const g = () => 1.5;
// The type of a function.
const show = (v) => ((s) => s)(v);
const show_2 = (v) => ((f) => f())(v);
const show_3 = (v) => (rest => "other")(v);
const show_4 = (v) => v.label === 0 ? ((f) => f())(v) : (rest => "other")(v);
const show_5 = (v) => typeof v === "string" ? ((s) => s)(v) : ((f) => f())(v);
__console.log(show("s"), show_2(f), show_3(g), show_3(1.5), show_3({ x: 1n }), show_4(__label_1(f, 0)), show_4(__label_1(g, 1)), show_5(f));
// The inner types of `nest` are records, for which `show` behaves the same.
const nest = (v, n) => n === 0n ? show(v) : nest_1({ inner: v }, n - 1n);
const nest_1 = (v, n) => n === 0n ? show_3(v) : nest_1({ inner: v }, n - 1n);
const nest_2 = (v, n) => n === 0n ? show_2(v) : nest_1({ inner: v }, n - 1n);
__console.log(nest("s", 0n), nest_2(f, 0n), nest_1(g, 0n), nest_2(f, 1n), nest("s", 3n));
// Passed at one type.
const map = (xs, convert) => xs.length <= 0 ? ((e) => [])(xs) : (([first, ...rest]) => [convert(first), ...map(rest, convert)])(xs);
console.log(map([f, f], show_2), map([g], show_3), map(["a", "b"], show), map([1.5], show_3));
const stored = show_2;
console.log(stored(f));
// A type parameter in a handler.
const isT = (v, w) => typeof v === "string" ? ((t) => "T")(v) : (rest => "rest")(v);
const isT_1 = (v, w) => typeof v === "number" ? ((t) => "T")(v) : (rest => "rest")(v);
const isT_2 = (v, w) => v === null || typeof v === "string" ? ((t) => "T")(v) : (rest => "rest")(v);
const isT_3 = (v, w) => (rest => "rest")(v);
__console.log(isT("s", "s"), isT_1("s", 1.5), isT(null, "s"), isT_2(null, "s"), isT_3("s", { x: 1n }));
const inRecord = (v, w) => v.x === "t" ? ((o) => o.x)(v) : (rest => "rest")(v);
const inRecord_1 = (v, w) => v.x === 2.5 ? ((o) => o.x)(v) : (rest => "rest")(v);
console.log(inRecord({ x: "s" }, "t"), inRecord({ x: 1.5 }, "t"), inRecord_1({ x: 1.5 }, 2.5));
const either = (v, w) => typeof v === "string" ? ((t) => "T")(v) : (rest => "U")(v);
const either_1 = (v, w) => ((t) => "T")(__convert_1(v));
__console.log(either("s", "s"), either(1.5, "s"), either_1(__convert_3({ x: 1n, y: 2n }), { x: 1n }));
// What is left of a record that mentions T.
const cut = (v) => typeof v === "object" && v.x === 1n ? ((o) => null)(v) : (rest => rest)(v);
const uncut = cut({ x: 1.5 });
__console.log(uncut, cut({ x: 1n }));
// The member that a value belongs to depends on T.
const drop = (v) => __convert_4(v);
const drop_1 = (v) => v;
const written = (v) => v;
__console.log(drop("s"), drop({ x: 1n, y: 2n }), drop_1({ x: 1n, y: 2n }), written({ x: 1n, y: 2n }));
const dropped = (v, w) => __convert_6(v);
const dropped_1 = (v, w) => v;
const dropped_2 = (v, w) => __convert_8(v);
console.log(dropped({ x: 1n, y: 2n }, 1.5), dropped_1({ x: 1n, y: 2n }, { x: 1n, y: 2n }), dropped_2(__convert_9({ x: 1n, y: 2n }), { x: 1n }));
// Labels of functions that have type T.
const orF = (v, b) => b ? v : f;
const orF_1 = (v, b) => b ? __label_1(v, 0) : __label_1(f, 1);
const call = (v) => v.label === 0 ? ((f) => `F ${f()}`)(v) : ((g) => `G ${g()}`)(v);
const flip = (v) => v.label === 0 ? ((g) => `G ${g()}`)(v) : ((f) => `F ${f()}`)(v);
const textOr = (v) => typeof v === "number" ? ((d) => d)(v) : (f => f())(v);
__console.log(textOr(orF(1.5, true)), flip(orF_1(g, true)), flip(orF_1(g, false)), call(__label_1(orF(f, true), 0)));
const pair = (v, w, b) => b ? v : w;
const pair_1 = (v, w, b) => b ? __label_1(v, 0) : __label_1(w, 1);
__console.log(call(pair_1(f, g, true)), call(pair_1(f, g, false)), pair(1.5, "s", true));
// The function that a constraint describes accepts fewer properties.
const xy = { x: 1n, y: 2n };
const pass = (v) => v.f(__convert_10(xy));
const pass_1 = (v) => v.f(__convert_11(__convert_10(xy)));
__console.log(pass({ f: (v) => "x" }), pass_1({ f: (v) => show_3(v) }));
// Local functions.
const outer = (v) => {
    const inner = (w) => ((t) => "T")(w);
    const inner_1 = (w) => ((f) => `F ${f()}`)(w);
    const inner_2 = (w) => (rest => "rest")(w);
    return [inner(v), inner("s"), inner_1(f), inner_2(g)];
};
const outer_1 = (v) => {
    const inner = (w) => ((t) => "T")(w);
    const inner_3 = (w) => (rest => "rest")(w);
    return [inner(v), inner_3("s"), inner(f), inner_3(g)];
};
const outer_2 = (v) => {
    const inner = (w) => ((t) => "T")(w);
    const inner_4 = (w) => (rest => "rest")(w);
    const inner_5 = (w) => ((f) => `F ${f()}`)(w);
    return [inner(v), inner_4("s"), inner_5(f), inner_4(g)];
};
console.log(outer("s"), outer_1(f), outer_2(1.5));
function declared(v) { return show_3([v]) + show_2(v); }
function declared_1(v) { return show_3([v]) + show(v); }
__console.log(declared(f), declared_1("s"));
export const read = (o) => o.h;
const read_1 = (o) => __convert_12(o).h;
const pattern = ({ h }) => h;
const pattern_1 = (p_1) => {
    const { h } = __convert_15(p_1);
    return h;
};
const variable = (o) => { const { h } = o; return h; };
const variable_1 = (o) => { const { h } = __convert_18(o); return h; };
__console.log(call(__convert_21(read_1({ k: 1n, h: g }))), call(__convert_21(pattern_1({ k: 1n, h: g }))), call(__convert_21(variable_1({ k: 2n, h: f }))), (v_1 => typeof v_1 === "string" ? ((s) => s)(v_1) : (f => f())(v_1))(read({ k: 1n, h: "s" })));
const first_1 = (v) => show_3(v);
// Other places that refer to a version.
const first = (v) => show_2(v), used = [first(f), first_1(1.5)];
const tools = { show: show_2, first: (v) => first(v) };
function byDefault(v, s = show_2(v)) { return s; }
function byDefault_1(v, s = show_3(v)) { return s; }
const shadows = (v) => { const show_1 = "s"; return show_2(v); };
const shadows_1 = (v) => { const show_1 = "s"; return show_3(v); };
console.log(used, tools.show(f), tools.first(f), byDefault(f), byDefault_1(1.5), shadows(f), shadows_1(1.5));
const dog = { name: "d", bark: "w" };
const animal = { name: "a" };
const pick = (t, u, b) => b ? t : u;
const picked = pick(animal, dog, false);
const swap = (v) => v;
console.log(picked, swap(__convert_22(dog)));
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_1(v) {
    return Object.hasOwn(v, "y") ? __convert_2(v) : v;
}
function __convert_2(v) {
    return { x: v.x };
}
function __convert_3(v) {
    return { x: v.x };
}
function __convert_4(v) {
    return typeof v === "object" ? __convert_5(v) : v;
}
function __convert_5(v) {
    return { x: v.x };
}
function __convert_6(v) {
    return typeof v === "object" ? __convert_7(v) : v;
}
function __convert_7(v) {
    return { x: v.x };
}
function __convert_8(v) {
    return { x: v.x };
}
function __convert_9(v) {
    return { x: v.x };
}
function __convert_10(v) {
    return { x: v.x };
}
function __convert_11(v) {
    return {};
}
function __convert_12(v) {
    return v.k === 1n ? __convert_14(v) : __convert_13(v);
}
function __convert_13(v) {
    return { h: __label_1(v.h, 1) };
}
function __convert_14(v) {
    return { h: __label_1(v.h, 0) };
}
function __convert_15(v) {
    return v.k === 1n ? __convert_17(v) : __convert_16(v);
}
function __convert_16(v) {
    return { h: __label_1(v.h, 1) };
}
function __convert_17(v) {
    return { h: __label_1(v.h, 0) };
}
function __convert_18(v) {
    return v.k === 1n ? __convert_20(v) : __convert_19(v);
}
function __convert_19(v) {
    return { h: __label_1(v.h, 1) };
}
function __convert_20(v) {
    return { h: __label_1(v.h, 0) };
}
function __convert_21(v) {
    return v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
function __convert_22(v) {
    return { name: v.name };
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

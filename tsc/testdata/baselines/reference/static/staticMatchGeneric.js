//// [tests/cases/static/staticMatchGeneric.ts] ////

//// [staticMatchGeneric.ts]
// In generic code, the contents of a value decide, in the same way for every T.

const primitive = <T>(v: T): string => match(v, (s: string) => "string " + s, (d: double) => "double", (n: null) => "null", rest => "other");
console.log(primitive("a"), primitive(1.5), primitive(null), primitive(3), primitive(true), primitive([]), primitive(undefined));
const literals = <T>(v: T) => match(v, (s: "a" | 1 | true) => "literal", rest => "other");
console.log(literals("a"), literals(1), literals(true), literals("b"), literals(1.0), literals(false));

// A literal is converted where it is written, if the constraint asks for it.
const isDouble = <T extends double | string>(v: T): boolean => match(v, (d: double) => true, rest => false);
console.log(isDouble(3), isDouble(3.0), isDouble("s"));

// The values that are left.
const known = <T>(v: T) => match(v, (n: null) => "none", rest => rest);
const x: "none" | { x: double } = known<{ x: double } | null>({ x: 1.0 });
console.log(x, known<{ x: double } | null>(null));
const same = <T>(v: T): T => match(v, (s: string) => v, rest => rest);
const covered = <T extends double | string>(v: T): string => match(v, (s: string) => s, (d: double) => "double");
const together = <T extends double | string>(v: T): string => match(v, (s: double | string) => "both");
const twice = <T>(v: T): T => match(v, (s: string) => v, (n: null) => v, rest => rest);
const asDouble = <T extends double | string>(v: T): double => match(v, (s: string) => 0.0, rest => rest / 2);
console.log(same("s"), same(1.5), covered("s"), covered(3), together("s"), twice(null), twice([1]), asDouble(3), asDouble("s"));
const written = <T>(v: Unmatched<T, null>): T => v;
const passed = <T>(v: T) => match(v, (n: null) => "null", rest => written<T>(rest));
console.log(passed(null), passed("s"));

// Records and arrays receive only what the handler declares, in depth.
const record = <T>(v: T) => match(v, (o: { x: string; in?: { y: double } }) => o, rest => "other");
console.log(record({ x: "x", z: 1 }), record({ x: "x", in: { y: 1.5, z: 1 } }), record({ x: "x", in: { y: "y" } }), record({ x: 1 }), record([]), record(null));
const list = <T>(v: T) => match(v, (l: { x: string }[]) => l, (l: [double, ...string[]]) => l, rest => "other");
console.log(list([{ x: "x", y: 1 }]), list([]), list([1.5]), list([1.5, "s"]), list({ x: "x" }));
const dictionary = <T>(v: T) => match(v, (d: { [key: string]: double }) => d, rest => "other");
console.log(dictionary({ a: 1.5, b: 2.5 }), dictionary({ a: 1.5, b: "b" }), dictionary({}), dictionary([]));
const choice = <T>(v: T) => match(v, (o: { a: string } | { b: string } | string) => o, rest => "other");
console.log(choice({ b: "b", c: 1 }), choice({ a: "a", b: "b" }), choice("s"), choice({ c: 1 }));
type Tree = { value: double; children?: Tree[] };
const tree = <T>(v: T) => match(v, (t: Tree) => t, rest => "other");
console.log(tree({ value: 1.0, children: [{ value: 2.0, name: "dropped" }] }), tree({ value: 1.0, children: [{ value: "s" }] }));

// A value can have properties that its constraint doesn't declare.
const undeclared = <T extends { x: 1 }>(v: T) => match(v, (o: { x: 1; y: string }) => o, (o: { x: 1; z?: string }) => o, rest => "other");
console.log(undeclared({ x: 1, y: "y", w: 1 }), undeclared({ x: 1 }), undeclared({ x: 1, z: 1 }), undeclared({ x: 1, z: "z" }));
const all = <T extends { x: 1 }>(v: T) => match(v, (o: { x: 1 }) => o);
console.log(all({ x: 1, y: 1 }));
const anything = <T extends {}>(v: T) => match(v, (s: string) => "string", rest => "other");
console.log(anything("s"), anything({}));

// So a value can fit several members of the constraint, and becomes the first one that it fits.
const several = <T extends { x: string } | { y: double }>(v: T) => match(v, (o: { x: string } | { y: double }) => o);
console.log(several({ x: "x", z: 1 }), several({ y: 1.5, x: 1 }), several({ y: 1.5, x: "x" }));
const joined = <T extends { x: string } | { y: double }>(v: T) => match(v, (o: { x?: string; y?: double }) => o, rest => "other");
console.log(joined({ y: 1.5, x: 1 }), joined({ y: 1.5, z: 1 }), joined({ y: 1.5, x: "x" }));

// Only a part of the value has type T.
const beside = <T>(v: { a: T; k: string | double }) => match(v, (o: { k: string }) => o.k, rest => rest.k / 2);
console.log(beside({ a: 1, k: "k" }), beside({ a: "a", k: 3.0 }));
const inside = <T>(v: { x: T } | { x: string; y: string }) => match(v, (o: { x: string }) => o, rest => "other");
console.log(inside({ x: "x" }), inside({ x: 1 }), inside<double>({ x: "x", y: "y" }));
const part = <T>(v: { x: T }): { x: T } => match(v, (o: { x: string }) => v, rest => rest);
console.log(part({ x: "x" }), part({ x: 1 }));
const empty = <T>(v: T[]): T | "empty" => match(v, (e: []) => "empty", ([first]: [T, ...T[]]) => first);
console.log(empty([]), empty([1.5, 2.5]));
const strings = <T>(v: T[]) => match(v, (l: string[]) => "strings", rest => "other");
console.log(strings(["a"]), strings<double | string>(["a", 1.5]), strings([]));
const orT = <T>(v: T | string) => match(v, (s: string) => "string", rest => rest);
console.log(orT("s"), orT(1.5));
const missing = <T>(v: { x: T } | { y: T }) => match(v, (o: { x: string | undefined }) => "x", rest => "other");
console.log(missing({ x: undefined }), missing({ y: 1 }), missing<undefined>({ y: undefined }));

// In the default value of a parameter.
const withDefault = <T extends double | string | boolean | undefined>(v: T, result: boolean = match(v, (d: double) => true, rest => false)): boolean => result;
console.log(withDefault(1.5), withDefault("s"));

// `Unmatched` leaves out members if that changes no labels. In `Same`, the function without `null` has the same label.
type F = () => string;
type G = () => double;
type H = () => boolean;
type Same = F | G | null;
const call = (v: F | G) => match(v, (f: F) => f(), g => g() + 1.0);
const callKnown = (v: Same) => match(known<Same>(v), (s: "none") => s, rest => call(rest));
console.log(callKnown(() => "f"), callKnown(() => 1.5), callKnown(null));
type Changed = { k: "a"; f: F } | { k: string; f: G } | { k: string; f: H };
const cut = <T>(v: T) => match(v, (o: { k: "a" }) => "a", rest => rest);
const callChanged = (v: Changed): string => match(cut<Changed>(v), (s: "a") => s,
    (o: { k: "a"; f: F }) => "F", (o: { f: G }) => `G ${o.f()}`, (o: { f: H }) => `H ${o.f()}`);
console.log(callChanged({ k: "a", f: () => "f" }), callChanged({ k: "b", f: () => 1.5 }), callChanged({ k: "b", f: () => true }));

export {};


//// [staticMatchGeneric.js]
// In generic code, the contents of a value decide, in the same way for every T.
import { Class as __Class, console as __console } from "./ts-static-runtime.mjs";
const primitive = (v) => typeof v === "string" ? ((s) => "string " + s)(v) : typeof v === "number" ? ((d) => "double")(v) : v === null ? ((n) => "null")(v) : (rest => "other")(v);
__console.log(primitive("a"), primitive(1.5), primitive(null), primitive(3n), primitive(true), primitive([]), primitive(undefined));
const literals = (v) => v === true || v === "a" || v === 1n ? ((s) => "literal")(v) : (rest => "other")(v);
console.log(literals("a"), literals(1n), literals(true), literals("b"), literals(1.0), literals(false));
// A literal is converted where it is written, if the constraint asks for it.
const isDouble = (v) => typeof v === "number" ? ((d) => true)(v) : (rest => false)(v);
console.log(isDouble(3), isDouble(3.0), isDouble("s"));
// The values that are left.
const known = (v) => v === null ? ((n) => "none")(v) : (rest => rest)(v);
const x = known({ x: 1.0 });
console.log(x, known(null));
const same = (v) => typeof v === "string" ? ((s) => v)(v) : (rest => rest)(v);
const covered = (v) => typeof v === "string" ? ((s) => s)(v) : ((d) => "double")(v);
const together = (v) => ((s) => "both")(v);
const twice = (v) => typeof v === "string" ? ((s) => v)(v) : v === null ? ((n) => v)(v) : (rest => rest)(v);
const asDouble = (v) => typeof v === "string" ? ((s) => 0.0)(v) : (rest => rest / 2)(v);
console.log(same("s"), same(1.5), covered("s"), covered(3), together("s"), twice(null), twice([1n]), asDouble(3), asDouble("s"));
const written = (v) => v;
const passed = (v) => v === null ? ((n) => "null")(v) : (rest => written(rest))(v);
console.log(passed(null), passed("s"));
// Records and arrays receive only what the handler declares, in depth.
const record = (v) => typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof __Class) && typeof v.x === "string" && (v.in === void 0 || (typeof v.in === "object" && v.in !== null && !Array.isArray(v.in) && !(v.in instanceof __Class) && typeof v.in.y === "number")) ? ((o) => o)(__convert_1(v)) : (rest => "other")(v);
console.log(record({ x: "x", z: 1n }), record({ x: "x", in: { y: 1.5, z: 1n } }), record({ x: "x", in: { y: "y" } }), record({ x: 1n }), record([]), record(null));
const list = (v) => Array.isArray(v) && v.every(e => typeof e === "object" && e !== null && !Array.isArray(e) && !(e instanceof __Class) && typeof e.x === "string") ? ((l) => l)(__convert_3(v)) : Array.isArray(v) && v.length > 0 && typeof v["0"] === "number" && v.slice(1).every(e => typeof e === "string") ? ((l) => l)(v) : (rest => "other")(v);
console.log(list([{ x: "x", y: 1n }]), list([]), list([1.5]), list([1.5, "s"]), list({ x: "x" }));
const dictionary = (v) => typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof __Class) && Object.entries(v).every(([k, e]) => e === void 0 || typeof e === "number") ? ((d) => d)(__convert_5(v)) : (rest => "other")(v);
console.log(dictionary({ a: 1.5, b: 2.5 }), dictionary({ a: 1.5, b: "b" }), dictionary({}), dictionary([]));
const choice = (v) => typeof v === "string" || (typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof __Class) && typeof v.a === "string") || (typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof __Class) && typeof v.b === "string") ? ((o) => o)(__convert_6(v)) : (rest => "other")(v);
__console.log(choice({ b: "b", c: 1n }), choice({ a: "a", b: "b" }), choice("s"), choice({ c: 1n }));
const tree = (v) => __fits_1(v) ? ((t) => t)(__convert_9(v)) : (rest => "other")(v);
console.log(tree({ value: 1.0, children: [{ value: 2.0, name: "dropped" }] }), tree({ value: 1.0, children: [{ value: "s" }] }));
// A value can have properties that its constraint doesn't declare.
const undeclared = (v) => typeof v.y === "string" ? ((o) => o)(__convert_11(v)) : v.z === void 0 || typeof v.z === "string" ? ((o) => o)(__convert_12(v)) : (rest => "other")(v);
console.log(undeclared({ x: 1n, y: "y", w: 1n }), undeclared({ x: 1n }), undeclared({ x: 1n, z: 1n }), undeclared({ x: 1n, z: "z" }));
const all = (v) => ((o) => o)(__convert_13(v));
console.log(all({ x: 1n, y: 1n }));
const anything = (v) => typeof v === "string" ? ((s) => "string")(v) : (rest => "other")(v);
console.log(anything("s"), anything({}));
// So a value can fit several members of the constraint, and becomes the first one that it fits.
const several = (v) => ((o) => o)(__convert_14(v));
console.log(several({ x: "x", z: 1n }), several({ y: 1.5, x: 1n }), several({ y: 1.5, x: "x" }));
const joined = (v) => (v.x === void 0 || typeof v.x === "string") && (v.y === void 0 || typeof v.y === "number") ? ((o) => o)(__convert_17(v)) : (rest => "other")(v);
console.log(joined({ y: 1.5, x: 1n }), joined({ y: 1.5, z: 1n }), joined({ y: 1.5, x: "x" }));
// Only a part of the value has type T.
const beside = (v) => typeof v.k === "string" ? ((o) => o.k)(__convert_18(v)) : (rest => rest.k / 2)(v);
__console.log(beside({ a: 1n, k: "k" }), beside({ a: "a", k: 3.0 }));
const inside = (v) => typeof v.x === "string" ? ((o) => o)(__convert_19(v)) : (rest => "other")(v);
console.log(inside({ x: "x" }), inside({ x: 1n }), inside({ x: "x", y: "y" }));
const part = (v) => typeof v.x === "string" ? ((o) => v)(v) : (rest => rest)(v);
console.log(part({ x: "x" }), part({ x: 1n }));
const empty = (v) => v.length <= 0 ? ((e) => "empty")(v) : (([first]) => first)(v);
console.log(empty([]), empty([1.5, 2.5]));
const strings = (v) => v.every(e => typeof e === "string") ? ((l) => "strings")(v) : (rest => "other")(v);
console.log(strings(["a"]), strings(["a", 1.5]), strings([]));
const orT = (v) => typeof v === "string" ? ((s) => "string")(v) : (rest => rest)(v);
console.log(orT("s"), orT(1.5));
const missing = (v) => Object.hasOwn(v, "x") && (v.x === void 0 || typeof v.x === "string") ? ((o) => "x")(v) : (rest => "other")(v);
console.log(missing({ x: undefined }), missing({ y: 1n }), missing({ y: undefined }));
// In the default value of a parameter.
const withDefault = (v, result = typeof v === "number" ? ((d) => true)(v) : (rest => false)(v)) => result;
console.log(withDefault(1.5), withDefault("s"));
const call = (v) => v.label === 0 ? ((f) => f())(v) : (g => g() + 1.0)(v);
const callKnown = (v) => (v_1 => typeof v_1 === "string" ? ((s) => s)(v_1) : (rest => call(rest))(v_1))(known(v));
__console.log(callKnown(__label_1(() => "f", 0)), callKnown(__label_1(() => 1.5, 1)), callKnown(null));
const cut = (v) => typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof __Class) && v.k === "a" ? ((o) => "a")(__convert_21(v)) : (rest => rest)(v);
const callChanged = (v) => (v_2 => typeof v_2 === "string" ? ((s) => s)(v_2) : v_2.k === "a" && v_2.f?.label === 0 ? ((o) => "F")(v_2) : v_2.f?.label === 1 ? ((o) => `G ${o.f()}`)(__convert_22(v_2)) : ((o) => `H ${o.f()}`)(__convert_23(v_2)))(cut(v));
__console.log(callChanged(__convert_24({ k: "a", f: () => "f" })), callChanged(__convert_25({ k: "b", f: () => 1.5 })), callChanged(__convert_26({ k: "b", f: () => true })));
function __convert_1(v) {
    return { x: v.x, ...(Object.hasOwn(v, "in") && v.in !== void 0 && { in: __convert_2(v.in) }) };
}
function __convert_2(v) {
    return { y: v.y };
}
function __convert_3(v) {
    return v.map(__convert_4);
}
function __convert_4(v) {
    return { x: v.x };
}
function __convert_5(v) {
    return Object.fromEntries(Object.entries(v).filter(([k, e]) => e !== void 0).map(([k, e]) => [k, e]));
}
function __convert_6(v) {
    return typeof v === "string" ? v : typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof __Class) && typeof v.a === "string" ? __convert_8(v) : __convert_7(v);
}
function __convert_7(v) {
    return { b: v.b };
}
function __convert_8(v) {
    return { a: v.a };
}
function __convert_9(v) {
    return { value: v.value, ...(Object.hasOwn(v, "children") && v.children !== void 0 && { children: __convert_10(v.children) }) };
}
function __convert_10(v) {
    return v.map(__convert_9);
}
function __fits_1(v) {
    return typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof __Class) && typeof v.value === "number" && (v.children === void 0 || (Array.isArray(v.children) && v.children.every(e => __fits_1(e))));
}
function __convert_11(v) {
    return { x: v.x, y: v.y };
}
function __convert_12(v) {
    return { x: v.x, ...(Object.hasOwn(v, "z") && v.z !== void 0 && { z: v.z }) };
}
function __convert_13(v) {
    return { x: v.x };
}
function __convert_14(v) {
    return typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof __Class) && typeof v.x === "string" ? __convert_16(v) : __convert_15(v);
}
function __convert_15(v) {
    return { y: v.y };
}
function __convert_16(v) {
    return { x: v.x };
}
function __convert_17(v) {
    return { ...(Object.hasOwn(v, "x") && v.x !== void 0 && { x: v.x }), ...(Object.hasOwn(v, "y") && v.y !== void 0 && { y: v.y }) };
}
function __convert_18(v) {
    return { k: v.k };
}
function __convert_19(v) {
    return Object.hasOwn(v, "y") ? __convert_20(v) : v;
}
function __convert_20(v) {
    return { x: v.x };
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_21(v) {
    return { k: v.k };
}
function __convert_22(v) {
    return { f: v.f };
}
function __convert_23(v) {
    return { f: v.f };
}
function __convert_24(v) {
    return { k: v.k, f: __label_1(v.f, 0) };
}
function __convert_25(v) {
    return { k: v.k, f: __label_1(v.f, 1) };
}
function __convert_26(v) {
    return { k: v.k, f: __label_1(v.f, 2) };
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

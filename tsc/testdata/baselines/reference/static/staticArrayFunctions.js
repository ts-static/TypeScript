//// [tests/cases/static/staticArrayFunctions.ts] ////

//// [staticArrayFunctions.ts]
// A callback sees only the arguments that its type mentions, although JavaScript also passes the index and the array.


export {};

const xs: double[] = [1.5, 2.5, 3.5];
const names = ["a", "b", "c"];

// Calls
console.log(xs.map(x => x * 2.0), names.map(n => n.toUpperCase()), xs.map(_ => ({ x: 1 })));
console.log(xs.filter(x => x > 2.0), xs.filter(_ => false), names.filter(n => n !== "b"));
console.log(names.join(", "), names.join(""), ["a"].join("-"), [].join("-"));
const none: string[] = [];
console.log(none.map(n => n), none.filter(_ => true), none.join("-") === "");
console.log(xs.map((x): double | string => x > 2.0 ? x : "small"));
console.log(xs.map((_): void => {}).map(nothing => match(nothing, (u: undefined) => u)));
console.log(xs.map(x => [x]).map(([x]) => x));

// Tuples and literals
const pair: [double, string] = [1.5, "a"];
console.log(pair.map(v => match(v, (d: double) => "double", (s: string) => "string")), pair.filter(v => v !== "a"));
const sizes: ("small" | "large")[] = ["small", "large"];
console.log(sizes.join("+"), (["a", "b"] as const).join("+"));

// Further parameters of a callback are never passed.
const optional = (v: double, s?: string): string => match(s, (_: undefined) => "none", (s: string) => "wrong " + s);
const withDefault = (v: double, s: string = "default"): string => s;
const rest = (...values: double[]): bigint => values.length;
const destructured = (...[v, s = "default"]: [double, string?]): string => s;
console.log(xs.map(optional), xs.map(withDefault), xs.map(rest), xs.map(destructured));
console.log(xs.filter((v, s: string = "default") => s === "default"));
const converted: (v: double) => string = optional;
console.log(xs.map(converted));
const genericRest = <A extends readonly double[]>(...values: A): A => values;
console.log(xs.map(genericRest), xs.map(genericRest<[double]>));
const byConstraint = <F extends (v: double) => string>(f: F): string[] => xs.map(f);
console.log(byConstraint(optional), byConstraint(withDefault));

// Results and arguments have exactly the properties of their types.
const points = [{ x: 1.5, y: "a" }, { x: 2.5, y: "b" }];
const getX = (p: { x: double }) => p;
console.log(points.map(getX), points.map<{ y: string }>(p => p));
console.log(points.filter((p: { x: double }) => p.x > 2.0));

// Generic code
const mapAll = <T, R>(values: T[], f: (v: T) => R): R[] => values.map(f);
const identity = <T,>(v: T): T => v;
console.log(mapAll(xs, x => `${x}`), mapAll(points, getX), xs.map(identity));
const present = <T,>(values: (T | undefined)[]): (T | undefined)[] => values.filter(v => v !== undefined);
console.log(present(["a", undefined, "b"]));
const joined = <T extends string>(values: T[]): string => values.join("/");
console.log(joined(sizes));

// Functions in the result have labels.
const functions = xs.map((x): (() => string) | (() => double) => match(x > 2.0, (_: true) => () => x, (_: false) => () => "small"));
console.log(functions.map(f => match(f, (f: () => string) => "string " + f(), (f: () => double) => `double ${f()}`)));

// Reading a method binds it, also if it is generic.
const { map, filter: { }, filter } = xs;
console.log(map(x => x * 2.0), map(x => `${x}`), filter(x => x > 2.0));
console.log(map(optional), map(genericRest));
const read = xs.map;
const stored: <R>(f: (value: double) => R) => R[] = read;
const special: (f: (value: double) => string) => string[] = xs.map;
console.log(read(x => x), stored(x => [x]), special(optional));
const all = { map: names.map, filter: names.filter };
console.log(all.map(n => n + "!"), all.filter(n => n === "a"));
const maybe = (values?: string[]) => values?.map(n => n.toUpperCase());
console.log(maybe(names), maybe());

// A function in a record isn't a method.
type Filters = double[] | { filter: (f: (v: double) => boolean) => double[] };
const callFilter = (v: Filters) => v.filter(x => x > 2.0);
const readFilter = ({ filter }: Filters) => filter(x => x > 2.0);
const record = { filter: (f: (v: double) => boolean) => f(5.5) ? [5.5] : [] };
console.log(callFilter(xs), callFilter(record), readFilter(xs), readFilter(record));

// The function of the record declares fewer properties than the array has, and each callback sees only `x`.
type Point = { x: double; y: string };
type Taking = Point[] | { filter: (f: (v: { x: double }) => boolean) => Point[] };
const taking = (v: Taking) => v.filter((p: { x: double }) => { console.log(p); return p.x > 2.0; });
console.log(taking(points), taking({ filter: (f: (v: { x: double }) => boolean) => f({ x: 3.5 }) ? points : [] }));

// A callback for a union of arrays accepts the elements of each, and converts them to the type that it declares.
const lengths = (v: string[] | double[]) => v.map(e => match(e, (text: string) => text.length, _ => 0));
console.log(lengths(["a", "bc"]), lengths([1.5]));
type Sized = { x: double; size: double };
const either = (b: boolean, sized: Sized[]) => (b ? points : sized);
console.log(either(true, []).map(v => v), either(false, [{ x: 1.5, size: 2.5 }]).map(v => v));
console.log(either(false, [{ x: 1.5, size: 2.5 }]).map((v: { x: double }) => v), either(true, []).filter(({ x }) => x > 2.0));
const orNone = (names?: string[]) => (names ?? []).map(n => n + "!");
console.log(orNone(names), orNone());


//// [staticArrayFunctions.js]
// A callback sees only the arguments that its type mentions, although JavaScript also passes the index and the array.
import { console as __console } from "./ts-static-runtime.mjs";
const xs = [1.5, 2.5, 3.5];
const names = ["a", "b", "c"];
// Calls
console.log(xs.map(x => x * 2.0), names.map(n => n.toUpperCase()), xs.map(_ => ({ x: 1n })));
console.log(xs.filter(x => x > 2.0), xs.filter(_ => false), names.filter(n => n !== "b"));
__console.log(names.join(", "), names.join(""), ["a"].join("-"), [].join("-"));
const none = [];
console.log(none.map(n => n), none.filter(_ => true), none.join("-") === "");
console.log(xs.map((x) => x > 2.0 ? x : "small"));
console.log(xs.map((_) => { }).map(nothing => ((u) => u)(nothing)));
console.log(xs.map(x => [x]).map(([x]) => x));
// Tuples and literals
const pair = [1.5, "a"];
console.log(pair.map(v => typeof v === "number" ? ((d) => "double")(v) : ((s) => "string")(v)), pair.filter(v => v !== "a"));
const sizes = ["small", "large"];
__console.log(sizes.join("+"), ["a", "b"].join("+"));
// Further parameters of a callback are never passed.
const optional = (v, s) => s === void 0 ? ((_) => "none")(s) : ((s) => "wrong " + s)(s);
const withDefault = (v, s = "default") => s;
const rest = (...values) => BigInt(values.length);
const destructured = (...[v, s = "default"]) => s;
console.log(xs.map(__convert_1(optional)), xs.map(__convert_2(withDefault)), xs.map(__convert_3(rest)), xs.map(__convert_4(destructured)));
console.log(xs.filter(__convert_5((v, s = "default") => s === "default")));
const converted = __convert_6(optional);
console.log(xs.map(converted));
const genericRest = (...values) => values;
console.log(xs.map(__convert_7(genericRest)), xs.map(__convert_8(genericRest)));
const byConstraint = (f) => xs.map(__convert_9(f));
console.log(byConstraint(optional), byConstraint(withDefault));
// Results and arguments have exactly the properties of their types.
const points = [{ x: 1.5, y: "a" }, { x: 2.5, y: "b" }];
const getX = (p) => p;
console.log(points.map(__convert_10(getX)), points.map(__convert_12(p => p)));
console.log(points.filter(__convert_14((p) => p.x > 2.0)));
// Generic code
const mapAll = (values, f) => values.map(f);
const identity = (v) => v;
console.log(mapAll(xs, x => `${x}`), mapAll(points, __convert_16(getX)), xs.map(identity));
const present = (values) => values.filter(v => v !== undefined);
console.log(present(["a", undefined, "b"]));
const joined = (values) => values.join("/");
console.log(joined(sizes));
// Functions in the result have labels.
const functions = xs.map((x) => __convert_17((v_1 => v_1 === true ? __label_1(((_) => () => x)(v_1), 0) : __label_1(((_) => () => "small")(v_1), 1))(x > 2.0)));
console.log(functions.map(f => f.label === 0 ? ((f) => "string " + f())(f) : ((f) => `double ${f()}`)(f)));
// Reading a method binds it, also if it is generic.
const { map, filter: {}, filter } = __convert_18(xs);
console.log(map(x => x * 2.0), map(x => `${x}`), filter(x => x > 2.0));
console.log(map(__convert_1(optional)), map(__convert_7(genericRest)));
const read = __bind_1(xs, "map");
const stored = read;
const special = __bind_1(xs, "map");
console.log(read(x => x), stored(x => [x]), special(__convert_19(optional)));
const all = { map: __bind_1(names, "map"), filter: __bind_1(names, "filter") };
console.log(all.map(n => n + "!"), all.filter(n => n === "a"));
const maybe = (values) => values?.map(n => n.toUpperCase());
console.log(maybe(names), maybe());
const callFilter = (v) => v.filter(x => x > 2.0);
const readFilter = (p_1) => {
    const { filter } = __convert_20(p_1);
    return filter(x => x > 2.0);
};
const record = { filter: (f) => f(5.5) ? [5.5] : [] };
console.log(callFilter(xs), callFilter(record), readFilter(xs), readFilter(record));
const taking = (v) => __convert_22(v).filter(__convert_25((p) => { console.log(p); return p.x > 2.0; }));
console.log(taking(points), taking({ filter: (f) => f({ x: 3.5 }) ? points : [] }));
// A callback for a union of arrays accepts the elements of each, and converts them to the type that it declares.
const lengths = (v) => v.map(e => typeof e === "string" ? ((text) => BigInt(text.length))(e) : (_ => 0n)(e));
console.log(lengths(["a", "bc"]), lengths([1.5]));
const either = (b, sized) => (b ? points : sized);
console.log(either(true, []).map(v => v), either(false, [{ x: 1.5, size: 2.5 }]).map(v => v));
console.log(either(false, [{ x: 1.5, size: 2.5 }]).map(__convert_27((v) => v)), either(true, []).filter(({ x }) => x > 2.0));
const orNone = (names) => (names ?? []).map(n => n + "!");
console.log(orNone(names), orNone());
function __convert_1(f) {
    return a1 => f(a1);
}
function __convert_2(f) {
    return a1 => f(a1);
}
function __convert_3(f) {
    return a1 => f(a1);
}
function __convert_4(f) {
    return a1 => f(a1);
}
function __convert_5(f) {
    return a1 => f(a1);
}
function __convert_6(f) {
    return a1 => f(a1);
}
function __convert_7(f) {
    return a1 => f(a1);
}
function __convert_8(f) {
    return a1 => f(a1);
}
function __convert_9(f) {
    return a1 => f(a1);
}
function __convert_10(f) {
    return a1 => f(__convert_11(a1));
}
function __convert_11(v) {
    return { x: v.x };
}
function __convert_12(f) {
    return a1 => __convert_13(f(a1));
}
function __convert_13(v) {
    return { y: v.y };
}
function __convert_14(f) {
    return a1 => f(__convert_15(a1));
}
function __convert_15(v) {
    return { x: v.x };
}
function __convert_16(f) {
    return a1 => f(__convert_11(a1));
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_17(v) {
    return v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
function __convert_18(v) {
    return { map: __bind_1(v, "map"), filter: __bind_1(v, "filter") };
}
function __bind_1(v, name) {
    const f = v?.[name];
    return f === void 0 || Object.hasOwn(v, name) ? f : f.bind(v);
}
function __convert_19(f) {
    return a1 => f(a1);
}
function __convert_20(v) {
    return Array.isArray(v) ? __convert_21(v) : v;
}
function __convert_21(v) {
    return { filter: __bind_1(v, "filter") };
}
function __convert_22(v) {
    return Array.isArray(v) ? __convert_24(v) : __convert_23(v);
}
function __convert_23(v) {
    return { filter: __label_1(v.filter, 1) };
}
function __convert_24(v) {
    return { filter: __label_1(__bind_1(v, "filter"), 0) };
}
function __convert_25(f) {
    return a1 => f(__convert_26(a1));
}
function __convert_26(v) {
    return { x: v.x };
}
function __convert_27(f) {
    return a1 => f(__convert_28(a1));
}
function __convert_28(v) {
    return { x: v.x };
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

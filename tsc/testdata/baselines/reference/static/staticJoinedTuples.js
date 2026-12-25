//// [tests/cases/static/staticJoinedTuples.ts] ////

//// [staticJoinedTuples.ts]
// The parts of a tuple literal get the labels of the unions at the places where they end up. In generic code, the type arguments
// decide about the places.
type F = () => string;
type G = () => bigint;
type H = () => double;
type A = F | G | H;
type U = A | undefined;
const f: F = () => "text";
const g: G = () => 1;
const h: H = () => 1.5;
const show = (v: U): string => match(v, (x: F) => "F:" + x(), (x: G) => `G:${x()}`, (x: H) => `H:${x()}`, (u: undefined) => "none");
const print = (vs: U[]): void => console.log(vs.map(show));

const fs: F[] = [f];
const gs: G[] = [g];
const hs: H[] = [h];

// Arrays, and tuples with fixed, optional and rest elements
const join = <X extends U[], Y extends U[]>(x: X, y: Y): [...X, ...Y] => [...x, ...y];
print(join(fs, gs));
print(join<[F], G[]>([f], gs));
print(join<[F, G], [H]>([f, g], [h]));
print(join<[F?], [G?]>([], [g]));
print(join<[F?], [G?]>([f], [g]));
const [first, second] = join<[F, ...G[]], [H]>([f, g], [h]);
print([first, second]);
const three = <X extends A[], Y extends A[], Z extends A[]>(x: X, y: Y, z: Z): [...X, ...Y, ...Z] => [...x, ...y, ...z];
print(three(fs, gs, hs));
print(three(hs, gs, fs));
print(three([f], [g], hs));
const end = <X extends A[], T>(x: X, t: T): [...X, T] => [...x, t];
for (const v of end(fs, g)) print([v]);
print(end<[F | G], H>([g], h));

// A spread of texts moves functions to other places, too.
const after = <X extends A[]>(names: [string?], x: X) => [...names, ...x] as const;
const moved = after<[F, G]>([], [f, g]);
const showAny = (v: string | U): string => match(v, (s: string) => s, rest => show(rest));
console.log(showAny(moved[0]), showAny(moved[1]), showAny(after<[F, G]>(["a"], [f, g])[1]));

// Unions of tuples
const either = <X extends [F] | [G, F]>(x: X, ys: G[]) => [...x, ...ys] as const;
print([...either<[F] | [G, F]>([g, f], [g])]);
print([...either<[F]>([f], [g])]);

// Functions inside of records
const records = <X extends { v: A }[], Y extends { v: A }[]>(x: X, y: Y): [...X, ...Y] => [...x, ...y];
const vf: { v: F }[] = [{ v: f }];
const vg: { v: G }[] = [{ v: g }];
print(records(vf, vg).map(r => r.v));

// Without type parameters
const optional = (a: [F?], b: [G?]) => [...a, ...b] as const;
print([...optional([], [g])]);
print([...optional([f], [g])]);
const rest = (a: [F, ...F[]], b: G[]): [F, ...(F | G)[]] => [...a, ...b];
print(rest([f, f], [g]));
const mixed = <T>(a: [T?], b: [F?]) => [...a, ...b] as const;
print([mixed<G>([], [f])[0], mixed<G>([g], [f])[0]]);

// `??`, also for a type parameter that includes `undefined`
const either1 = <X, Y>(x: X | undefined, y: Y) => x ?? y;
print([either1<F, G>(f, g), either1<F, G>(undefined, g), either1<G, F>(g, f), either1<F | G, H>(g, h)]);
const either2 = <X>(x: X, y: G) => x ?? y;
print([either2<F | undefined>(f, g), either2<F | undefined>(undefined, g)]);

// Rest parameters
const all = <T extends U[]>(...v: T): T => v;
print(all(...fs, ...gs));
const pass = <X extends U[], Y extends U[]>(x: X, y: Y): [...X, ...Y] => all(...x, ...y);
print(pass(fs, gs));
print(pass<[F, G], H[]>([f, g], hs));

// Without functions in the constraint, one version is enough, so the function can be stored.
const texts = <X extends (string | bigint)[], Y extends (string | bigint)[]>(x: X, y: Y): [...X, ...Y] => [...x, ...y];
const tools = { texts };
const strings: string[] = ["a"];
console.log(tools.texts(strings, [1, 2]));


//// [staticJoinedTuples.js]
import { console as __console } from "./ts-static-runtime.mjs";
const f = () => "text";
const g = () => 1n;
const h = () => 1.5;
const show = (v) => typeof v === "function" && v.label === 0 ? ((x) => "F:" + x())(v) : typeof v === "function" && v.label === 1 ? ((x) => `G:${x()}`)(v) : typeof v === "function" ? ((x) => `H:${x()}`)(v) : ((u) => "none")(v);
const print = (vs) => console.log(vs.map(show));
const fs = [f];
const gs = [g];
const hs = [h];
// Arrays, and tuples with fixed, optional and rest elements
const join = (x, y) => [...__convert_1(x), ...__convert_3(y)];
const join_1 = (x, y) => [...x, ...y];
const join_2 = (x, y) => [...__convert_5(x), ...__convert_6(y)];
const join_3 = (x, y) => [...__convert_7(x), ...__convert_8(y)];
print(join(fs, gs));
print(__convert_9(join_1([f], gs)));
print(__convert_10(join_1([f, g], [h])));
print(__convert_11(join_2([], [g])));
print(__convert_11(join_2([f], [g])));
const [first, second] = join_3([f, g], [h]);
print([__label_1(first, 0), __convert_12(second)]);
const three = (x, y, z) => [...__convert_13(x), ...__convert_15(y), ...__convert_17(z)];
print(three(fs, gs, hs));
print(__convert_19(three(hs, gs, fs)));
print(three([f], [g], hs));
const end = (x, t) => [...__convert_21(x), __label_1(t, 1)];
const end_1 = (x, t) => [...x, t];
for (const v of end(fs, g))
    print([v]);
print(__convert_24(end_1(__convert_23([g]), h)));
// A spread of texts moves functions to other places, too.
const after = (names, x) => [...names, ...__convert_25(x)];
const moved = after([], [f, g]);
const showAny = (v) => typeof v === "string" ? ((s) => s)(v) : (rest => show(rest))(v);
__console.log(showAny(__convert_26(moved[0])), showAny(moved[1]), showAny(after(["a"], [f, g])[1]));
// Unions of tuples
const either = (x, ys) => [...__convert_27(x), ...__convert_30(ys)];
const either_1 = (x, ys) => [...x, ...ys];
print([...either([g, f], [g])]);
print([...__convert_32(either_1([f], [g]))]);
// Functions inside of records
const records = (x, y) => [...__convert_33(x), ...__convert_35(y)];
const vf = [{ v: f }];
const vg = [{ v: g }];
print(records(vf, vg).map(r => r.v));
// Without type parameters
const optional = (a, b) => [...__convert_37(a), ...__convert_38(b)];
print([...__convert_39(optional([], [g]))]);
print([...__convert_39(optional([f], [g]))]);
const rest = (a, b) => [...__convert_40(a), ...__convert_41(b)];
print(__convert_43(rest([f, f], [g])));
const mixed = (a, b) => [...a, ...b];
const mixed_1 = (a, b) => [...__convert_44(a), ...__convert_45(b)];
print(__convert_46([mixed_1([], [f])[0], mixed_1([g], [f])[0]]));
// `??`, also for a type parameter that includes `undefined`
const either1 = (x, y) => x ?? y;
const either1_1 = (x, y) => __convert_48(x) ?? __label_1(y, 1);
const either1_2 = (x, y) => x ?? __label_1(y, 2);
print([either1_1(f, g), either1_1(undefined, g), __convert_49(either1_1(g, f)), either1_2(__label_1(g, 1), h)]);
const either2 = (x, y) => x ?? y;
const either2_1 = (x, y) => __convert_48(x) ?? __label_1(y, 1);
print([either2_1(f, g), either2_1(undefined, g)]);
// Rest parameters
const all = (...v) => v;
print(all(...__convert_50(fs), ...__convert_52(gs)));
const pass = (x, y) => all(...__convert_54(x), ...__convert_56(y));
const pass_1 = (x, y) => all(...x, ...y);
print(pass(fs, gs));
print(__convert_58(pass_1([f, g], hs)));
// Without functions in the constraint, one version is enough, so the function can be stored.
const texts = (x, y) => [...x, ...y];
const tools = { texts };
const strings = ["a"];
console.log(tools.texts(strings, [1n, 2n]));
function __convert_1(v) {
    return v.map(__convert_2);
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_2(f) {
    return __label_1(f, 0);
}
function __convert_3(v) {
    return v.map(__convert_4);
}
function __convert_4(f) {
    return __label_1(f, 1);
}
function __convert_5(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 0) : e);
}
function __convert_6(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 1) : e);
}
function __convert_7(v) {
    return v.map((e, i) => i === 0 ? e : __label_1(e, 0));
}
function __convert_8(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 1) : e);
}
function __convert_9(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 0) : __label_1(e, 1));
}
function __convert_10(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 0) : i === 1 ? __label_1(e, 1) : i === 2 ? __label_1(e, 2) : e);
}
function __convert_11(v) {
    return v.map((e, i) => i === 1 ? __label_1(e, 1) : e);
}
function __convert_12(v) {
    return v.label === 0 ? __label_1(v, 1) : __label_1(v, 2);
}
function __convert_13(v) {
    return v.map(__convert_14);
}
function __convert_14(f) {
    return __label_1(f, 0);
}
function __convert_15(v) {
    return v.map(__convert_16);
}
function __convert_16(f) {
    return __label_1(f, 1);
}
function __convert_17(v) {
    return v.map(__convert_18);
}
function __convert_18(f) {
    return __label_1(f, 2);
}
function __convert_19(v) {
    return v.map(__convert_20);
}
function __convert_20(v) {
    return v.label === 0 ? __label_1(v, 2) : v.label === 1 ? v : __label_1(v, 0);
}
function __convert_21(v) {
    return v.map(__convert_22);
}
function __convert_22(f) {
    return __label_1(f, 0);
}
function __convert_23(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 1) : e);
}
function __convert_24(v) {
    return v.map((e, i) => i === 1 ? __label_1(e, 2) : e);
}
function __convert_25(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 0) : i === 1 ? __label_1(e, 1) : e);
}
function __convert_26(v) {
    return typeof v === "function" ? __label_1(v, 0) : v;
}
function __convert_27(v) {
    return v.length <= 1 ? __convert_29(v) : __convert_28(v);
}
function __convert_28(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 1) : i === 1 ? __label_1(e, 0) : e);
}
function __convert_29(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 0) : e);
}
function __convert_30(v) {
    return v.map(__convert_31);
}
function __convert_31(f) {
    return __label_1(f, 1);
}
function __convert_32(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 0) : __label_1(e, 1));
}
function __convert_33(v) {
    return v.map(__convert_34);
}
function __convert_34(v) {
    return { v: __label_1(v.v, 0) };
}
function __convert_35(v) {
    return v.map(__convert_36);
}
function __convert_36(v) {
    return { v: __label_1(v.v, 1) };
}
function __convert_37(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 0) : e);
}
function __convert_38(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 1) : e);
}
function __convert_39(v) {
    return v.map((e, i) => i === 1 ? __label_1(e, 1) : e);
}
function __convert_40(v) {
    return v.map((e, i) => i === 0 ? e : __label_1(e, 0));
}
function __convert_41(v) {
    return v.map(__convert_42);
}
function __convert_42(f) {
    return __label_1(f, 1);
}
function __convert_43(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 0) : e);
}
function __convert_44(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 0) : e);
}
function __convert_45(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 1) : e);
}
function __convert_46(v) {
    return v.map(__convert_47);
}
function __convert_47(v) {
    return v === void 0 ? v : v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
function __convert_48(v) {
    return typeof v === "function" ? __label_1(v, 0) : v;
}
function __convert_49(v) {
    return v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
function __convert_50(v) {
    return v.map(__convert_51);
}
function __convert_51(f) {
    return __label_1(f, 0);
}
function __convert_52(v) {
    return v.map(__convert_53);
}
function __convert_53(f) {
    return __label_1(f, 1);
}
function __convert_54(v) {
    return v.map(__convert_55);
}
function __convert_55(f) {
    return __label_1(f, 0);
}
function __convert_56(v) {
    return v.map(__convert_57);
}
function __convert_57(f) {
    return __label_1(f, 1);
}
function __convert_58(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 0) : i === 1 ? __label_1(e, 1) : __label_1(e, 2));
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

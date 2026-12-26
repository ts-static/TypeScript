//// [tests/cases/static/staticPresent.ts] ////

//// [staticPresent.ts]
// After a comparison with `undefined` or `null`, and after `??`, a `T` has the type that `match` gives it: `Unmatched<T, undefined>`,
// `Unmatched<T, null>` or `Unmatched<T, undefined | null>`.


export {};

const present = <T>(v: T | undefined, other: Unmatched<T, undefined>): Unmatched<T, undefined> => v ?? other;
const list = <T>(v: T | undefined) => v !== undefined ? [v] : [];
const texts: string[] = list<string | undefined>("a");
const text: string = present<string>(undefined, "none");
console.log("present", text, present(1, 1), present<string | undefined>(undefined, "x"), texts, list(undefined), list<bigint | null>(null));

// The same type in every way
const byTest = <T>(v: T) => v !== undefined ? v : 0;
const byMatch = <T>(v: T) => match(v, (u: undefined) => 0, rest => rest);
const both = <T>(v: T) => v !== undefined && v !== null ? v : 0;
const bothReversed = <T>(v: T) => v !== null && v !== undefined ? v : 0;
const bothNested = <T>(v: T) => {
    if (v === null) return 0;
    if (v === undefined) return 0;
    return v;
};
const bothByOperator = <T>(v: T) => v ?? 0;
const bothByMatch = <T>(v: T) => match(v, (u: undefined) => 0, (n: null) => 0, rest => rest);
const bothByMatchReversed = <T>(v: T) => match(v, (n: null) => 0, (u: undefined) => 0, rest => rest);
const bothByOneHandler = <T>(v: T) => match(v, (n: null | undefined) => 0, rest => rest);
const mixed = <T>(v: T) => v !== undefined ? match(v, (n: null) => 0, rest => rest) : 0;
const written = <T>(v: T, a: Unmatched<T, null | undefined>): Unmatched<T, undefined | null>[] => [a, v ?? a, v !== null && v !== undefined ? v : a];
console.log("same", byTest(1), byMatch(1), both(1), bothReversed(1), bothNested(1), bothByOperator(1));
console.log("match", bothByMatch(1), bothByMatchReversed(null), bothByOneHandler(undefined), mixed(null), written<bigint | null>(null, 2));

// More tests rule out more.
const fewer = <T>(v: T, a: Unmatched<T, undefined | null>): { u: Unmatched<T, undefined>; n: Unmatched<T, null>; t: T } => ({ u: a, n: v ?? a, t: a });
const afterText = <T>(v: T) => match(v, (s: string) => null, rest => rest !== undefined ? rest : null);
const beforeText = <T>(v: T) => v !== undefined ? match(v, (s: string) => null, rest => rest) : null;
console.log("more", fewer<bigint | null>(null, 3), afterText<string | bigint | undefined>(1), beforeText<string | bigint | undefined>("a"));

// Constraints: what is left has the rest of it, and `null` isn't mentioned where it can't be.
const orNone = <T extends string | undefined>(v: T): string => v !== undefined ? v : "none";
const orNoneExact = <T extends string | undefined>(v: T) => v ?? "none";
const orNoneMatch = <T extends string | undefined>(v: T) => match(v, (u: undefined) => "none", rest => rest);
const exclaim = <T extends string | undefined>(v: T): string => v !== undefined ? `${v}!` : "none";
const add = <T extends double | undefined>(v: T, w: T): double => (v ?? 1.0) + (w ?? 2.0);
const inner = <T extends { q: string } | null>(v: T): string => v !== null ? v.q : "none";
const kind = <T extends { kind: "a"; x: 1 } | { kind: "b" } | undefined>(v: T): string => v !== undefined && v.kind === "a" ? `${v.x}` : "b";
const call = <T extends (x: string) => string>(v: T | undefined): string => v !== undefined ? v("called") : "none";
const yes = <T extends boolean | undefined>(v: T): string => v !== undefined && v ? "yes" : "no";
const size = <T extends string[]>(v: T | undefined): bigint => v?.length ?? 0;
const further = <T, U extends Unmatched<T, undefined | null>>(v: U): U => v ?? v;
console.log("constraints", orNone("a"), orNone(undefined), orNoneExact("a"), orNoneMatch(undefined), exclaim("a"), add(3, undefined), inner({ q: "q" }), inner(null));
console.log("kinds", kind({ kind: "a", x: 1 }), kind({ kind: "b" }), kind(undefined), call(x => x), call(undefined), yes(true), yes(undefined), size(["a"]), size(undefined));

// The other branch
const other = <T>(v: T | undefined): T | string => v === undefined ? "missing" : v;
const missing = <T>(v: T | undefined): T | string => v !== undefined ? v : "missing";
const isThree = <T extends Data>(v: T | undefined): boolean => v !== undefined && v === 3;
const isSame = <T extends Data>(v: T | null, w: T | null): boolean => v !== null && w !== null && v === w;
console.log("other", other(1), other(undefined), missing(null), isThree(3.0), isThree(3), isThree(undefined), isSame({ a: 1 }, { a: 1 }), isSame<string>(null, null));

// Properties
type Partly = { a?: string | null };
const property = <T extends Partly>(v: T): string => v.a !== undefined ? v.a ?? "null" : "none";
const exact = <T extends Partly>(a: T["a"]) => a ?? "none";
const byKey = <T, K extends keyof T>(v: T, k: K) => v[k] ?? "none";
const optionalKey = <T, K extends keyof T>(v: T | undefined, k: K): T[K] | undefined => v?.[k];
const checkedKey = <T, K extends keyof T>(v: T | null, k: K): T[K] | null => v !== null ? v[k] : null;
const chain = <T extends { q?: { r: string } }>(v: T | null) => v?.q?.r;
const inRecord = <T>(v: { x: T }) => v.x !== undefined ? { y: v.x } : null;
console.log("properties", property({ a: "a" }), property({ a: null }), property({}), exact<{ a: string }>("a"), byKey({ a: 1 }, "a"), byKey<{ a?: bigint }, "a">({}, "a"));
console.log("keys", optionalKey({ a: 1 }, "a"), optionalKey<{ a: bigint }, "a">(undefined, "a"), checkedKey({ a: 1 }, "a"), chain({ q: { r: "r" } }), chain({}), chain(null), inRecord({ x: 1 }));

// Loops
const first = <T>(vs: (T | undefined)[]) => {
    for (const v of vs) if (v !== undefined) return v;
    return null;
};
const allPairs = <T>(vs: (T | undefined | null)[]) => {
    for (const v of vs) {
        if (v === null) continue;
        for (const w of vs) if (v !== undefined && w !== undefined && w !== null) return { v, w };
    }
    return null;
};
const orStart = <T>(vs: (T | undefined | null)[], start: Unmatched<T, undefined | null>): Unmatched<T, undefined | null>[] => vs.map(v => v ?? start);
const repeated = <T>(v: T, next: (v: T) => T, n: bigint): T => v !== null && v !== undefined && n > 0 ? repeated(next(v), next, n - 1) : v;
console.log("loops", first([undefined, 1]), first<string>([]), allPairs([null, 1, 2]), orStart<bigint>([1, undefined, null, 2], 0), repeated<bigint | null>(1, v => null, 5));

// Inference from such a type, and passing it on
const identity = <U>(v: U): U => v;
const pair = <U>(v: U, w: U): U[] => [v, w];
const passOn = <T>(v: T | undefined, w: Unmatched<T, undefined>): Unmatched<T, undefined>[] => v !== undefined ? pair(identity(v), w) : pair(present(v, w), w);
const callback = <T>(v: T | undefined, f: (v: T) => string): string => v !== undefined ? f(v) : "none";
const mapped = <T>(vs: (T | undefined)[]): (Unmatched<T, undefined | null> | string)[] => vs.map(v => v ?? "none");
const chained = <T>(a: T | undefined, b: T | undefined, c: T): T => a ?? b ?? c;
console.log("inference", passOn("a", "b"), passOn<string>(undefined, "b"), callback(1, v => `${v}`), mapped([1, undefined]), chained(undefined, undefined, 3));

// Next to a record
const orEmpty = <T>(v: T | undefined) => v ?? {};
const orEmptyText = <T extends string | undefined>(v: T) => v ?? {};
const result: string | {} = orEmptyText("a");
console.log("record", orEmpty("a"), orEmpty(undefined), result);

// Functions keep their labels.
type F = (o: { x: 1 }) => string;
type G = (s: string) => string;
const f: F = o => "f";
const g: G = s => "g";
const show = (v: F | G): string => match(v, (h: F) => h({ x: 1 }), (h: G) => h(""));
const orElse = <T>(v: T | undefined, w: T) => v !== undefined ? v : w;
const functions = <T extends F | G | undefined>(v: T): string => v !== undefined ? show(v) : "none";
console.log("functions", show(orElse<F | G>(f, g)), show(orElse<F | G>(undefined, g)), functions<F | G>(f), functions<G>(g));

// With fixed types, nothing changes.
const fixed = (v: string | null | undefined) => v !== undefined && v !== null ? v : "none";
const orZero = (v: bigint | undefined) => v ?? 0;
console.log("fixed", fixed("a"), fixed(null), orZero(1), orZero(undefined));

// `T & {}` accepts only records and dictionaries, so its values can be spread.
const spread = <T>(v: T & {}) => ({ ...v, y: 2.0 });
const toRecord = <T>(v: T & {}): {} => v;
const orRecord = <T extends {}>(v: T | undefined, w: T & {}): T & {} => v ?? w;
const onlyRecord = <T extends string | { a: bigint }>(v: T & {}): bigint => match(v, (r: { a: bigint }) => r.a);
const whole = <T extends { a: bigint }>(v: T & {}): T => v;
type Records<T> = T & {};
const dictionary: Records<{ [key: string]: bigint }> = { a: 1 };
const union: Records<string | { a: bigint }> = { a: 1 };
console.log("records", spread<{ x: bigint; y: string }>({ x: 1, y: "" }), toRecord<{ a: 1 }>({ a: 1 }), orRecord(undefined, { a: 1 }), onlyRecord<string | { a: bigint }>({ a: 1 }));
console.log("types", whole({ a: 1 }), dictionary, union);


//// [staticPresent.js]
// After a comparison with `undefined` or `null`, and after `??`, a `T` has the type that `match` gives it: `Unmatched<T, undefined>`,
// `Unmatched<T, null>` or `Unmatched<T, undefined | null>`.
import { equal as __equal, equalLiteral as __equalLiteral } from "./ts-static-runtime.mjs";
const present = (v, other) => v ?? other;
const list = (v) => v !== undefined ? [v] : [];
const texts = list("a");
const text = present(undefined, "none");
console.log("present", text, present(1n, 1n), present(undefined, "x"), texts, list(undefined), list(null));
// The same type in every way
const byTest = (v) => v !== undefined ? v : 0n;
const byMatch = (v) => v === void 0 ? ((u) => 0n)(v) : (rest => rest)(v);
const both = (v) => v !== undefined && v !== null ? v : 0n;
const bothReversed = (v) => v !== null && v !== undefined ? v : 0n;
const bothNested = (v) => {
    if (v === null)
        return 0n;
    if (v === undefined)
        return 0n;
    return v;
};
const bothByOperator = (v) => v ?? 0n;
const bothByMatch = (v) => v === void 0 ? ((u) => 0n)(v) : v === null ? ((n) => 0n)(v) : (rest => rest)(v);
const bothByMatchReversed = (v) => v === null ? ((n) => 0n)(v) : v === void 0 ? ((u) => 0n)(v) : (rest => rest)(v);
const bothByOneHandler = (v) => v === void 0 || v === null ? ((n) => 0n)(v) : (rest => rest)(v);
const mixed = (v) => v !== undefined ? v === null ? ((n) => 0n)(v) : (rest => rest)(v) : 0n;
const written = (v, a) => [a, v ?? a, v !== null && v !== undefined ? v : a];
console.log("same", byTest(1n), byMatch(1n), both(1n), bothReversed(1n), bothNested(1n), bothByOperator(1n));
console.log("match", bothByMatch(1n), bothByMatchReversed(null), bothByOneHandler(undefined), mixed(null), written(null, 2n));
// More tests rule out more.
const fewer = (v, a) => ({ u: a, n: v ?? a, t: a });
const afterText = (v) => typeof v === "string" ? ((s) => null)(v) : (rest => rest !== undefined ? rest : null)(v);
const beforeText = (v) => v !== undefined ? typeof v === "string" ? ((s) => null)(v) : (rest => rest)(v) : null;
console.log("more", fewer(null, 3n), afterText(1n), beforeText("a"));
// Constraints: what is left has the rest of it, and `null` isn't mentioned where it can't be.
const orNone = (v) => v !== undefined ? v : "none";
const orNoneExact = (v) => v ?? "none";
const orNoneMatch = (v) => v === void 0 ? ((u) => "none")(v) : (rest => rest)(v);
const exclaim = (v) => v !== undefined ? `${v}!` : "none";
const add = (v, w) => (v ?? 1.0) + (w ?? 2.0);
const inner = (v) => v !== null ? v.q : "none";
const kind = (v) => v !== undefined && v.kind === "a" ? `${v.x}` : "b";
const call = (v) => v !== undefined ? v("called") : "none";
const yes = (v) => v !== undefined && v ? "yes" : "no";
const size = (v) => __convert_1(v?.length) ?? 0n;
const further = (v) => v ?? v;
console.log("constraints", orNone("a"), orNone(undefined), orNoneExact("a"), orNoneMatch(undefined), exclaim("a"), add(3, undefined), inner({ q: "q" }), inner(null));
console.log("kinds", kind({ kind: "a", x: 1n }), kind({ kind: "b" }), kind(undefined), call(x => x), call(undefined), yes(true), yes(undefined), size(["a"]), size(undefined));
// The other branch
const other = (v) => v === undefined ? "missing" : v;
const missing = (v) => v !== undefined ? v : "missing";
const isThree = (v) => v !== undefined && __equalLiteral(v, 3n);
const isSame = (v, w) => v !== null && w !== null && __equal(v, w);
console.log("other", other(1n), other(undefined), missing(null), isThree(3.0), isThree(3n), isThree(undefined), isSame({ a: 1n }, { a: 1n }), isSame(null, null));
const property = (v) => v.a !== undefined ? v.a ?? "null" : "none";
const exact = (a) => a ?? "none";
const byKey = (v, k) => __get_1(v, k) ?? "none";
const optionalKey = (v, k) => __get_1(v, k);
const checkedKey = (v, k) => v !== null ? __get_1(v, k) : null;
const chain = (v) => v?.q?.r;
const inRecord = (v) => v.x !== undefined ? { y: v.x } : null;
console.log("properties", property({ a: "a" }), property({ a: null }), property({}), exact("a"), byKey({ a: 1n }, "a"), byKey({}, "a"));
console.log("keys", optionalKey({ a: 1n }, "a"), optionalKey(undefined, "a"), checkedKey({ a: 1n }, "a"), chain({ q: { r: "r" } }), chain({}), chain(null), inRecord({ x: 1n }));
// Loops
const first = (vs) => {
    for (const v of vs)
        if (v !== undefined)
            return v;
    return null;
};
const allPairs = (vs) => {
    for (const v of vs) {
        if (v === null)
            continue;
        for (const w of vs)
            if (v !== undefined && w !== undefined && w !== null)
                return { v, w };
    }
    return null;
};
const orStart = (vs, start) => vs.map(v => v ?? start);
const repeated = (v, next, n) => v !== null && v !== undefined && n > 0n ? repeated(next(v), next, n - 1n) : v;
console.log("loops", first([undefined, 1n]), first([]), allPairs([null, 1n, 2n]), orStart([1n, undefined, null, 2n], 0n), repeated(1n, v => null, 5n));
// Inference from such a type, and passing it on
const identity = (v) => v;
const pair = (v, w) => [v, w];
const passOn = (v, w) => v !== undefined ? pair(identity(v), w) : pair(present(v, w), w);
const callback = (v, f) => v !== undefined ? f(v) : "none";
const mapped = (vs) => vs.map(v => v ?? "none");
const chained = (a, b, c) => a ?? b ?? c;
console.log("inference", passOn("a", "b"), passOn(undefined, "b"), callback(1n, v => `${v}`), mapped([1n, undefined]), chained(undefined, undefined, 3n));
// Next to a record
const orEmpty = (v) => v ?? {};
const orEmptyText = (v) => v ?? {};
const result = orEmptyText("a");
console.log("record", orEmpty("a"), orEmpty(undefined), result);
const f = o => "f";
const g = s => "g";
const show = (v) => v.label === 0 ? ((h) => h({ x: 1n }))(v) : ((h) => h(""))(v);
const orElse = (v, w) => v !== undefined ? v : w;
const functions = (v) => v !== undefined ? show(v) : "none";
const functions_1 = (v) => v !== undefined ? show(__label_1(v, 1)) : "none";
console.log("functions", show(orElse(__label_1(f, 0), __label_1(g, 1))), show(orElse(undefined, __label_1(g, 1))), functions(__label_1(f, 0)), functions_1(g));
// With fixed types, nothing changes.
const fixed = (v) => v !== undefined && v !== null ? v : "none";
const orZero = (v) => v ?? 0n;
console.log("fixed", fixed("a"), fixed(null), orZero(1n), orZero(undefined));
// `T & {}` accepts only records and dictionaries, so its values can be spread.
const spread = (v) => ({ ...v, y: 2.0 });
const toRecord = (v) => __convert_2(v);
const orRecord = (v, w) => v ?? w;
const onlyRecord = (v) => ((r) => r.a)(__convert_3(v));
const whole = (v) => v;
const dictionary = { a: 1n };
const union = { a: 1n };
console.log("records", spread({ x: 1n, y: "" }), toRecord({ a: 1n }), orRecord(undefined, { a: 1n }), onlyRecord({ a: 1n }));
console.log("types", whole({ a: 1n }), dictionary, union);
function __convert_1(v) {
    return v === void 0 ? v : BigInt(v);
}
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_2(v) {
    return {};
}
function __convert_3(v) {
    return { a: v.a };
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

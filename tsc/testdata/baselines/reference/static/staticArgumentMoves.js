//// [tests/cases/static/staticArgumentMoves.ts] ////

//// [staticArgumentMoves.ts]
// An argument after the spread of an array, or of a tuple with optional elements, can reach an earlier parameter.
const label = (first?: string, second?: string): string => `${first ?? "-"} ${second ?? "-"}`;
const none: [string?] = [];
const ann: [string?] = ["Ann"];
const strings: string[] = ["a", "b", "c"];
console.log(label(...none, "c"), label(...ann, "c"), label(...none, ...ann), label(...ann, ...none));
console.log(label(...strings, "z"), label("x", ...strings), label(...strings));

// A spread at the end
console.log(label(...ann), label(...none), label("x", ...ann));
const pair: [string, string?] = ["a"];
console.log(label(...pair));

// A single element keeps the others in their places.
const greet = (name?: string, age?: bigint): string => `${name ?? "nobody"} ${age ?? "?"}`;
console.log(greet(none[0], 1), greet(ann[0], 1));

// Rest parameters
const mixed = (first?: string | bigint, ...rest: bigint[]): void => console.log(first, rest);
mixed(...none, 1, 2);
mixed(...ann, 1, 2);
mixed(...none, ...[1, 2]);
const all = <T extends (string | bigint | undefined)[]>(...values: T): T => values;
const ages: [bigint?] = [1];
const t1: [(string | bigint)?, bigint?] = all(...none, ...ages);
const t2: [string, string | bigint, bigint?] = all("a", ...none, 1);
const t3: [string?] = all(...none);
const t4: [...string[], bigint] = all(...strings, 1);
const t5: [string?, ...string[]] = all(...ann, ...strings);
console.log(t1, t2, t3, t3.length, t4.length, t5);
const later = <T extends (string | bigint | undefined)[]>(first?: string | bigint, ...rest: T): T => rest;
const t6: [string | bigint, string?] = later(...none, 1, "x");
console.log(t6);
const last = (...values: [...string[], bigint]): bigint | string | undefined => values[values.length - 1];
console.log(last(...strings, 1), last(1));
const optional = (...texts: string[]): bigint => texts.length;
console.log(optional(...none), optional(...none, ...ann));

// The argument has to be converted in the same way for each parameter.
type Point = { x: bigint; y: bigint };
const p: Point = { x: 1, y: 2 };
const noPoints: [Point?] = [];
const points: Point[] = [p, p, p];
const onlyX = (a?: { x: bigint }, b?: { x: bigint }): void => console.log(a, b);
onlyX(...noPoints, p);
onlyX(p, ...noPoints);
onlyX(...noPoints, ...points);
const both = (a?: { x: bigint }, b?: { y: bigint }): void => console.log(a, b);
both(...points); // Each element has a known place.
const doubles = (a?: double, ...rest: double[]): void => console.log(a, rest);
const noDoubles: [double?] = [];
doubles(...noDoubles, 1, 2);
const calls = (a?: (x: bigint) => bigint, b?: (x: bigint) => bigint): void => console.log(a?.(1), b?.(1));
const noCalls: [((x: bigint) => bigint)?] = [];
calls(...noCalls, x => x + 5);

// Constructors
class Names {
    first: string | undefined;
    second: string | undefined;
    constructor(first?: string, second?: string) {
        this.first = first;
        this.second = second;
    }
}
const names = new Names(...none, "b");
console.log(names.first, names.second);

// Generic code
const g1 = <X extends [string?]>(x: X): string => label(...x, "g");
console.log(g1<[]>([]), g1<[string]>(["q"]));
const g2 = <X extends Point[]>(x: X): void => {
    onlyX(...x);
    onlyX(...noPoints, ...x);
};
g2([p]);
g2<[Point, Point]>([p, p]);
const g3 = <T extends { x: bigint }>(a: [T?], t: T): void => onlyX(...a, t);
g3<Point>([], p);
g3<Point>([p], p);
const g4 = <X extends [Point], Y extends Point[]>(x: X, y: Y): void => both(...x, ...y);
g4([p], [p]);
const g5 = <X extends (string | bigint | undefined)[]>(x: X): [...X, string] => all(...x, "end");
console.log(g5<[]>([]), g5<[bigint?]>([]), g5<[bigint?]>([1]));

// Functions that need a label
type F = () => string;
type G = () => bigint;
const f: F = () => "text";
const g: G = () => 1;
const show = (v: F | G | undefined): string => match(v, (x: F) => "F:" + x(), (x: G) => `G:${x()}`, (u: undefined) => "none");
const functions = (a?: F | G, b?: F | G): void => console.log(show(a), show(b));
const noF: [F?] = [];
functions(...noF, g);
functions(...([f] satisfies [F?]), g);
const fs: F[] = [f];
functions(...fs, g);

console.log(...none, 1, ...strings);


//// [staticArgumentMoves.js]
import { console as __console } from "./ts-static-runtime.mjs";
import { Names as __Names } from "./staticArgumentMoves.classes.mjs";
// An argument after the spread of an array, or of a tuple with optional elements, can reach an earlier parameter.
const label = (first, second) => `${first ?? "-"} ${second ?? "-"}`;
const none = [];
const ann = ["Ann"];
const strings = ["a", "b", "c"];
__console.log(label(...none, "c"), label(...ann, "c"), label(...none, ...ann), label(...ann, ...none));
__console.log(label(...strings, "z"), label("x", ...strings), label(...strings));
// A spread at the end
__console.log(label(...ann), label(...none), label("x", ...ann));
const pair = ["a"];
console.log(label(...pair));
// A single element keeps the others in their places.
const greet = (name, age) => `${name ?? "nobody"} ${age ?? "?"}`;
__console.log(greet(none[0], 1n), greet(ann[0], 1n));
// Rest parameters
const mixed = (first, ...rest) => __console.log(first, rest);
mixed(...none, 1n, 2n);
mixed(...ann, 1n, 2n);
mixed(...none, ...[1n, 2n]);
const all = (...values) => values;
const ages = [1n];
const t1 = all(...none, ...ages);
const t2 = all("a", ...none, 1n);
const t3 = all(...none);
const t4 = all(...strings, 1n);
const t5 = all(...ann, ...strings);
console.log(t1, t2, t3, BigInt(t3.length), BigInt(t4.length), t5);
const later = (first, ...rest) => rest;
const t6 = later(...none, 1n, "x");
console.log(t6);
const last = (...values) => values[values.length - 1];
__console.log(last(...strings, 1n), last(1n));
const optional = (...texts) => BigInt(texts.length);
console.log(optional(...none), optional(...none, ...ann));
const p = { x: 1n, y: 2n };
const noPoints = [];
const points = [p, p, p];
const onlyX = (a, b) => console.log(a, b);
onlyX(...__convert_1(noPoints), __convert_2(p));
onlyX(__convert_2(p), ...__convert_3(noPoints));
onlyX(...__convert_5(noPoints), ...__convert_6(points));
const both = (a, b) => console.log(a, b);
both(...__convert_7(points)); // Each element has a known place.
const doubles = (a, ...rest) => console.log(a, rest);
const noDoubles = [];
doubles(...noDoubles, 1, 2);
const calls = (a, b) => console.log(a?.(1n), b?.(1n));
const noCalls = [];
calls(...noCalls, x => x + 5n);
// Constructors
class Names extends __Names {
    first;
    second;
    constructor(first, second) {
        super();
        this.first = first;
        this.second = second;
    }
}
const names = new Names(...none, "b");
__console.log(names.first, names.second);
// Generic code
const g1 = (x) => label(...x, "g");
__console.log(g1([]), g1(["q"]));
const g2 = (x) => {
    onlyX(...__convert_10(x));
    onlyX(...__convert_11(noPoints), ...__convert_12(x));
};
g2([p]);
g2([p, p]);
const g3 = (a, t) => onlyX(...__convert_13(a), __convert_14(t));
g3([], p);
g3([p], p);
const g4 = (x, y) => both(...__convert_15(x), ...__convert_16(y));
g4([p], [p]);
const g5 = (x) => all(...x, "end");
console.log(g5([]), g5([]), g5([1n]));
const f = () => "text";
const g = () => 1n;
const show = (v) => typeof v === "function" && v.label === 0 ? ((x) => "F:" + x())(v) : typeof v === "function" ? ((x) => `G:${x()}`)(v) : ((u) => "none")(v);
const functions = (a, b) => __console.log(show(a), show(b));
const noF = [];
functions(...__convert_17(noF), __label_1(g, 1));
functions(...__convert_18([f]), __label_1(g, 1));
const fs = [f];
functions(...__convert_19(fs), __label_1(g, 1));
__console.log(...none, 1n, ...strings);
function __convert_1(v) {
    return v.map((e, i) => i === 0 ? __convert_2(e) : e);
}
function __convert_2(v) {
    return { x: v.x };
}
function __convert_3(v) {
    return v.map((e, i) => i === 0 ? __convert_4(e) : e);
}
function __convert_4(v) {
    return { x: v.x };
}
function __convert_5(v) {
    return v.map((e, i) => i === 0 ? __convert_2(e) : e);
}
function __convert_6(v) {
    return v.map((e, i) => i === 0 ? __convert_2(e) : i === 1 ? __convert_4(e) : e);
}
function __convert_7(v) {
    return v.map((e, i) => i === 0 ? __convert_9(e) : i === 1 ? __convert_8(e) : e);
}
function __convert_8(v) {
    return { y: v.y };
}
function __convert_9(v) {
    return { x: v.x };
}
function __convert_10(v) {
    return v.map((e, i) => i === 0 ? __convert_2(e) : i === 1 ? __convert_4(e) : e);
}
function __convert_11(v) {
    return v.map((e, i) => i === 0 ? __convert_2(e) : e);
}
function __convert_12(v) {
    return v.map((e, i) => i === 0 ? __convert_2(e) : i === 1 ? __convert_4(e) : e);
}
function __convert_13(v) {
    return v.map((e, i) => i === 0 ? __convert_14(e) : e);
}
function __convert_14(v) {
    return { x: v.x };
}
function __convert_15(v) {
    return v.map((e, i) => i === 0 ? __convert_9(e) : e);
}
function __convert_16(v) {
    return v.map((e, i) => i === 0 ? __convert_8(e) : e);
}
function __convert_17(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 0) : e);
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_18(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 0) : e);
}
function __convert_19(v) {
    return v.map(__convert_20);
}
function __convert_20(f) {
    return __label_1(f, 0);
}
//// [staticArgumentMoves.classes.mjs]
import { Class as __Class } from "./ts-static-runtime.mjs";
export class Names extends __Class {}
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

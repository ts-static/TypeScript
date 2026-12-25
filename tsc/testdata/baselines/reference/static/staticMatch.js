//// [tests/cases/static/staticMatch.ts] ////

//// [staticMatch.ts]
// `match` calls the first handler whose parameter type the value fits.

// Primitives.
type Primitive = string | double | bigint | boolean | null | undefined;
const kind = (v: Primitive): string => match(v,
    (s: string) => "string " + s,
    (d: double) => d > 1.0 ? "large double" : "double",
    (b: bigint) => b > 1 ? "large bigint" : "bigint",
    (b: boolean) => b ? "yes" : "no",
    (n: null) => "null",
    (u: undefined) => "undefined");
console.log(kind("a"), kind(1.0), kind(2.5), kind(1), kind(2), kind(true), kind(false), kind(null), kind(undefined));

// The last handler receives whatever is left.
const describe = (v: string | double | undefined) => match(v, (s: string) => s.length, rest => rest);
const described: bigint | double | undefined = describe("abc");
console.log(described, describe(1.5), describe(undefined));
console.log(match(1.5, only => only));

// Literals, also of a type that stays possible.
const literal = (v: "a" | "b" | "c" | 1.0 | 2) => match(v,
    (first: "a" | "b") => first,
    (one: 1.0) => one + 0.5,
    (two: 2) => two + 1,
    (c: "c") => "last");
console.log(literal("a"), literal("b"), literal("c"), literal(1.0), literal(2));
const some = (v: string | double | bigint | boolean) => match(v,
    (empty: "" | 0 | 0.0 | false) => "empty",
    (minus: -1.5 | -1) => "minus",
    (s: string) => s,
    (n: double | bigint) => "number",
    (yes: true) => "yes");
console.log(some(""), some(0.0), some(0), some(false), some(-1.5), some(-1), some("s"), some(5.0), some(5), some(true));

// Records, arrays and functions that the types tell apart.
type Circle = { kind: "circle"; radius: double };
type Square = { kind: "square"; side: double; name?: string };
type Shape = Circle | Square | undefined;
const area = (shape: Shape) => match(shape,
    ({ radius }: Circle) => radius * radius * 3.0,
    (square: Square) => square.side * square.side,
    nothing => 0.0);
console.log(area({ kind: "circle", radius: 1.0 }), area({ kind: "square", side: 2.0 }), area(undefined));
type Mixed = string | null | { x: double } | double[] | (() => double);
const mixed = (v: Mixed) => match(v,
    (f: () => double) => f(),
    (list: double[]) => list.length,
    (o: { x: double }) => o.x,
    rest => rest);
console.log(mixed(() => 1.5), mixed([1.0, 2.0]), mixed({ x: 3.0 }), mixed("text"), mixed(null));
const noDiscriminant = (v: { x: double } | { y: string }) => match(v, ({ x }: { x: double }) => x, ({ y }: { y: string }) => y);
console.log(noDiscriminant({ x: 1.0 }), noDiscriminant({ y: "y" }));
const tuples = (v: [string, double] | [string]) => match(v, ([s]: [string]) => s, ([s, d]: [string, double]) => d);
console.log(tuples(["a", 1.0]), tuples(["a"]));
type Dog = { name: string; bark: string };
type Animal = { name: string };
const pet = (v: Dog | Animal) => match(v, (dog: Dog) => dog.bark, animal => animal);
console.log(pet({ name: "Rex", bark: "woof" }), pet({ name: "Tom" }));
const partly = (v: { k: "a" | "b"; x: double } | { k: "c" } | "a" | null) => match(v,
    (o: { k: "a" | "b" }) => o,
    (n: null | "a") => n,
    c => c.k);
console.log(partly({ k: "a", x: 1.0 }), partly({ k: "c" }), partly("a"), partly(null));

// The value is converted to the type of the handler, and stays as it is for the later ones.
type X = { x: double };
const convert = (v: { x: double; y: string } | double[] | string) => match(v, (s: string) => s, (o: X) => o, list => list);
console.log(convert({ x: 1.0, y: "s" }), convert([1.0]), convert("s"));
const wider = match({ x: 1.0, y: "s" }, (o: X) => o);
console.log(wider);

// The results are converted to the type of the whole expression.
const results = (v: string | double) => match(v, (s: string) => ({ x: 1.0, s }), d => ({ x: d }));
console.log(results("s"), results(2.0));
const expected = (v: string | double): X | "none" => match(v, (s: string) => "none", d => ({ x: d }));
console.log(expected("s"), expected(2.0));
const annotated = (v: string | double) => match(v, (s: string): X => { const o = { x: 1.0, s }; return o; }, d => undefined);
console.log(annotated("s"), annotated(2.0));

// The value is evaluated once.
const read = (v: string | double | bigint) => {
    console.log("read");
    return v;
};
console.log(match(read(1.0), (s: string) => s, (d: double) => d, b => b));
console.log(match(read("s"), (s: string) => s + match(read(1), (b: bigint) => "!", rest => "?"), rest => "other"));
const holder = { v: read(2) };
console.log(match(holder.v, (b: bigint) => b, rest => "other"));

// The result can be used in every place, and handlers can use the variables around them.
const v = read("abc");
const v_1 = "outer";
console.log(match(read("abc"), (s: string) => s + v_1, rest => v_1) === "abcouter", match(v, (s: string) => s.length, rest => 0) + 1);
console.log(match(v, (s: string) => ({ s }), rest => ({ s: "" })).s, [...match(v, (s: string) => [s], rest => [])]);
match(v, (s: string) => console.log(s), rest => console.log("rest"));
match(v, function (s: string) { console.log("function"); }, (rest) => {
    console.log("rest");
});
const recursive = (n: bigint, v: string | double): string => match(v, (s: string) => n > 2 ? s : recursive(n + 1, s + "."), d => "double");
console.log(recursive(0, "s"));

// Generic code: a type that the handler takes whole.
const generic = <T extends { x: double }>(v: T | undefined) => match(v, (u: undefined) => "undefined", rest => rest);
console.log(generic({ x: 1.0, y: "s" }), generic(undefined));

export {};


//// [staticMatch.js]
// `match` calls the first handler whose parameter type the value fits.
import { console as __console } from "./ts-static-runtime.mjs";
const kind = (v) => typeof v === "string" ? ((s) => "string " + s)(v) : typeof v === "number" ? ((d) => d > 1.0 ? "large double" : "double")(v) : typeof v === "bigint" ? ((b) => b > 1n ? "large bigint" : "bigint")(v) : typeof v === "boolean" ? ((b) => b ? "yes" : "no")(v) : v === null ? ((n) => "null")(v) : ((u) => "undefined")(v);
__console.log(kind("a"), kind(1.0), kind(2.5), kind(1), kind(2), kind(true), kind(false), kind(null), kind(undefined));
// The last handler receives whatever is left.
const describe = (v) => typeof v === "string" ? ((s) => BigInt(s.length))(v) : (rest => rest)(v);
const described = describe("abc");
console.log(described, describe(1.5), describe(undefined));
console.log((v_2 => (only => only)(v_2))(1.5));
// Literals, also of a type that stays possible.
const literal = (v) => v === "a" || v === "b" ? ((first) => first)(v) : typeof v === "number" ? ((one) => one + 0.5)(v) : typeof v === "bigint" ? ((two) => two + 1n)(v) : ((c) => "last")(v);
console.log(literal("a"), literal("b"), literal("c"), literal(1.0), literal(2n));
const some = (v) => v === false || v === "" || v === 0 || v === 0n ? ((empty) => "empty")(v) : v === -1.5 || v === -1n ? ((minus) => "minus")(v) : typeof v === "string" ? ((s) => s)(v) : typeof v === "number" || typeof v === "bigint" ? ((n) => "number")(v) : ((yes) => "yes")(v);
__console.log(some(""), some(0.0), some(0), some(false), some(-1.5), some(-1), some("s"), some(5.0), some(5), some(true));
const area = (shape) => typeof shape === "object" && shape.kind === "circle" ? (({ radius }) => radius * radius * 3.0)(shape) : typeof shape === "object" ? ((square) => square.side * square.side)(shape) : (nothing => 0.0)(shape);
console.log(area({ kind: "circle", radius: 1.0 }), area({ kind: "square", side: 2.0 }), area(undefined));
const mixed = (v) => typeof v === "function" ? ((f) => f())(v) : Array.isArray(v) ? ((list) => BigInt(list.length))(v) : v !== null && typeof v === "object" ? ((o) => o.x)(v) : (rest => rest)(v);
__console.log(mixed(() => 1.5), mixed([1.0, 2.0]), mixed({ x: 3.0 }), mixed("text"), mixed(null));
const noDiscriminant = (v) => Object.hasOwn(v, "x") ? (({ x }) => x)(v) : (({ y }) => y)(v);
__console.log(noDiscriminant({ x: 1.0 }), noDiscriminant({ y: "y" }));
const tuples = (v) => v.length <= 1 ? (([s]) => s)(v) : (([s, d]) => d)(v);
__console.log(tuples(["a", 1.0]), tuples(["a"]));
const pet = (v) => Object.hasOwn(v, "bark") ? ((dog) => dog.bark)(v) : (animal => animal)(v);
__console.log(pet({ name: "Rex", bark: "woof" }), pet({ name: "Tom" }));
const partly = (v) => v !== null && typeof v === "object" && (v.k === "a" || v.k === "b") ? ((o) => o)(__convert_1(v)) : v === null || typeof v === "string" ? ((n) => n)(v) : (c => c.k)(v);
console.log(partly({ k: "a", x: 1.0 }), partly({ k: "c" }), partly("a"), partly(null));
const convert = (v) => typeof v === "string" ? ((s) => s)(v) : !Array.isArray(v) ? ((o) => o)(__convert_2(v)) : (list => list)(v);
__console.log(convert({ x: 1.0, y: "s" }), convert([1.0]), convert("s"));
const wider = (v_3 => ((o) => o)(__convert_3(v_3)))({ x: 1.0, y: "s" });
console.log(wider);
// The results are converted to the type of the whole expression.
const results = (v) => typeof v === "string" ? __convert_4(((s) => ({ x: 1.0, s }))(v)) : (d => ({ x: d }))(v);
console.log(results("s"), results(2.0));
const expected = (v) => typeof v === "string" ? ((s) => "none")(v) : (d => ({ x: d }))(v);
console.log(expected("s"), expected(2.0));
const annotated = (v) => typeof v === "string" ? ((s) => { const o = { x: 1.0, s }; return __convert_5(o); })(v) : (d => undefined)(v);
console.log(annotated("s"), annotated(2.0));
// The value is evaluated once.
const read = (v) => {
    console.log("read");
    return v;
};
console.log((v_4 => typeof v_4 === "string" ? ((s) => s)(v_4) : typeof v_4 === "number" ? ((d) => d)(v_4) : (b => b)(v_4))(read(1.0)));
console.log((v_5 => typeof v_5 === "string" ? ((s) => s + (v_6 => typeof v_6 === "bigint" ? ((b) => "!")(v_6) : (rest => "?")(v_6))(read(1)))(v_5) : (rest => "other")(v_5))(read("s")));
const holder = { v: read(2) };
console.log((v_7 => typeof v_7 === "bigint" ? ((b) => b)(v_7) : (rest => "other")(v_7))(holder.v));
// The result can be used in every place, and handlers can use the variables around them.
const v = read("abc");
const v_1 = "outer";
console.log((v_8 => typeof v_8 === "string" ? ((s) => s + v_1)(v_8) : (rest => v_1)(v_8))(read("abc")) === "abcouter", (typeof v === "string" ? ((s) => BigInt(s.length))(v) : (rest => 0n)(v)) + 1n);
__console.log((typeof v === "string" ? ((s) => ({ s }))(v) : (rest => ({ s: "" }))(v)).s, [...typeof v === "string" ? ((s) => [s])(v) : (rest => [])(v)]);
typeof v === "string" ? ((s) => console.log(s))(v) : (rest => console.log("rest"))(v);
typeof v === "string" ? function (s) { console.log("function"); }(v) : ((rest) => {
    console.log("rest");
})(v);
const recursive = (n, v) => typeof v === "string" ? ((s) => n > 2n ? s : recursive(n + 1n, s + "."))(v) : (d => "double")(v);
console.log(recursive(0n, "s"));
// Generic code: a type that the handler takes whole.
const generic = (v) => v === void 0 ? ((u) => "undefined")(v) : (rest => rest)(v);
console.log(generic({ x: 1.0, y: "s" }), generic(undefined));
function __convert_1(v) {
    return { k: v.k };
}
function __convert_2(v) {
    return { x: v.x };
}
function __convert_3(v) {
    return { x: v.x };
}
function __convert_4(v) {
    return { x: v.x };
}
function __convert_5(v) {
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

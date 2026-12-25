//// [tests/cases/static/staticConversionUnions.ts] ////

//// [staticConversionUnions.ts]
// Members that exclude each other are told apart by a difference that JavaScript can observe.

type X = { x: double };
type Shape = { kind: "circle"; radius: double; id: double } | { kind: "square"; side: double; id: double } | { kind: "point" };
type Plain = { kind: "circle"; radius: double } | { kind: "square"; side: double } | { kind: "point" };

const shapes: Shape[] = [{ kind: "circle", radius: 1.0, id: 1.0 }, { kind: "square", side: 2.0, id: 2.0 }, { kind: "point" }];
const plain: Plain[] = shapes;
console.log(plain);

type Value = { x: double; y: string } | { x: double; y: string }[] | (() => { x: double; y: string }) | string | null | undefined;
type Less = X | X[] | (() => X) | string | null | undefined;
const o = { x: 1.0, y: "s" };
const convert = (v: Value): Less => v;
const f = convert(() => o);
const called = (v: Less) => match(v, (f: () => X) => f(), rest => rest);
console.log(called(convert(o)), called(convert([o])), called(f), called(convert("text")), called(convert(null)), called(convert(undefined)));

// Discriminated by the kind of a property, and by nested properties.
type Result = { ok: true; value: { x: double; y: string } } | { ok: false; error: string; code: double };
type Short = { ok: true; value: X } | { ok: false; error: string };
const shorten = (v: Result): Short => v;
console.log(shorten({ ok: true, value: o }), shorten({ ok: false, error: "e", code: 1.0 }));
const shortenSome = (v: Result | undefined | null): Short | undefined | null => v;
console.log(shortenSome(undefined), shortenSome(null), shortenSome({ ok: true, value: o }));
type Deep = { at: { k: 1 }; a: X; z: double } | { at: { k: -1 }; b: X; z: double };
const deep = (v: Deep): { at: { k: 1 }; a: X } | { at: { k: -1 }; b: X } => v;
console.log(deep({ at: { k: 1 }, a: p(), z: 1.0 }), deep({ at: { k: -1 }, b: p(), z: 1.0 }));
function p(): X { return o; }

// A union of literals decides which member the value matches.
const either = (kind: "a" | "b") => {
    const source = { kind, x: 1.0, y: "s" };
    const target: { kind: "a"; x: double } | { kind: "b"; y: string } = source;
    console.log(target);
};
either("a");
either("b");

// All members convert in the same way, or one member keeps everything.
type Dog = { name: string; bark: string };
type Cat = { name: string; purr: string };
type Animal = { name: string };
const toAnimal = (v: Dog | Cat): Animal => v;
const rex: Dog = { name: "Rex", bark: "woof" };
const kept: Dog | Animal = rex;
console.log(toAnimal(rex), kept);

// A copy that is right for one member leaves the other as it is.
const widen = (v: Dog | Animal): Animal => v;
const nested = (v: { pet: Dog | undefined; age: double } | { pet: Animal | undefined }): { pet: Animal | undefined } => v;
const optional = (v: { name?: string; id: double } | Dog): { name?: string } => v;
console.log(widen(rex), widen({ name: "a" }), nested({ pet: rex, age: 1.0 }), nested({ pet: { name: "a" } }), optional({ id: 1.0 }), optional(rex));

// Of several members that a value converts to, one that converts to the others comes before them.
const older = { name: "Rex", bark: "woof", age: 3.0 };
const dog: Dog | Animal = older;
const dogs: (Dog | Animal)[] | undefined = [older];
const three: { x: double; y: string; z: double } | { x: double; y: string } | X = { ...o, w: 1.0 };
const itself = (v: { x: double; y: string; z: double }): { x: double; z: double } | X => v;
const callable: (() => X) | ((v: string) => X) = () => o;
console.log(dog, dogs, three, itself({ ...o, z: 1.0 }), callable("s"));

// Several members give the same result.
const same: { x: double; z?: string } | { x: double; z?: double } = o;
console.log(same);

// The parts of a record with a union of literals.
const parts = (kind: "a" | "b"): { kind: "a"; x: double; y: string } | { kind: "a"; x: double } | { kind: "b" } => {
    const source = { kind, x: 1.0, y: "s", z: 1.0 };
    return source;
};
const whole = (v: { kind: "a" | "b"; x: double; y: string }): { kind: "a" } | { kind: "a" | "b"; x: double } => v;
console.log(parts("a"), parts("b"), whole({ kind: "a", x: 1.0, y: "s" }));

// Members of the source that differ only in the properties they declare.
type Declared = { x: double; a: string } | { y: string; b: string };
const declared = (v: Declared): X | { y: string } => v;
const declaredOrNot = (v: Declared | string | null | undefined): X | { y: string } | string | null | undefined => v;
const optionalOther = (v: { x: double; toString: string } | { y: string; b?: string }): X | { y: string } => v;
const inside = (v: { in: Declared; n: double }): { in: X | { y: string } } => v;
type Without = { f: { x: double; y: string } };
type With = { f: { x: double; y: string }; g: string };
const onlyOne = (v: With | Without): With | { f: X } => v;
console.log(declared({ x: 1.0, a: "a" }), declared({ y: "y", b: "b" }), declaredOrNot(null), declaredOrNot("s"), declaredOrNot({ y: "y", b: "b" }));
console.log(optionalOther({ x: 1.0, toString: "s" }), optionalOther({ y: "y", b: "b" }), inside({ in: { x: 1.0, a: "a" }, n: 1.0 }));
console.log(onlyOne({ f: o }), onlyOne({ f: o, g: "g" }));

export {};


//// [staticConversionUnions.js]
// Members that exclude each other are told apart by a difference that JavaScript can observe.
import { console as __console } from "./ts-static-runtime.mjs";
const shapes = [{ kind: "circle", radius: 1.0, id: 1.0 }, { kind: "square", side: 2.0, id: 2.0 }, { kind: "point" }];
const plain = __convert_1(shapes);
console.log(plain);
const o = { x: 1.0, y: "s" };
const convert = (v) => __convert_5(v);
const f = convert(() => o);
const called = (v) => typeof v === "function" ? ((f) => f())(v) : (rest => rest)(v);
__console.log(called(convert(o)), called(convert([o])), called(f), called(convert("text")), called(convert(null)), called(convert(undefined)));
const shorten = (v) => __convert_11(v);
console.log(shorten({ ok: true, value: o }), shorten({ ok: false, error: "e", code: 1.0 }));
const shortenSome = (v) => __convert_15(v);
console.log(shortenSome(undefined), shortenSome(null), shortenSome({ ok: true, value: o }));
const deep = (v) => __convert_16(v);
console.log(deep({ at: { k: 1n }, a: p(), z: 1.0 }), deep({ at: { k: -1n }, b: p(), z: 1.0 }));
function p() { return __convert_19(o); }
// A union of literals decides which member the value matches.
const either = (kind) => {
    const source = { kind, x: 1.0, y: "s" };
    const target = __convert_20(source);
    console.log(target);
};
either("a");
either("b");
const toAnimal = (v) => __convert_23(v);
const rex = { name: "Rex", bark: "woof" };
const kept = rex;
console.log(toAnimal(rex), kept);
// A copy that is right for one member leaves the other as it is.
const widen = (v) => __convert_23(v);
const nested = (v) => __convert_24(v);
const optional = (v) => __convert_26(v);
console.log(widen(rex), widen({ name: "a" }), nested({ pet: rex, age: 1.0 }), nested({ pet: { name: "a" } }), optional({ id: 1.0 }), optional(rex));
// Of several members that a value converts to, one that converts to the others comes before them.
const older = { name: "Rex", bark: "woof", age: 3.0 };
const dog = __convert_27(older);
const dogs = __convert_28([older]);
const three = __convert_29({ ...o, w: 1.0 });
const itself = (v) => __convert_30(v);
const callable = __convert_31(() => o);
console.log(dog, dogs, three, itself({ ...o, z: 1.0 }), callable("s"));
// Several members give the same result.
const same = __convert_32(o);
console.log(same);
// The parts of a record with a union of literals.
const parts = (kind) => {
    const source = { kind, x: 1.0, y: "s", z: 1.0 };
    return __convert_33(source);
};
const whole = (v) => __convert_36(v);
console.log(parts("a"), parts("b"), whole({ kind: "a", x: 1.0, y: "s" }));
const declared = (v) => __convert_37(v);
const declaredOrNot = (v) => __convert_40(v);
const optionalOther = (v) => __convert_42(v);
const inside = (v) => __convert_45(v);
const onlyOne = (v) => __convert_48(v);
console.log(declared({ x: 1.0, a: "a" }), declared({ y: "y", b: "b" }), declaredOrNot(null), declaredOrNot("s"), declaredOrNot({ y: "y", b: "b" }));
console.log(optionalOther({ x: 1.0, toString: "s" }), optionalOther({ y: "y", b: "b" }), inside({ in: { x: 1.0, a: "a" }, n: 1.0 }));
console.log(onlyOne({ f: o }), onlyOne({ f: o, g: "g" }));
function __convert_1(v) {
    return v.map(__convert_2);
}
function __convert_2(v) {
    return v.kind === "circle" ? __convert_4(v) : v.kind === "square" ? __convert_3(v) : v;
}
function __convert_3(v) {
    return { kind: v.kind, side: v.side };
}
function __convert_4(v) {
    return { kind: v.kind, radius: v.radius };
}
function __convert_5(v) {
    return !Array.isArray(v) && typeof v === "object" && v !== null ? __convert_10(v) : Array.isArray(v) ? __convert_8(v) : typeof v === "function" ? __convert_6(v) : v;
}
function __convert_6(f) {
    return () => __convert_7(f());
}
function __convert_7(v) {
    return { x: v.x };
}
function __convert_8(v) {
    return v.map(__convert_9);
}
function __convert_9(v) {
    return { x: v.x };
}
function __convert_10(v) {
    return { x: v.x };
}
function __convert_11(v) {
    return v.ok === true ? __convert_13(v) : __convert_12(v);
}
function __convert_12(v) {
    return { ok: v.ok, error: v.error };
}
function __convert_13(v) {
    return { ok: v.ok, value: __convert_14(v.value) };
}
function __convert_14(v) {
    return { x: v.x };
}
function __convert_15(v) {
    return typeof v === "object" && v !== null && v.ok === true ? __convert_13(v) : typeof v === "object" && v !== null ? __convert_12(v) : v;
}
function __convert_16(v) {
    return v.at?.k === 1n ? __convert_18(v) : __convert_17(v);
}
function __convert_17(v) {
    return { at: v.at, b: v.b };
}
function __convert_18(v) {
    return { at: v.at, a: v.a };
}
function __convert_19(v) {
    return { x: v.x };
}
function __convert_20(v) {
    return v.kind === "a" ? __convert_22(v) : __convert_21(v);
}
function __convert_21(v) {
    return { kind: v.kind, y: v.y };
}
function __convert_22(v) {
    return { kind: v.kind, x: v.x };
}
function __convert_23(v) {
    return { name: v.name };
}
function __convert_24(v) {
    return { pet: __convert_25(v.pet) };
}
function __convert_25(v) {
    return typeof v === "object" ? __convert_23(v) : v;
}
function __convert_26(v) {
    return { ...(Object.hasOwn(v, "name") && { name: v.name }) };
}
function __convert_27(v) {
    return { name: v.name, bark: v.bark };
}
function __convert_28(v) {
    return v.map(__convert_27);
}
function __convert_29(v) {
    return { x: v.x, y: v.y };
}
function __convert_30(v) {
    return { x: v.x, z: v.z };
}
function __convert_31(f) {
    return Object.defineProperty(() => __convert_19(f()), "label", { value: 0 });
}
function __convert_32(v) {
    return { x: v.x };
}
function __convert_33(v) {
    return v.kind === "a" ? __convert_35(v) : __convert_34(v);
}
function __convert_34(v) {
    return { kind: v.kind };
}
function __convert_35(v) {
    return { kind: v.kind, x: v.x, y: v.y };
}
function __convert_36(v) {
    return { kind: v.kind, x: v.x };
}
function __convert_37(v) {
    return Object.hasOwn(v, "x") ? __convert_39(v) : __convert_38(v);
}
function __convert_38(v) {
    return { y: v.y };
}
function __convert_39(v) {
    return { x: v.x };
}
function __convert_40(v) {
    return typeof v === "object" && v !== null && Object.hasOwn(v, "x") ? __convert_39(v) : typeof v === "object" && v !== null ? __convert_41(v) : v;
}
function __convert_41(v) {
    return { y: v.y };
}
function __convert_42(v) {
    return Object.hasOwn(v, "x") ? __convert_44(v) : __convert_43(v);
}
function __convert_43(v) {
    return { y: v.y };
}
function __convert_44(v) {
    return { x: v.x };
}
function __convert_45(v) {
    return { in: __convert_46(v.in) };
}
function __convert_46(v) {
    return Object.hasOwn(v, "x") ? __convert_39(v) : __convert_47(v);
}
function __convert_47(v) {
    return { y: v.y };
}
function __convert_48(v) {
    return !Object.hasOwn(v, "g") ? __convert_49(v) : v;
}
function __convert_49(v) {
    return { f: __convert_50(v.f) };
}
function __convert_50(v) {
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

//// [tests/cases/static/staticEmptyList.ts] ////

//// [staticEmptyList.ts]
// `[]` has the type `[]`, as `3` has the type `3`. It converts to every list and to every tuple without required elements.


export {};

type Named = { id: bigint; name: string };
type F = () => string;
type G = () => bigint;

// Variables and records
const empty = [];
const names: string[] = empty;
const text = match(empty, (_: []) => "empty");
const state = { items: [] };
const same: { items: [] } = state;
const numbers: { items: double[] } = state;
const optional: [string?] = empty;
const dictionary: { [name: string]: string[] } = { a: empty, ...{ b: [] } };
const functions: F[] | G[] = empty;
const { items } = state;
const later: { items: string[]; n: bigint } = { ...{ items: [], n: 1 }, items: ["x"] };
console.log("variables", names, text, same, numbers, optional, dictionary, functions.length, items, later);

// Nested lists
type Tree = { value: bigint; children: Tree[] };
const leaf = { value: 1, children: [] };
const tree: Tree = { value: 2, children: [leaf, { value: 3, children: [leaf] }] };
const nested = [[], [1]];
const nestedLater = [["x"], []];
const onlyEmpty = [[], []];
const lists: bigint[][] = nested;
const texts: string[][] = onlyEmpty;
const records = [{ list: [] }, { list: ["x"] }];
console.log("nested", tree, lists, nestedLater, texts, records);

// Choices, spreads and reads
const choose = (use: boolean) => use ? [] : ["x"];
const chosen: string[] = choose(true);
const orEmpty = (list: string[] | undefined) => list ?? [];
const branches = (use: boolean) => { if (use) { return []; } return [1]; };
const result = () => [];
const ofResult: string[] = result();
const withDefault = ({ list = [] }: { list?: string[] }): string[] => list;
const spread = [...empty, 1, ...[]];
const spreadEmpty: string[] = [...empty, ...[]];
console.log("choices", chosen, choose(false), orEmpty(undefined), orEmpty(["y"]), branches(true), branches(false), ofResult);
console.log("spreads", withDefault({}), spread, spreadEmpty, empty.length, empty.map(x => 1));

// Equality
const xs = ["x"];
console.log("equality", empty === [], xs === [], names === empty, state === { items: [] }, numbers === state);

// Type arguments: a type parameter isn't widened to its constraint.
const sorted = <T extends { id: bigint }>(list: T[]): T[] => list;
const direct: Named[] = sorted([]);
const variable = sorted([]);
const throughVariable: Named[] = variable;
const ofVariable: Named[] = sorted(empty);
const identity = <T>(value: T): T => value;
const inferred: [] = identity([]);
const explicit: string[] = identity<string[]>([]);
const both = <T>(a: T[], b: T[]): T[] => [...a, ...b];
const pair = <T>(a: T, b: T): T[] => [a, b];
const keep = <T extends { list: string[] }>(value: T): T => value;
const constrained = <T extends string[]>(value: T): T => value;
const none = <T>(values: T[]) => match(values, (_: []) => [], ([first, ...rest]: [T, ...T[]]) => rest);
const fold = <T, R>(values: T[], start: R, f: (result: R, value: T) => R): R =>
    match(values, ([first, ...rest]: [T, ...T[]]) => fold(rest, f(start, first), f), _ => start);
console.log("type arguments", direct, throughVariable, ofVariable, inferred, explicit, both([], ["x"]), both([], []), pair([], [1]));
console.log("constraints", keep({ list: [] }), constrained([]), none(["a", "b"]), none<string>([]), fold<bigint, bigint[]>([1, 2], [], (list, n) => [...list, n]));

// `match`
const first = (list: string[]): string => match(list, (_: []) => "nothing", ([first, ...rest]: [string, ...string[]]) => first);
const handlers = (value: null | string) => match(value, (n: null) => [], (s: string) => [s]);
const generic = <T>(value: T): string => match(value, (_: []) => "empty", rest => "other");
console.log("match", first([]), first(empty), first(["a"]), handlers(null), handlers("x"), generic([]), generic(empty), generic(["x"]), match([], (list: string[]) => list.length));


//// [staticEmptyList.js]
// `[]` has the type `[]`, as `3` has the type `3`. It converts to every list and to every tuple without required elements.
import { equal as __equal } from "./ts-static-runtime.mjs";
// Variables and records
const empty = [];
const names = empty;
const text = ((_) => "empty")(empty);
const state = { items: [] };
const same = state;
const numbers = state;
const optional = empty;
const dictionary = { a: empty, ...{ b: [] } };
const functions = empty;
const { items } = state;
const later = { ...{ items: [], n: 1n }, items: ["x"] };
console.log("variables", names, text, same, numbers, optional, dictionary, BigInt(functions.length), items, later);
const leaf = { value: 1n, children: [] };
const tree = { value: 2n, children: [leaf, { value: 3n, children: [leaf] }] };
const nested = [[], [1n]];
const nestedLater = [["x"], []];
const onlyEmpty = [[], []];
const lists = nested;
const texts = onlyEmpty;
const records = [{ list: [] }, { list: ["x"] }];
console.log("nested", tree, lists, nestedLater, texts, records);
// Choices, spreads and reads
const choose = (use) => use ? [] : ["x"];
const chosen = choose(true);
const orEmpty = (list) => list ?? [];
const branches = (use) => { if (use) {
    return [];
} return [1n]; };
const result = () => [];
const ofResult = result();
const withDefault = ({ list = [] }) => list;
const spread = [...empty, 1n, ...[]];
const spreadEmpty = [...empty, ...[]];
console.log("choices", chosen, choose(false), orEmpty(undefined), orEmpty(["y"]), branches(true), branches(false), ofResult);
console.log("spreads", withDefault({}), spread, spreadEmpty, BigInt(empty.length), empty.map(x => 1n));
// Equality
const xs = ["x"];
console.log("equality", __equal(empty, []), __equal(xs, []), __equal(names, empty), __equal(state, { items: [] }), __equal(numbers, state));
// Type arguments: a type parameter isn't widened to its constraint.
const sorted = (list) => list;
const direct = sorted([]);
const variable = sorted([]);
const throughVariable = variable;
const ofVariable = sorted(empty);
const identity = (value) => value;
const inferred = identity([]);
const explicit = identity([]);
const both = (a, b) => [...a, ...b];
const pair = (a, b) => [a, b];
const keep = (value) => value;
const constrained = (value) => value;
const none = (values) => values.length <= 0 ? ((_) => [])(values) : (([first, ...rest]) => rest)(values);
const fold = (values, start, f) => values.length > 0 ? (([first, ...rest]) => fold(rest, f(start, first), f))(values) : (_ => start)(values);
console.log("type arguments", direct, throughVariable, ofVariable, inferred, explicit, both([], ["x"]), both([], []), pair([], [1n]));
console.log("constraints", keep({ list: [] }), constrained([]), none(["a", "b"]), none([]), fold([1n, 2n], [], (list, n) => [...list, n]));
// `match`
const first = (list) => list.length <= 0 ? ((_) => "nothing")(list) : (([first, ...rest]) => first)(list);
const handlers = (value) => value === null ? ((n) => [])(value) : ((s) => [s])(value);
const generic = (value) => Array.isArray(value) && value.length <= 0 ? ((_) => "empty")(value) : (rest => "other")(value);
console.log("match", first([]), first(empty), first(["a"]), handlers(null), handlers("x"), generic([]), generic(empty), generic(["x"]), (v_1 => ((list) => BigInt(list.length))(v_1))([]));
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

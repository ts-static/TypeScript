//// [tests/cases/static/staticConsole.ts] ////

//// [staticConsole.ts]
// `console.log` prints every value that isn't a function and contains none. A `%` in a text has no special meaning.

const user = "100%d";
const show = (text: string, n: double): void => {
    console.log(text);
    console.log(text, 5);
    console.log(`${n}%`, n);
    console.log(n, text);
};
show("%s %o %%", 1.5);
console.log(user, 5);
console.log("100%", { a: 1 }, "%d", 5);
console.log("plain", 5, user);
const union = (v: string | { x: bigint } | bigint | undefined): void => console.log(v, "x");
union("%s");
union({ x: 1 });
union(3);
union(undefined);
const px = (text: `${double}px`, share: `${double}%`): void => {
    console.log(text, 1);
    console.log(share, 1);
};
px("5px", "5%");
const generic = <T extends Printable>(v: T): void => console.log(v, "x");
generic("%s");
generic({ x: 1.5 });
console.log();
console.log(...["%d", "a"]);

// `console` and `log` as values.
const { log } = console;
log("%d", 1);
const print: (...values: Printable[]) => void = console.log;
print("%d %%", 1);
for (const text of ["%d", "b"]) console["log"](text, text);

// All kinds of values.
type Tree = { value: double; label?: string; children: Tree[] };
const tree: Tree = { value: 1.5, children: [{ value: 2.0, label: "leaf", children: [] }] };
const price: decimal = 1.10;
console.log(null, undefined, true, 1, 1.5, price, "a", new Error("e"));
console.log(tree, [tree.children], { price, error: new Error("e") }, [undefined, null]);
const decoded = JSON.parse("{ \"a\": [1.50, null] }");
console.log(decoded);

// The type of a parameter doesn't change what a literal means.
const add = <T>(a: T, b: T): T[] => [a, b];
console.log(add(1.5, 2), [1.5, 2], { x: [1.5, 2] });
const list = [1.5, 2];
console.log(list);

export {};


//// [staticConsole.js]
// `console.log` prints every value that isn't a function and contains none. A `%` in a text has no special meaning.
import { Error as __Error, JSON as __JSON, console as __console, toDecimal as __toDecimal } from "./ts-static-runtime.mjs";
const user = "100%d";
const show = (text, n) => {
    console.log(text);
    __console.log(text, 5n);
    __console.log(`${n}%`, n);
    console.log(n, text);
};
show("%s %o %%", 1.5);
__console.log(user, 5n);
__console.log("100%", { a: 1n }, "%d", 5n);
console.log("plain", 5n, user);
const union = (v) => __console.log(v, "x");
union("%s");
union({ x: 1n });
union(3n);
union(undefined);
const px = (text, share) => {
    console.log(text, 1n);
    __console.log(share, 1n);
};
px("5px", "5%");
const generic = (v) => __console.log(v, "x");
generic("%s");
generic({ x: 1.5 });
console.log();
__console.log(...["%d", "a"]);
// `console` and `log` as values.
const { log } = __console;
log("%d", 1n);
const print = __console.log;
print("%d %%", 1n);
for (const text of ["%d", "b"])
    __console["log"](text, text);
const tree = { value: 1.5, children: [{ value: 2.0, label: "leaf", children: [] }] };
const price = __toDecimal(1.10);
console.log(null, undefined, true, 1n, 1.5, price, "a", new __Error("e"));
console.log(tree, [tree.children], { price, error: new __Error("e") }, [undefined, null]);
const decoded = __JSON.parse("{ \"a\": [1.50, null] }");
console.log(decoded);
// The type of a parameter doesn't change what a literal means.
const add = (a, b) => [a, b];
console.log(add(1.5, 2), [1.5, 2], { x: [1.5, 2] });
const list = [1.5, 2];
console.log(list);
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

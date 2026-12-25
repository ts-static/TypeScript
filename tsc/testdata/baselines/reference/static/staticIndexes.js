//// [tests/cases/static/staticIndexes.ts] ////

//// [staticIndexes.ts]
// Indexes and `length` are `bigint`, and plain numbers in the emitted code where possible.
const xs = ["a", "b", "c"];
const i: bigint = 1;
console.log(xs[0], xs[i], xs[i + 1], xs[xs.length - 1], xs[(xs.length) - (1 + 1)]);
console.log(xs[-1], xs[-i], xs[3], xs[9007199254740993], xs.length, xs.length === 3, xs["length"]);
const get = (values: string[], index: bigint): string | undefined => values[index];
console.log(get(xs, 2), get(xs, -1), get(xs, 9007199254740992 * 4096));

const text = "text";
console.log(text[0], text[text.length - 1], text[-1], text.length);

// A literal index gives the element type of a tuple.
const pair: [string, boolean] = ["a", true];
const first: string = pair[0];
const one = 1;
const second: boolean = pair[one];
const two: 2 = pair.length;
const asDouble: double = pair.length;
console.log(first, second, two, asDouble);
type First = (typeof pair)[0];
type Element = (typeof xs)[bigint];
const typed: [First, Element] = ["a", "b"];
console.log(typed);

const optional = (values?: string[]): bigint | undefined => values?.length;
const optionalElement = (values?: string[]): string | undefined => values?.[0];
console.log(optional(xs), optional(), optionalElement(xs), optionalElement());
const sizes = (v: string | string[]): bigint => v.length;
console.log(sizes("four"), sizes(xs));
const generic = <T extends string[]>(v: T, index: bigint): [bigint, string | undefined, string | undefined] => [v.length, v[0], v[index]];
console.log(generic(xs, 1));

// The length of a tuple tells the members of a union apart.
const byLength = (v: [string] | [string, bigint]): string => v.length === 2 ? `${v[0]} ${v[1]}` : v[0];
console.log(byLength(["a"]), byLength(["b", 5]));

// The elements are converted after the access.
const points: { x: double; y: double }[] = [{ x: 1, y: 2 }];
const point: { x: double } | undefined = points[points.length - 1];
console.log(point);

// Dictionaries with `double` keys.
const byDouble: { [key: double]: string } = { "1.5": "a", "2": "b" };
console.log(byDouble[1.5], byDouble[2]);

// An own property called `length` is an ordinary one.
const own = { length: 5 };
console.log(own.length);


//// [staticIndexes.js]
import { console as __console } from "./ts-static-runtime.mjs";
// Indexes and `length` are `bigint`, and plain numbers in the emitted code where possible.
const xs = ["a", "b", "c"];
const i = 1n;
__console.log(xs[0], xs[Number(i)], xs[Number(i + 1n)], xs[xs.length - 1], xs[(xs.length) - (1 + 1)]);
__console.log(xs[-1], xs[Number(-i)], xs[3], xs[9007199254740993], BigInt(xs.length), BigInt(xs.length) === 3n, BigInt(xs["length"]));
const get = (values, index) => values[Number(index)];
__console.log(get(xs, 2n), get(xs, -1n), get(xs, 9007199254740992n * 4096n));
const text = "text";
__console.log(text[0], text[text.length - 1], text[-1], BigInt(text.length));
// A literal index gives the element type of a tuple.
const pair = ["a", true];
const first = pair[0];
const one = 1n;
const second = pair[Number(one)];
const two = BigInt(pair.length);
const asDouble = pair.length;
__console.log(first, second, two, asDouble);
const typed = ["a", "b"];
console.log(typed);
const optional = (values) => __convert_1(values?.length);
const optionalElement = (values) => values?.[0];
console.log(optional(xs), optional(), optionalElement(xs), optionalElement());
const sizes = (v) => BigInt(v.length);
console.log(sizes("four"), sizes(xs));
const generic = (v, index) => [BigInt(v.length), v[0], v[Number(index)]];
console.log(generic(xs, 1n));
// The length of a tuple tells the members of a union apart.
const byLength = (v) => BigInt(v.length) === 2n ? `${v[0]} ${v[1]}` : v[0];
__console.log(byLength(["a"]), byLength(["b", 5n]));
// The elements are converted after the access.
const points = [{ x: 1, y: 2 }];
const point = __convert_2(points[points.length - 1]);
console.log(point);
// Dictionaries with `double` keys.
const byDouble = { "1.5": "a", "2": "b" };
__console.log(byDouble[1.5], byDouble[2]);
// An own property called `length` is an ordinary one.
const own = { length: 5n };
console.log(own.length);
function __convert_1(v) {
    return v === void 0 ? v : BigInt(v);
}
function __convert_2(v) {
    return typeof v === "object" ? __convert_3(v) : v;
}
function __convert_3(v) {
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

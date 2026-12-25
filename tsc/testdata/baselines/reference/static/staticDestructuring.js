//// [tests/cases/static/staticDestructuring.ts] ////

//// [staticDestructuring.ts]
// Variables from one destructuring narrow each other, because a value belongs to exactly one member of a union.

type Shape = { kind: "circle"; radius: double } | { kind: "square"; side: string };
const area = (v: Shape): double | string => {
    const { kind } = v;
    return kind === "circle" ? v.radius : v.side;
};
type Result = { ok: true; value: string } | { ok: false; value: double };
const show = ({ ok, value }: Result): string => ok ? value : "failed";
const local = (v: Result): string => {
    const { ok, value } = v;
    if (!ok) return "failed";
    return value;
};
console.log(area({ kind: "circle", radius: 1.5 }), show({ ok: true, value: "a" }), local({ ok: false, value: 2.5 }));

// Tuples.
type Pair = ["text", string] | ["size", double];
const pair = ([kind, value]: Pair): string => kind === "text" ? value : "size";
console.log(pair(["text", "b"]), pair(["size", 1.5]));

// No single property tells all members apart.
type Event = { type: "key"; data: string } | { type: "move"; data: double; x?: "l" } | { type: "move"; data: boolean; y?: "u" };
const event = ({ type, data }: Event): string => type === "key" ? data : "move";
const move = ({ type, data }: Event): double | boolean => type === "move" ? data : false;
console.log(event({ type: "key", data: "c" }), move({ type: "move", data: 2.5 }));

// A property that only one member requires.
type Both = { x: "a"; y?: "s" } | { y: "b"; x?: "t" };
const both = ({ x, y }: Both): "t" | "none" | undefined => y === "b" ? x : "none";
console.log(both({ y: "b" }), both({ y: "b", x: "t" }), both({ x: "a" }));

// A test on one variable also narrows the value that it was read from.
const source = (v: Result): string => {
    const { ok } = v;
    return ok ? v.value : "failed";
};
console.log(source({ ok: true, value: "d" }));

export {};


//// [staticDestructuring.js]
// Variables from one destructuring narrow each other, because a value belongs to exactly one member of a union.
import { console as __console } from "./ts-static-runtime.mjs";
const area = (v) => {
    const { kind } = v;
    return kind === "circle" ? v.radius : v.side;
};
const show = ({ ok, value }) => ok ? value : "failed";
const local = (v) => {
    const { ok, value } = v;
    if (!ok)
        return "failed";
    return value;
};
__console.log(area({ kind: "circle", radius: 1.5 }), show({ ok: true, value: "a" }), local({ ok: false, value: 2.5 }));
const pair = ([kind, value]) => kind === "text" ? value : "size";
__console.log(pair(["text", "b"]), pair(["size", 1.5]));
const event = ({ type, data }) => type === "key" ? data : "move";
const move = ({ type, data }) => type === "move" ? data : false;
__console.log(event({ type: "key", data: "c" }), move({ type: "move", data: 2.5 }));
const both = ({ x, y }) => y === "b" ? x : "none";
console.log(both({ y: "b" }), both({ y: "b", x: "t" }), both({ x: "a" }));
// A test on one variable also narrows the value that it was read from.
const source = (v) => {
    const { ok } = v;
    return ok ? v.value : "failed";
};
console.log(source({ ok: true, value: "d" }));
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

//// [tests/cases/static/staticInferredAny.ts] ////

//// [implicit.ts]
const f = (x) => x;
const g = [];
const h = g[0];
const i = () => i();
const { missing } = {};
const j = 1;
j();
({ x: 1 })();
new j();

// A type parameter that can't be inferred.
//// [parameters.ts]
const none = <T>(v?: T): T | undefined => v;
const list = <T>(): T[] => [];
const callback = <T>(f: (x: T) => void): double => 1;
const pair = <A, B>(a: A, b?: B): [A, B | undefined] => [a, b];
const unused = <T>(): double => 1;
none();
const a = list();
callback(x => { const y = x; });
pair(1);
console.log(unused());

const text: string[] = list();
const constrained = <T extends { x: double }>(v?: T): T | undefined => v;
const withDefault = <T = string>(v?: T): T | undefined => v;
console.log(none(1), none<string>(), list<double>(), callback((x: double) => {}), pair(1, "s"), text);
console.log(constrained(), withDefault());

// Inside another type. Nothing else reports this one.
//// [nested.ts]
function rest({ prop = {}, ...others }) { return prop; }
export const viaRest = rest({ prop: {} });

// `any` in another file is reported only there.
//// [imported.ts]
export const missingName = notDefined;
//// [importing.ts]
import { missingName } from "./imported.js";
console.log(missingName, missingName.x, [missingName]);

// The types of the library contain no `unknown`.
//// [library.ts]
type Parameters<F> = F extends (...values: infer A) => infer R ? A : never;
const values: Parameters<typeof console.log> = [1];
const first = values[0];
const print = console.log;
print(1);
export {};


//// [implicit.js]
const f = (x) => x;
const g = [];
const h = g[0];
const i = () => i();
const { missing } = {};
const j = 1n;
j();
({ x: 1n })();
new j();
export {};
// A type parameter that can't be inferred.
//// [parameters.js]
const none = (v) => v;
const list = () => [];
const callback = (f) => 1;
const pair = (a, b) => [a, b];
const unused = () => 1;
none();
const a = list();
callback(x => { const y = x; });
pair(1n);
console.log(unused());
const text = list();
const constrained = (v) => v;
const withDefault = (v) => v;
console.log(none(1n), none(), list(), callback((x) => { }), pair(1n, "s"), text);
console.log(constrained(), withDefault());
export {};
// Inside another type. Nothing else reports this one.
//// [nested.js]
function rest({ prop = {}, ...others }) { return prop; }
export const viaRest = rest({ prop: {} });
// `any` in another file is reported only there.
//// [imported.js]
export const missingName = notDefined;
//// [importing.js]
import { console as __console } from "./ts-static-runtime.mjs";
import { missingName } from "./imported.js";
__console.log(missingName, missingName.x, [missingName]);
// The types of the library contain no `unknown`.
//// [library.js]
import { console as __console } from "./ts-static-runtime.mjs";
const values = [1n];
const first = values[0];
const print = __console.log;
print(1n);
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

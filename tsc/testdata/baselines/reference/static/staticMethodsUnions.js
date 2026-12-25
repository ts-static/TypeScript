//// [tests/cases/static/staticMethodsUnions.ts] ////

//// [staticMethodsUnions.ts]
// A function that is stored in a record isn't a method. It isn't bound, and keeps its label.


export {};

type Same = string | { toUpperCase: () => string; };
const readSame = (v: Same): () => string => v.toUpperCase;
const callSame = (v: Same): string => v.toUpperCase();
const destructureSame = ({ toUpperCase }: Same): string => toUpperCase();
const record = { toUpperCase: () => "record" };
console.log(readSame("abc")(), readSame(record)());
console.log(callSame("abc"), callSame(record));
console.log(destructureSame("abc"), destructureSame(record));

// The type of the result is a union of functions, which need labels.
type Other = string | { toUpperCase: () => bigint; };
const show = (f: (() => string) | (() => bigint)): string =>
    match(f, (f: () => string) => "string " + f(), (f: () => bigint) => "bigint " + `${f() + 1}`);
const readOther = (v: Other): string => show(v.toUpperCase);
const callOther = (v: Other): string | bigint => v.toUpperCase();
const destructureOther = ({ toUpperCase }: Other): string => show(toUpperCase);
const other = { toUpperCase: () => 3 };
console.log(readOther("abc"), readOther(other));
console.log(callOther("abc"), callOther(other));
console.log(destructureOther("abc"), destructureOther(other));

// The function in the record has a label of its own.
type Labelled = string | { toUpperCase: (() => bigint) | (() => string); };
const readLabelled = (v: Labelled): string => show(v.toUpperCase);
const destructureLabelled = ({ toUpperCase }: Labelled): string => show(toUpperCase);
console.log(readLabelled("abc"), readLabelled({ toUpperCase: () => 3 }), readLabelled({ toUpperCase: () => "x" }));
console.log(destructureLabelled("abc"), destructureLabelled({ toUpperCase: () => 3 }), destructureLabelled({ toUpperCase: () => "x" }));

// Each function gets only the properties that it declares.
type Taking = string | { toUpperCase: (p?: { x: bigint; }) => string; };
const callTaking = (v: Taking): string => v.toUpperCase();
console.log(callTaking("abc"), callTaking({ toUpperCase: p => p === undefined ? "none" : "some" }));


//// [staticMethodsUnions.js]
// A function that is stored in a record isn't a method. It isn't bound, and keeps its label.
import { console as __console } from "./ts-static-runtime.mjs";
const readSame = (v) => __bind_1(v, "toUpperCase");
const callSame = (v) => v.toUpperCase();
const destructureSame = (p_1) => {
    const { toUpperCase } = __convert_1(p_1);
    return toUpperCase();
};
const record = { toUpperCase: () => "record" };
__console.log(readSame("abc")(), readSame(record)());
__console.log(callSame("abc"), callSame(record));
__console.log(destructureSame("abc"), destructureSame(record));
const show = (f) => f.label === 0 ? ((f) => "string " + f())(f) : ((f) => "bigint " + `${f() + 1n}`)(f);
const readOther = (v) => show(__bind_1(__convert_3(v), "toUpperCase"));
const callOther = (v) => __convert_6(v).toUpperCase();
const destructureOther = (p_2) => {
    const { toUpperCase } = __convert_9(p_2);
    return show(toUpperCase);
};
const other = { toUpperCase: () => 3n };
__console.log(readOther("abc"), readOther(other));
__console.log(callOther("abc"), callOther(other));
__console.log(destructureOther("abc"), destructureOther(other));
const readLabelled = (v) => show(__bind_1(__convert_12(v), "toUpperCase"));
const destructureLabelled = (p_3) => {
    const { toUpperCase } = __convert_16(p_3);
    return show(toUpperCase);
};
__console.log(readLabelled("abc"), readLabelled(__convert_19({ toUpperCase: () => 3n })), readLabelled(__convert_20({ toUpperCase: () => "x" })));
__console.log(destructureLabelled("abc"), destructureLabelled(__convert_21({ toUpperCase: () => 3n })), destructureLabelled(__convert_22({ toUpperCase: () => "x" })));
const callTaking = (v) => __convert_26(__bind_1(__convert_23(v), "toUpperCase"))();
__console.log(callTaking("abc"), callTaking({ toUpperCase: p => p === undefined ? "none" : "some" }));
function __bind_1(v, name) {
    const f = v?.[name];
    return f === void 0 || Object.hasOwn(v, name) ? f : f.bind(v);
}
function __convert_1(v) {
    return typeof v === "string" ? __convert_2(v) : v;
}
function __convert_2(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_3(v) {
    return typeof v === "string" ? __convert_5(v) : __convert_4(v);
}
function __convert_4(v) {
    return { toUpperCase: __label_1(v.toUpperCase, 1) };
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_5(v) {
    return { toUpperCase: __label_1(__bind_1(v, "toUpperCase"), 0) };
}
function __convert_6(v) {
    return typeof v === "string" ? __convert_8(v) : __convert_7(v);
}
function __convert_7(v) {
    return { toUpperCase: __label_1(v.toUpperCase, 1) };
}
function __convert_8(v) {
    return { toUpperCase: __label_1(__bind_1(v, "toUpperCase"), 0) };
}
function __convert_9(v) {
    return typeof v === "string" ? __convert_11(v) : __convert_10(v);
}
function __convert_10(v) {
    return { toUpperCase: __label_1(v.toUpperCase, 1) };
}
function __convert_11(v) {
    return { toUpperCase: __label_1(__bind_1(v, "toUpperCase"), 0) };
}
function __convert_12(v) {
    return typeof v === "string" ? __convert_15(v) : __convert_13(v);
}
function __convert_13(v) {
    return { toUpperCase: __convert_14(v.toUpperCase) };
}
function __convert_14(v) {
    return v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
function __convert_15(v) {
    return { toUpperCase: __label_1(__bind_1(v, "toUpperCase"), 0) };
}
function __convert_16(v) {
    return typeof v === "string" ? __convert_18(v) : __convert_17(v);
}
function __convert_17(v) {
    return { toUpperCase: __convert_14(v.toUpperCase) };
}
function __convert_18(v) {
    return { toUpperCase: __label_1(__bind_1(v, "toUpperCase"), 0) };
}
function __convert_19(v) {
    return { toUpperCase: __label_1(v.toUpperCase, 0) };
}
function __convert_20(v) {
    return { toUpperCase: __label_1(v.toUpperCase, 1) };
}
function __convert_21(v) {
    return { toUpperCase: __label_1(v.toUpperCase, 0) };
}
function __convert_22(v) {
    return { toUpperCase: __label_1(v.toUpperCase, 1) };
}
function __convert_23(v) {
    return typeof v === "string" ? __convert_25(v) : __convert_24(v);
}
function __convert_24(v) {
    return { toUpperCase: __label_1(v.toUpperCase, 1) };
}
function __convert_25(v) {
    return { toUpperCase: __label_1(__bind_1(v, "toUpperCase"), 0) };
}
function __convert_26(v) {
    return v.label === 0 ? v : __convert_27(v);
}
function __convert_27(f) {
    return () => f();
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

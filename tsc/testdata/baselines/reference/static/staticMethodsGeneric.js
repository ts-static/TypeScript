//// [tests/cases/static/staticMethodsGeneric.ts] ////

//// [staticMethodsGeneric.ts]
// Reading a method of a value whose type is a type parameter also binds it.


export {};

const read = <T extends string>(v: T): () => string => v.toUpperCase;
const destructure = <T extends string>(v: T): string => {
    const { toUpperCase } = v;
    return toUpperCase();
};
const parameter = <T extends string>({ toUpperCase }: T): string => toUpperCase();
console.log(read("abc")(), destructure("abc"), parameter("abc"));

const nested = <T extends { name: string; }>(v: T): string => {
    const { name: { toUpperCase }, ...rest } = v;
    console.log(match(rest, ({ age }: { age: bigint }) => age, others => "others"));
    return toUpperCase() + v.name.toUpperCase();
};
console.log(nested({ name: "abc", age: 3 }));

const part = <T extends string>(v: { part: T; }): string => {
    const { part: { toUpperCase } } = v;
    return toUpperCase();
};
console.log(part({ part: "abc" }));

const loop = <T extends string[]>(v: T): void => {
    for (const { toUpperCase } of v) console.log(toUpperCase());
};
loop(["abc", "def"]);

const byKey = <K extends "toUpperCase">(key: K): string => "abc"[key]();
console.log(byKey("toUpperCase"));
const readByKey = <K extends "toUpperCase">(key: K) => "abc"[key];
console.log(readByKey("toUpperCase")());

const length = <K extends "length">(key: K): bigint => "abc"[key];
console.log(length("length"));


//// [staticMethodsGeneric.js]
// Reading a method of a value whose type is a type parameter also binds it.
import { Class as __Class, console as __console } from "./ts-static-runtime.mjs";
const read = (v) => __convert_1(__bind_1(v, "toUpperCase"));
const destructure = (v) => {
    const { toUpperCase } = __convert_2(v);
    return toUpperCase();
};
const parameter = (p_1) => {
    const { toUpperCase } = __convert_3(p_1);
    return toUpperCase();
};
__console.log(read("abc")(), destructure("abc"), parameter("abc"));
const nested = (v) => {
    const { name: { toUpperCase }, ...rest } = __convert_4(v);
    console.log(typeof rest === "object" && rest !== null && !Array.isArray(rest) && !(rest instanceof __Class) && typeof rest.age === "bigint" ? (({ age }) => age)(__convert_6(rest)) : (others => "others")(rest));
    return toUpperCase() + v.name.toUpperCase();
};
console.log(nested({ name: "abc", age: 3n }));
const part = (v) => {
    const { part: { toUpperCase } } = __convert_7(v);
    return toUpperCase();
};
console.log(part({ part: "abc" }));
const loop = (v) => {
    for (const { toUpperCase } of __convert_9(v))
        console.log(toUpperCase());
};
loop(["abc", "def"]);
const byKey = (key) => "abc"[key]();
console.log(byKey("toUpperCase"));
const readByKey = (key) => __bind_1("abc", key);
console.log(readByKey("toUpperCase")());
const length = (key) => BigInt("abc"[key]);
console.log(length("length"));
function __bind_1(v, name) {
    const f = v?.[name];
    return f === void 0 || Object.hasOwn(v, name) ? f : f.bind(v);
}
function __convert_1(f) {
    return () => f();
}
function __convert_2(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_3(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_4(v) {
    return { ...v, name: __convert_5(v.name) };
}
function __convert_5(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_6(v) {
    return { age: v.age };
}
function __convert_7(v) {
    return { part: __convert_8(v.part) };
}
function __convert_8(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_9(v) {
    return v.map(__convert_10);
}
function __convert_10(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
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

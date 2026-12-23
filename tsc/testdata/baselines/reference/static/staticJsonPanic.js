//// [tests/cases/static/staticJsonPanic.ts] ////

//// [staticJsonPanic.ts]
// JSON that is nested too deeply is valid, so it is a panic instead of an `Error`.

const double = (text: string, times: bigint): string => times === 0 ? text : double(text + text, times - 1);
const nested = (times: bigint) => double("[", times) + double("]", times);
console.log(match(JSON.parse(nested(8)), (_: Error) => "error", _ => "json"));
console.log(match(JSON.parse(nested(20)), (_: Error) => "error", _ => "json"));


//// [staticJsonPanic.js]
// JSON that is nested too deeply is valid, so it is a panic instead of an `Error`.
import { Error as __Error, JSON as __JSON } from "./ts-static-runtime.mjs";
const double = (text, times) => times === 0n ? text : double(text + text, times - 1n);
const nested = (times) => double("[", times) + double("]", times);
console.log((v_1 => v_1 instanceof __Error ? ((_) => "error")(v_1) : (_ => "json")(v_1))(__JSON.parse(nested(8n))));
console.log((v_2 => v_2 instanceof __Error ? ((_) => "error")(v_2) : (_ => "json")(v_2))(__JSON.parse(nested(20n))));
//// [ts-static-runtime.mjs]
// The runtime of ts-static. All files of a program share it, so that they recognise each other's values.

// An expected failure. Unlike an error of JavaScript, it has no stack trace.
export class Error {
    constructor(message) {
        this.message = message;
    }
}

// An exact number: `digits` times ten to the power of `exponent`. The digits are a whole number that doesn't end in a zero,
// so equal numbers have equal fields.
export class decimal {
    constructor(digits, exponent) {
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

// Converts a `bigint`, a finite number or the text of a number.
export function toDecimal(value) {
    const [, sign, whole, fraction = "", exponent = "0"] = /^(-?)(\d+)(?:\.(\d+))?(?:[eE]([-+]?\d+))?$/.exec(String(value));
    const digits = whole + fraction;
    let start = 0, end = digits.length;
    while (start < end && digits[start] === "0") start++;
    while (end > start && digits[end - 1] === "0") end--;
    if (start === end) return new decimal("0", 0n);
    return new decimal(sign + digits.slice(start, end), BigInt(exponent) + BigInt(whole.length - end));
}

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

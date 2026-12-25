//// [tests/cases/static/staticProgramCalculator.ts] ////

//// [staticProgramCalculator.ts]
// A parser and an evaluator for arithmetic. A position in the text is passed on instead of being advanced.

type Operator = "+" | "-" | "*";
type Expression =
    | { kind: "number"; value: bigint; }
    | { kind: "operation"; operator: Operator; left: Expression; right: Expression; };

type Parsed<T> = {
    value: T;
    next: bigint;
};

const digits: { [digit: string]: bigint; } = { "0": 0, "1": 1, "2": 2, "3": 3, "4": 4, "5": 5, "6": 6, "7": 7, "8": 8, "9": 9 };

const parseDigits = (text: string, at: bigint, value: bigint): Parsed<bigint> => {
    const digit = digits[text[at] ?? ""];
    return digit === undefined ? { value, next: at } : parseDigits(text, at + 1, value * 10 + digit);
};

const parseAtom = (text: string, at: bigint): Parsed<Expression> | Error => {
    if (text[at] === "(") {
        return match(
            parseSum(text, at + 1),
            (e: Error) => e,
            ({ value, next }) => text[next] === ")" ? { value, next: next + 1 } : new Error(`expected ')' at ${next}`),
        );
    }
    const { value, next } = parseDigits(text, at, 0);
    return next === at ? new Error(`expected a number at ${at}`) : { value: { kind: "number", value }, next };
};

/** Continues with every operator that `accepts` allows, from left to right. */
const parseRest = (
    text: string,
    left: Parsed<Expression>,
    accepts: (operator: Operator) => boolean,
    parseRight: (text: string, at: bigint) => Parsed<Expression> | Error,
): Parsed<Expression> | Error => {
    const operator = text[left.next];
    if (operator !== "+" && operator !== "-" && operator !== "*") return left;
    if (!accepts(operator)) return left;
    return match(
        parseRight(text, left.next + 1),
        (e: Error) => e,
        right => parseRest(text, { value: { kind: "operation", operator, left: left.value, right: right.value }, next: right.next }, accepts, parseRight),
    );
};

const parseProduct = (text: string, at: bigint): Parsed<Expression> | Error => match(parseAtom(text, at), (e: Error) => e, left => parseRest(text, left, o => o === "*", parseAtom));

const parseSum = (text: string, at: bigint): Parsed<Expression> | Error => match(parseProduct(text, at), (e: Error) => e, left => parseRest(text, left, o => o !== "*", parseProduct));

const parse = (text: string): Expression | Error =>
    match(
        parseSum(text, 0),
        (e: Error) => e,
        ({ value, next }) => next === text.length ? value : new Error(`unexpected '${text[next] ?? ""}' at ${next}`),
    );

const evaluate = (e: Expression): bigint =>
    match(
        e,
        ({ value }) => value,
        ({ operator, left, right }) => {
            const l = evaluate(left);
            const r = evaluate(right);
            return operator === "+" ? l + r : operator === "-" ? l - r : l * r;
        },
    );

for (const text of ["1+2*3", "2*(3+4)-5", "10-3-2", "2*(3", "2x", ""]) {
    console.log(`${text} = ${match(parse(text), ({ message }: Error) => message, e => `${evaluate(e)}`)}`);
}


//// [staticProgramCalculator.js]
// A parser and an evaluator for arithmetic. A position in the text is passed on instead of being advanced.
import { Error as __Error } from "./ts-static-runtime.mjs";
const digits = { "0": 0n, "1": 1n, "2": 2n, "3": 3n, "4": 4n, "5": 5n, "6": 6n, "7": 7n, "8": 8n, "9": 9n };
const parseDigits = (text, at, value) => {
    const digit = __get_1(digits, text[Number(at)] ?? "");
    return digit === undefined ? { value, next: at } : parseDigits(text, at + 1n, value * 10n + digit);
};
const parseAtom = (text, at) => {
    if (text[Number(at)] === "(") {
        return (v_1 => v_1 instanceof __Error ? ((e) => e)(v_1) : (({ value, next }) => text[Number(next)] === ")" ? { value, next: next + 1n } : new __Error(`expected ')' at ${next}`))(v_1))(parseSum(text, at + 1n));
    }
    const { value, next } = parseDigits(text, at, 0n);
    return next === at ? new __Error(`expected a number at ${at}`) : { value: { kind: "number", value }, next };
};
/** Continues with every operator that `accepts` allows, from left to right. */
const parseRest = (text, left, accepts, parseRight) => {
    const operator = text[Number(left.next)];
    if (operator !== "+" && operator !== "-" && operator !== "*")
        return left;
    if (!accepts(operator))
        return left;
    return (v_2 => v_2 instanceof __Error ? ((e) => e)(v_2) : (right => parseRest(text, { value: { kind: "operation", operator, left: left.value, right: right.value }, next: right.next }, accepts, parseRight))(v_2))(parseRight(text, left.next + 1n));
};
const parseProduct = (text, at) => (v_3 => v_3 instanceof __Error ? ((e) => e)(v_3) : (left => parseRest(text, left, o => o === "*", parseAtom))(v_3))(parseAtom(text, at));
const parseSum = (text, at) => (v_4 => v_4 instanceof __Error ? ((e) => e)(v_4) : (left => parseRest(text, left, o => o !== "*", parseProduct))(v_4))(parseProduct(text, at));
const parse = (text) => (v_5 => v_5 instanceof __Error ? ((e) => e)(v_5) : (({ value, next }) => next === BigInt(text.length) ? value : new __Error(`unexpected '${text[Number(next)] ?? ""}' at ${next}`))(v_5))(parseSum(text, 0n));
const evaluate = (e) => e.kind === "number" ? (({ value }) => value)(e) : (({ operator, left, right }) => {
    const l = evaluate(left);
    const r = evaluate(right);
    return operator === "+" ? l + r : operator === "-" ? l - r : l * r;
})(e);
for (const text of ["1+2*3", "2*(3+4)-5", "10-3-2", "2*(3", "2x", ""]) {
    console.log(`${text} = ${(v_6 => v_6 instanceof __Error ? (({ message }) => message)(v_6) : (e => `${evaluate(e)}`)(v_6))(parse(text))}`);
}
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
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

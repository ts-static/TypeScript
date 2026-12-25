//// [tests/cases/static/staticInferredLiteralNumbers.ts] ////

//// [staticInferredLiteralNumbers.ts]
// A value can reach its declared type through an inferred one: the return type of a function, the result of `match`, or a type
// argument. A literal then still becomes the number that the declared type asks for.
type Number = bigint | double;
type Entry = { a: Number };

const same = <T>(v: T): T => v;
const no = same<boolean>(false);
const half = same<double>(0.5);
const missing = same<double | undefined>(undefined);
const kind = (v: Number): string => match(v, (n: bigint) => `bigint ${n}`, (n: double) => `double ${n}`);
const kinds = (...vs: Number[]): string => vs.map(kind).join(", ");

// Return types
const block: () => Number = () => { if (no) { return half; } return 1; };
const literals: () => Number = () => { if (no) { return 1.0; } return 1; };
const records: () => Entry = () => { if (no) { return { a: half }; } return { a: 1 }; };
const arrays: () => Number[] = () => { if (no) { return [half]; } return [1]; };
const nested: () => () => Number = () => () => { if (no) { return half; } return 1; };
const property: { f: () => Number } = { f: () => { if (no) { return half; } return 1; } };
const method: { f(): Number } = { f() { if (no) { return half; } return 1; } };
const call = (f: () => Number): Number => f();
const immediate: Number = (() => { if (no) { return half; } return 1; })();
console.log(kinds(block(), literals(), records().a, ...arrays()), "|", kinds(nested()(), property.f(), method.f()), "|", kinds(call(() => { if (no) { return half; } return 1; }), immediate));

// `match`
const matched: Number = match(no, (v: true) => half, (v: false) => 1);
const matchedRecord: Entry = match(no, (v: true) => ({ a: half }), (v: false) => ({ a: 1 }));
const matchedBlock: Number = match(no, (v: true) => half, (v: false) => { if (no) { return half; } return 1; });
const matchedTwice: Number = match(no, (v: true) => half, (v: false) => match(no, (w: true) => half, (w: false) => 1));
const matchedLater: Number = missing ?? match(no, (v: true) => half, (v: false) => 1);
const matchedGeneric = <T>(v: T, w: T | string): { v: T; a: Number } => match(w, (s: string) => ({ v, a: half }), (t) => ({ v: t, a: 1 }));
console.log(kinds(matched, matchedRecord.a, matchedBlock, matchedTwice, matchedLater), "|", kinds(matchedGeneric(true, true).a));

// Type arguments
const wrap = <T>(v: T): { a: T } => ({ a: v });
const run = <T>(f: () => T): T => f();
const list = <T>(...vs: T[]): T[] => vs;
const argument: Number = same(no ? half : 1);
const inner: Number = same(same(no ? half : 1));
const wrapped: Entry = wrap(no ? half : 1);
const callback: Number = run(() => no ? half : 1);
const callbackBlock: Number = run(() => { if (no) { return half; } return 1; });
const mapped: Number[] = [1, 2].map(v => no ? half : 1);
const spread: Number[] = list(...[no ? half : 1]);
const passed = kinds(same(no ? half : 1));
console.log(kinds(argument, inner, wrapped.a, callback, callbackBlock), "|", kinds(...mapped), "|", kinds(...spread), "|", passed);

// Spreads
const spreadLiteral: Number[] = [half, ...[no ? half : 1]];
const spreadBranches: Number[] = [half, ...(no ? [half] : [half, 1])];
const spreadTuple: [double, ...Number[]] = [1, ...[half, 1]];
const spreadRecord: { a: Number; b: Number } = { a: half, ...(no ? { b: half } : { b: 1 }) };
const spreadCall: { a: Number; b: Number } = { a: half, ...same({ b: no ? half : 1 }) };
const spreadArguments = kinds(...[half, 1], ...[no ? half : 1]);
const spreadTwice: Number[] = list(half, ...[1.5, ...[half, 1]]);
console.log(kinds(...spreadLiteral), "|", kinds(...spreadBranches), "|", kinds(...spreadTuple), "|", kinds(spreadRecord.b, spreadCall.b), "|", spreadArguments, "|", kinds(...spreadTwice));

// If the type argument itself is `double`, so is the value.
const second = <T>(v: T, w: T): T => w;
const onlyDouble: Number = second(half, 1);
const explicit: Number = same<double>(1);
console.log(kinds(onlyDouble, explicit));

// Without a declared type, nothing changes.
const undeclaredBlock = () => { if (no) { return half; } return 1; };
const undeclaredMatch = match(no, (v: true) => half, (v: false) => 1);
const undeclaredArgument = same(no ? half : 1);
const undeclaredMapped = [1, 2].map(v => no ? half : 1);
console.log(kinds(undeclaredBlock(), undeclaredMatch, undeclaredArgument, ...undeclaredMapped));
console.log([...[half, 1]], [...[1.5, 1]], same([half, 1]));


//// [staticInferredLiteralNumbers.js]
import { console as __console } from "./ts-static-runtime.mjs";
const same = (v) => v;
const no = same(false);
const half = same(0.5);
const missing = same(undefined);
const kind = (v) => typeof v === "bigint" ? ((n) => `bigint ${n}`)(v) : ((n) => `double ${n}`)(v);
const kinds = (...vs) => vs.map(kind).join(", ");
// Return types
const block = () => { if (no) {
    return half;
} return 1n; };
const literals = () => { if (no) {
    return 1.0;
} return 1n; };
const records = () => { if (no) {
    return { a: half };
} return { a: 1n }; };
const arrays = () => { if (no) {
    return [half];
} return [1n]; };
const nested = () => () => { if (no) {
    return half;
} return 1n; };
const property = { f: () => { if (no) {
        return half;
    } return 1n; } };
const method = { f() { if (no) {
        return half;
    } return 1n; } };
const call = (f) => f();
const immediate = (() => { if (no) {
    return half;
} return 1n; })();
__console.log(kinds(block(), literals(), records().a, ...arrays()), "|", kinds(nested()(), property.f(), method.f()), "|", kinds(call(() => { if (no) {
    return half;
} return 1n; }), immediate));
// `match`
const matched = no === true ? ((v) => half)(no) : ((v) => 1n)(no);
const matchedRecord = no === true ? ((v) => ({ a: half }))(no) : ((v) => ({ a: 1n }))(no);
const matchedBlock = no === true ? ((v) => half)(no) : ((v) => { if (no) {
    return half;
} return 1n; })(no);
const matchedTwice = no === true ? ((v) => half)(no) : ((v) => no === true ? ((w) => half)(no) : ((w) => 1n)(no))(no);
const matchedLater = missing ?? (no === true ? ((v) => half)(no) : ((v) => 1n)(no));
const matchedGeneric = (v, w) => typeof w === "string" ? ((s) => ({ v, a: half }))(w) : ((t) => ({ v: t, a: 1n }))(w);
__console.log(kinds(matched, matchedRecord.a, matchedBlock, matchedTwice, matchedLater), "|", kinds(matchedGeneric(true, true).a));
// Type arguments
const wrap = (v) => ({ a: v });
const run = (f) => f();
const list = (...vs) => vs;
const argument = same(no ? half : 1n);
const inner = same(same(no ? half : 1n));
const wrapped = wrap(no ? half : 1n);
const callback = run(() => no ? half : 1n);
const callbackBlock = run(() => { if (no) {
    return half;
} return 1n; });
const mapped = [1n, 2n].map(v => no ? half : 1n);
const spread = list(...[no ? half : 1n]);
const passed = kinds(same(no ? half : 1n));
__console.log(kinds(argument, inner, wrapped.a, callback, callbackBlock), "|", kinds(...mapped), "|", kinds(...spread), "|", passed);
// Spreads
const spreadLiteral = [half, ...[no ? half : 1n]];
const spreadBranches = [half, ...(no ? [half] : [half, 1n])];
const spreadTuple = __convert_1([1n, ...[half, 1n]]);
const spreadRecord = { a: half, ...(no ? { b: half } : { b: 1n }) };
const spreadCall = { a: half, ...same({ b: no ? half : 1n }) };
const spreadArguments = kinds(...[half, 1n], ...[no ? half : 1n]);
const spreadTwice = list(half, ...[1.5, ...[half, 1n]]);
__console.log(kinds(...spreadLiteral), "|", kinds(...spreadBranches), "|", kinds(...spreadTuple), "|", kinds(spreadRecord.b, spreadCall.b), "|", spreadArguments, "|", kinds(...spreadTwice));
// If the type argument itself is `double`, so is the value.
const second = (v, w) => w;
const onlyDouble = second(half, 1);
const explicit = same(1);
console.log(kinds(onlyDouble, explicit));
// Without a declared type, nothing changes.
const undeclaredBlock = () => { if (no) {
    return half;
} return 1; };
const undeclaredMatch = no === true ? ((v) => half)(no) : Number(((v) => 1n)(no));
const undeclaredArgument = same(no ? half : 1);
const undeclaredMapped = [1n, 2n].map(v => no ? half : 1);
console.log(kinds(undeclaredBlock(), undeclaredMatch, undeclaredArgument, ...undeclaredMapped));
console.log([...[half, 1]], [...[1.5, 1]], same([half, 1]));
function __convert_1(v) {
    return v.map((e, i) => i === 0 ? Number(e) : e);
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

//// [tests/cases/static/staticTourConfig.ts] ////

//// [staticTourConfig.ts]
// The playground has this program as an example. It is the one of `staticConfigProgram` in a single file. A browser has no files,
// so the configs are in the program.

/** Continues with a success, and passes on a failure. */
const andThen = <T, R>(v: T | Error, next: (v: T) => R): R | Error => match(v, (e: Error) => e, rest => next(rest));

/** The first failure, or else every success. */
const all = <T>(results: (T | Error)[]): T[] | Error => match(results,
    ([first, ...others]: [T | Error, ...(T | Error)[]]) => andThen(first, v => andThen(all(others), vs => [v, ...vs])),
    _ => []);

// What a config contains.
type ServerData = {
    host: string;
    port?: decimal;
    weight?: decimal;
};
type ConfigData = {
    name: string;
    servers: Json[];
};

// What the program works with.
type Server = {
    host: string;
    port: bigint;
    weight: double;
};
type Config = {
    name: string;
    servers: Server[];
};

const decodePort = (port: decimal): bigint | Error =>
    andThen(toBigint(port), n =>
        n < 1 || n > 65535 ? new Error(`the port ${port} is out of range`)
            : `${n}` !== `${port}` ? new Error(`the port ${port} is not a whole number`)
            : n);

const decodeServer = (json: Json): Server | Error => match(json,
    ({ host, port = 80, weight = 1 }: ServerData) =>
        andThen(decodePort(port), port => ({ host, port, weight: toDouble(weight) })),
    _ => new Error("a server needs a host, and its port and weight must be numbers"));

const decodeConfig = (json: Json): Config | Error => match(json,
    ({ name, servers }: ConfigData) => andThen(all(servers.map(decodeServer)), servers => ({ name, servers })),
    _ => new Error("a config needs a name and a list of servers"));

const sum = (values: double[]): double => match(values,
    ([first, ...others]: [double, ...double[]]) => first + sum(others),
    _ => 0.0);

const describe = ({ name, servers }: Config): string => {
    const total = sum(servers.map(s => s.weight));
    const line = ({ host, port, weight }: Server) => `  ${host}:${port} gets ${weight / total * 100}%`;
    return [`${name}: ${servers.length} servers`, ...servers.map(line)].join("\n");
};

const configs = [
    `{ "name": "shop", "servers": [{ "host": "a.example", "port": 8080, "weight": 3 }, { "host": "b.example" }] }`,
    `{ "name": "shop", "servers": [{ "host": "a.example", "port": 80.5 }] }`,
    `{ "name": "shop", "servers": [{ "port": 8080 }] }`,
    `{ "servers": [] }`,
];
for (const config of configs) {
    console.log(match(andThen(JSON.parse(config), decodeConfig), ({ message }: Error) => message, (c: Config) => describe(c)));
}


//// [staticTourConfig.js]
// The playground has this program as an example. It is the one of `staticConfigProgram` in a single file. A browser has no files,
// so the configs are in the program.
import { Class as __Class, Error as __Error, JSON as __JSON, decimal as __decimal, toBigint as __toBigint, toDecimal as __toDecimal, toDouble as __toDouble } from "./ts-static-runtime.mjs";
/** Continues with a success, and passes on a failure. */
const andThen = (v, next) => v instanceof __Error ? ((e) => e)(v) : (rest => next(rest))(v);
/** The first failure, or else every success. */
const all = (results) => results.length > 0 ? (([first, ...others]) => andThen(first, v => andThen(all(others), vs => [v, ...vs])))(results) : (_ => [])(results);
const decodePort = (port) => andThen(__toBigint(port), n => n < 1n || n > 65535n ? new __Error(`the port ${port} is out of range`)
    : `${n}` !== `${port}` ? new __Error(`the port ${port} is not a whole number`)
        : n);
const decodeServer = (json) => typeof json === "object" && json !== null && !Array.isArray(json) && !(json instanceof __Class) && typeof json.host === "string" && (json.port === void 0 || json.port instanceof __decimal) && (json.weight === void 0 || json.weight instanceof __decimal) ? (({ host, port = __toDecimal(80n), weight = __toDecimal(1n) }) => andThen(decodePort(port), port => ({ host, port, weight: __toDouble(weight) })))(__convert_1(json)) : (_ => new __Error("a server needs a host, and its port and weight must be numbers"))(json);
const decodeConfig = (json) => typeof json === "object" && json !== null && !Array.isArray(json) && !(json instanceof __Class) && typeof json.name === "string" && Array.isArray(json.servers) ? (({ name, servers }) => andThen(all(servers.map(decodeServer)), servers => ({ name, servers })))(__convert_2(json)) : (_ => new __Error("a config needs a name and a list of servers"))(json);
const sum = (values) => values.length > 0 ? (([first, ...others]) => first + sum(others))(values) : (_ => 0.0)(values);
const describe = ({ name, servers }) => {
    const total = sum(servers.map(s => s.weight));
    const line = ({ host, port, weight }) => `  ${host}:${port} gets ${weight / total * 100}%`;
    return [`${name}: ${BigInt(servers.length)} servers`, ...servers.map(line)].join("\n");
};
const configs = [
    `{ "name": "shop", "servers": [{ "host": "a.example", "port": 8080, "weight": 3 }, { "host": "b.example" }] }`,
    `{ "name": "shop", "servers": [{ "host": "a.example", "port": 80.5 }] }`,
    `{ "name": "shop", "servers": [{ "port": 8080 }] }`,
    `{ "servers": [] }`,
];
for (const config of configs) {
    console.log((v_1 => v_1 instanceof __Error ? (({ message }) => message)(v_1) : ((c) => describe(c))(v_1))(andThen(__JSON.parse(config), decodeConfig)));
}
function __convert_1(v) {
    return { host: v.host, ...(Object.hasOwn(v, "port") && { port: v.port }), ...(Object.hasOwn(v, "weight") && { weight: v.weight }) };
}
function __convert_2(v) {
    return { name: v.name, servers: v.servers };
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

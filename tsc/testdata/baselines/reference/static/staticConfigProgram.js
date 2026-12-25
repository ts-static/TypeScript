//// [tests/cases/static/staticConfigProgram.ts] ////

//// [config.json]
{
    "name": "shop",
    "comment": "Properties that the program doesn't know are ignored",
    "servers": [
        { "host": "a.example", "port": 8080, "weight": 1.5, "tags": ["eu", "primary"] },
        { "host": "b.example", "port": 8.081e3, "weight": 0.5, "tags": [], "note": null },
        { "host": "c.example" }
    ],
    "labels": { "constructor": "team a", "owner": "grün 😀" }
}

//// [minimal.json]
{ "name": "minimal", "servers": [] }

//// [syntax.json]
{ "name": "shop", "servers": [}

//// [empty.json]

//// [list.json]
[1, 2]

//// [port-type.json]
{ "name": "shop", "servers": [{ "host": "a" }, { "host": "b", "port": "8080" }] }

//// [host-missing.json]
{ "name": "shop", "servers": [{ "port": 8080 }] }

//// [port-fraction.json]
{ "name": "shop", "servers": [{ "host": "a", "port": 80.5 }] }

//// [port-range.json]
{ "name": "shop", "servers": [{ "host": "a", "port": 65536 }] }

//// [port-large.json]
{ "name": "shop", "servers": [{ "host": "a", "port": 1e21 }] }

//// [port-huge.json]
{ "name": "shop", "servers": [{ "host": "a", "port": 1e999999999 }] }

//// [weight.json]
{ "name": "shop", "servers": [{ "host": "a", "weight": 1e400 }] }

//// [result.ts]
/** Continues with a success, and passes on a failure. */
export const andThen = <T, R>(v: T | Error, next: (v: T) => R): R | Error => match(v, (e: Error) => e, rest => next(rest));

/** The first failure, or else every success. */
export const all = <T>(results: (T | Error)[]): T[] | Error => match(results,
    ([first, ...others]: [T | Error, ...(T | Error)[]]) => andThen(first, v => andThen(all(others), vs => [v, ...vs])),
    _ => []);

//// [config.ts]
import { all, andThen } from "./result.js";

// What the file contains.
type ServerData = {
    host: string;
    port?: decimal;
    weight?: decimal;
    tags?: string[];
};
type ConfigData = {
    name: string;
    servers: Json[];
    labels?: { [name: string]: string };
};

// What the program works with.
export type Server = {
    host: string;
    port: bigint;
    weight: double;
    tags: string[];
};
export type Config = {
    name: string;
    servers: Server[];
    owner: string | undefined;
    team: string | undefined;
};

const decodePort = (port: decimal): bigint | Error =>
    andThen(toBigint(port), n =>
        n < 1 || n > 65535 ? new Error(`the port ${port} is out of range`)
            : `${n}` !== `${port}` ? new Error(`the port ${port} is not a whole number`)
            : n);

const decodeWeight = (weight: decimal): double | Error => {
    const w = toDouble(weight);
    return w > 0.0 && w < 1e300 ? w : new Error(`the weight ${weight} is out of range`);
};

const decodeServer = (json: Json): Server | Error => match(json,
    ({ host, port = 80, weight = 1, tags = [] }: ServerData) =>
        andThen(decodePort(port), port => andThen(decodeWeight(weight), weight => ({ host, port, weight, tags }))),
    _ => new Error("a server needs a host, and its port, weight and tags must have the right types"));

const decodeConfig = (json: Json): Config | Error => match(json,
    ({ name, servers, labels = {} }: ConfigData) =>
        andThen(all(servers.map(decodeServer)), servers => ({ name, servers, owner: labels.owner, team: labels["constructor"] })),
    _ => new Error("a config needs a name and a list of servers"));

export const readConfig = (path: string): Config | Error =>
    andThen(andThen(readTextFile(path), JSON.parse), decodeConfig);

//// [main.ts]
import { readConfig, type Config, type Server } from "./config.js";

const sum = (values: double[]): double => match(values,
    ([first, ...others]: [double, ...double[]]) => first + sum(others),
    _ => 0.0);

const describe = ({ name, servers, owner, team }: Config): string => {
    const total = sum(servers.map(s => s.weight));
    const line = ({ host, port, weight, tags }: Server) =>
        `  ${host.toUpperCase()}:${port} gets ${weight / total * 100}%${tags.length === 0 ? "" : ` (${tags.join(", ")})`}`;
    return [
        `${name}: ${servers.length} servers, owned by ${owner ?? "nobody"} of ${team ?? "no team"}`,
        ...servers.map(line),
    ].join("\n");
};

const run = (path: string): string => match(readConfig(path),
    ({ message }: Error) => `${path}: ${message}`,
    (config: Config) => describe(config));

const main = (paths: string[]): string => paths.length === 0 ? "Usage: main <config.json>..." : paths.map(run).join("\n");

console.log(main(commandLineArguments));
console.log(main([]));


//// [result.js]
import { Error as __Error } from "./ts-static-runtime.mjs";
/** Continues with a success, and passes on a failure. */
export const andThen = (v, next) => v instanceof __Error ? ((e) => e)(v) : (rest => next(rest))(v);
/** The first failure, or else every success. */
export const all = (results) => results.length > 0 ? (([first, ...others]) => andThen(first, v => andThen(all(others), vs => [v, ...vs])))(results) : (_ => [])(results);
//// [config.js]
import { Class as __Class, Error as __Error, JSON as __JSON, decimal as __decimal, readTextFile as __readTextFile, toBigint as __toBigint, toDecimal as __toDecimal, toDouble as __toDouble } from "./ts-static-runtime.mjs";
import { all, andThen } from "./result.js";
const decodePort = (port) => andThen(__toBigint(port), n => n < 1n || n > 65535n ? new __Error(`the port ${port} is out of range`)
    : `${n}` !== `${port}` ? new __Error(`the port ${port} is not a whole number`)
        : n);
const decodeWeight = (weight) => {
    const w = __toDouble(weight);
    return w > 0.0 && w < 1e300 ? w : new __Error(`the weight ${weight} is out of range`);
};
const decodeServer = (json) => typeof json === "object" && json !== null && !Array.isArray(json) && !(json instanceof __Class) && typeof json.host === "string" && (json.port === void 0 || json.port instanceof __decimal) && (json.weight === void 0 || json.weight instanceof __decimal) && (json.tags === void 0 || (Array.isArray(json.tags) && json.tags.every(e => typeof e === "string"))) ? (({ host, port = __toDecimal(80n), weight = __toDecimal(1n), tags = [] }) => andThen(decodePort(port), port => andThen(decodeWeight(weight), weight => ({ host, port, weight, tags }))))(__convert_1(json)) : (_ => new __Error("a server needs a host, and its port, weight and tags must have the right types"))(json);
const decodeConfig = (json) => typeof json === "object" && json !== null && !Array.isArray(json) && !(json instanceof __Class) && typeof json.name === "string" && Array.isArray(json.servers) && (json.labels === void 0 || (typeof json.labels === "object" && json.labels !== null && !Array.isArray(json.labels) && !(json.labels instanceof __Class) && Object.entries(json.labels).every(([k, e]) => typeof e === "string"))) ? (({ name, servers, labels = {} }) => andThen(all(servers.map(decodeServer)), servers => ({ name, servers, owner: labels.owner, team: __get_1(labels, "constructor") })))(__convert_2(json)) : (_ => new __Error("a config needs a name and a list of servers"))(json);
export const readConfig = (path) => andThen(andThen(__readTextFile(path), __JSON.parse), decodeConfig);
function __convert_1(v) {
    return { host: v.host, ...(Object.hasOwn(v, "port") && { port: v.port }), ...(Object.hasOwn(v, "weight") && { weight: v.weight }), ...(Object.hasOwn(v, "tags") && { tags: v.tags }) };
}
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
function __convert_2(v) {
    return { name: v.name, servers: v.servers, ...(Object.hasOwn(v, "labels") && { labels: v.labels }) };
}
//// [main.js]
import { Error as __Error, commandLineArguments as __commandLineArguments } from "./ts-static-runtime.mjs";
import { readConfig } from "./config.js";
const sum = (values) => values.length > 0 ? (([first, ...others]) => first + sum(others))(values) : (_ => 0.0)(values);
const describe = ({ name, servers, owner, team }) => {
    const total = sum(servers.map(s => s.weight));
    const line = ({ host, port, weight, tags }) => `  ${host.toUpperCase()}:${port} gets ${weight / total * 100}%${BigInt(tags.length) === 0n ? "" : ` (${tags.join(", ")})`}`;
    return [
        `${name}: ${BigInt(servers.length)} servers, owned by ${owner ?? "nobody"} of ${team ?? "no team"}`,
        ...servers.map(line),
    ].join("\n");
};
const run = (path) => (v_1 => v_1 instanceof __Error ? (({ message }) => `${path}: ${message}`)(v_1) : ((config) => describe(config))(v_1))(readConfig(path));
const main = (paths) => BigInt(paths.length) === 0n ? "Usage: main <config.json>..." : paths.map(run).join("\n");
console.log(main(__commandLineArguments));
console.log(main([]));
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

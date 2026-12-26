//// [tests/cases/static/staticEqualityNever.ts] ////

//// [staticEqualityNever.ts]
// A comparison is only an error if the two values can never be equal. These can.

type Point = { x: double; y: double };
const isAt = <T extends Data & Point>(item: T, place: Point): boolean => item === place;
console.log("constraint", isAt({ x: 1.0, y: 2.0 }, { x: 1.0, y: 2.0 }), isAt({ x: 1.0, y: 2.0, name: "a" }, { x: 1.0, y: 2.0 }), isAt({ x: 1.0, y: 3.0 }, { x: 1.0, y: 2.0 }));
const isAtMaybe = <T extends Data & Point>(item: T, place: Point | null): boolean => place === item;
console.log("union", isAtMaybe({ x: 1.0, y: 2.0 }, { x: 1.0, y: 2.0 }), isAtMaybe({ x: 1.0, y: 2.0 }, null));
const isNamed = <T extends Data & { x: double }>(item: T, other: { x: double; name: string }): boolean => item === other;
console.log("undeclared", isNamed({ x: 1.0, name: "a" }, { x: 1.0, name: "a" }), isNamed({ x: 1.0 }, { x: 1.0, name: "a" }));
const isEither = <T extends Data & ({ kind: "a"; x: double } | { kind: "b" })>(item: T, other: { kind: "b" }): boolean => item === other;
console.log("one of the constraints", isEither({ kind: "b" }, { kind: "b" }), isEither({ kind: "a", x: 1.0 }, { kind: "b" }));

// Anything that the constraint allows
const isEqual = <T extends Data, U extends Data>(a: T, b: U): boolean => a === b;
console.log("two parameters", isEqual({ x: 1.0 }, { x: 1.0 }), isEqual("a", 1.0), isEqual(["a"], ["a"]));
const isDecimal = <T extends Data>(a: T, b: decimal): boolean => a === b;
console.log("decimal", isDecimal<decimal>(1.5, 1.5), isDecimal("a", 1.5));
const isKey = <T, U>(a: keyof T, b: keyof U): boolean => a === b;
console.log("keys", isKey<{ x: double }, { x: string }>("x", "x"), isKey<{ x: double }, { y: string }>("x", "y"));
class Email {
    constructor(private text: string) {}
}
const isEmail = <T extends Data>(a: T, b: Email): boolean => a === b;
console.log("class", isEmail(new Email("a"), new Email("a")), isEmail({ text: "a" }, new Email("a")));
const isRest = <T extends Data>(a: { [K in keyof T]: string }, b: { x: string }): boolean => a === b;
console.log("mapped type", isRest<{ x: double }>({ x: "a" }, { x: "a" }), isRest<{ y: double }>({ y: "a" }, { x: "a" }));

// Inside of other values
const inList = <T extends Data & Point>(a: T[], b: Point[]): boolean => a === b;
console.log("list", inList([{ x: 1.0, y: 2.0 }], [{ x: 1.0, y: 2.0 }]), inList([{ x: 1.0, y: 2.0 }], []));
const inTuple = <T extends Data & Point>(a: [T, bigint], b: [Point, bigint]): boolean => a === b;
console.log("tuple", inTuple([{ x: 1.0, y: 2.0 }, 1], [{ x: 1.0, y: 2.0 }, 1]), inTuple([{ x: 1.0, y: 2.0 }, 1], [{ x: 1.0, y: 2.0 }, 2]));
const inDictionary = <T extends Data & Point>(a: { [key: string]: T }, b: { home: Point }): boolean => a === b;
console.log("dictionary", inDictionary({ home: { x: 1.0, y: 2.0 } }, { home: { x: 1.0, y: 2.0 } }), inDictionary<Point>({}, { home: { x: 1.0, y: 2.0 } }));

// A constraint with an optional property
const isNote = <T extends Data & { note?: string }>(a: T, b: { note: string }): boolean => a === b;
console.log("optional", isNote({ note: "a" }, { note: "a" }), isNote({}, { note: "a" }));
const isPlain = <T extends Data & { note?: string }>(a: T, b: { note?: double }): boolean => a === b;
console.log("both missing", isPlain({}, {}), isPlain({ note: "a" }, {}), isPlain({}, { note: 1.0 }));

// Both can be missing or empty.
const isSame = (draft: { note?: string }, sent: { note?: double }): boolean => draft === sent;
console.log("two optional", isSame({}, {}), isSame({ note: "a" }, {}), isSame({ note: "a" }, { note: 1.0 }));
const areEmpty = (texts: string[], counts: double[]): boolean => texts === counts;
console.log("empty lists", areEmpty([], []), areEmpty(["a"], [1.0]));
const areEmptyEntries = (texts: { [key: string]: string }, counts: { [key: string]: double }): boolean => texts === counts;
console.log("empty dictionaries", areEmptyEntries({}, {}), areEmptyEntries({ a: "b" }, { a: 1.0 }));
const isEmptyList = (texts: string[], none: []): boolean => texts === none;
console.log("empty list", isEmptyList([], []), isEmptyList(["a"], []));
const hasNoRest = (a: [string, ...double[]], b: [string, ...string[]]): boolean => a === b;
console.log("rest", hasNoRest(["a"], ["a"]), hasNoRest(["a", 1.0], ["a", "b"]));
const endsAlike = <T extends string[]>(a: [...T, bigint], b: [string, bigint]): boolean => a === b;
console.log("end", endsAlike<["a"]>(["a", 1], ["a", 1]), endsAlike<["a"]>(["a", 1], ["a", 2]));

// Several types of keys
type Mixed = { [key: string]: double | string; [key: `count-${string}`]: double };
const isMixed = (a: Mixed, b: { "count-a": double }): boolean => a === b;
console.log("mixed keys", isMixed({ "count-a": 1.0 }, { "count-a": 1.0 }), isMixed({ "count-a": 1.0, b: "a" }, { "count-a": 1.0 }));

// Recursive types
type Tree = { name: string; note?: string; children: Tree[] };
type Counted = { name: string; note?: double; children: Counted[] };
const isTree = (a: Tree, b: Counted): boolean => a === b;
console.log("recursive", isTree({ name: "a", children: [{ name: "b", children: [] }] }, { name: "a", children: [{ name: "b", children: [] }] }), isTree({ name: "a", note: "b", children: [] }, { name: "a", children: [] }));
const isNode = <T extends Data & { name: string }>(a: T, b: Tree): boolean => a === b;
console.log("recursive and generic", isNode<Tree>({ name: "a", children: [] }, { name: "a", children: [] }), isNode({ name: "a" }, { name: "a", children: [] }));

type Growing<T> = { value: T; next?: Growing<T[]> };
const isGrowing = <T extends Data>(a: T | undefined, b: Growing<double> | undefined): boolean => a === b;
console.log("growing", isGrowing<Growing<double>>({ value: 1.0 }, { value: 1.0 }), isGrowing({ value: 1.0, name: "a" }, { value: 1.0 }));

// A whole value can be compared with `undefined` or `null`.
const isNothing = (name: string): boolean => name === undefined || null === name;
const isNothingOf = <T>(value: T, items: string[]): boolean => value === undefined || items === null;
console.log("nothing", isNothing("a"), isNothingOf(1, []), isNothingOf(undefined, []));

// A literal widens next to the value of a type parameter, also inside of a record.
const isOne = <T extends Data>(a: T, b: { x: 1 }): boolean => a === b;
const stored: (<T extends Data>(a: T, b: { x: 1 }) => boolean)[] = [isOne];
console.log("literal", isOne({ x: 1.0 }, { x: 1 }), isOne<{ x: bigint }>({ x: 1 }, { x: 1 }), isOne({ x: 2.0 }, { x: 1 }), isOne("a", { x: 1 }));
const isOneOrText = <T extends Data>(a: string | T, b: string | { x: 1 }[]): boolean => a === b;
console.log("literal in a list", isOneOrText([{ x: 1.0 }], [{ x: 1 }]), isOneOrText("a", "a"));
const isWidened = <T extends Data>(a: T | { x: 1 }, b: { x: double }): boolean => a === b;
console.log("version", isWidened<string>({ x: 1 }, { x: 1.0 }), isWidened<{ x: double }>({ x: 1.0 }, { x: 1.0 }));
const areOnes = <T extends Data>(a: { [K in keyof T]: 1 }, b: { [key: string]: double }): boolean => a === b;
console.log("literal in a mapped type", areOnes<{ x: string }>({ x: 1 }, { x: 1.0 }), areOnes<{ x: string }>({ x: 1 }, { x: 2.0 }));

// After the comparison, `a` still has the type `T`.
const either = <T extends string, U extends string>(a: T, b: U): string => {
    if (a === b) {
        const same: string = a;
        return same;
    }
    return `${a} ${b}`;
};
console.log("narrowing", either("a", "a"), either("a", "b"));

// The constraint `{}` accepts only records and dictionaries, so only one side can have a function.
type Run = () => double;
const isRecord = <T extends {}>(a: string | T, b: string | Run): boolean => a === b;
const isRecordOrList = <T extends {}, U extends Run[]>(a: string | T, b: string | U): boolean => a === b;
console.log("empty constraint", isRecord({ x: 1.0 }, () => 1.0), isRecord("a", "a"), isRecordOrList({ x: 1.0 }, [() => 1.0]));


//// [staticEqualityNever.js]
// A comparison is only an error if the two values can never be equal. These can.
import { equal as __equal, equalLiteral as __equalLiteral, toDecimal as __toDecimal } from "./ts-static-runtime.mjs";
import { Email as __Email } from "./staticEqualityNever.classes.mjs";
const isAt = (item, place) => __equal(item, place);
console.log("constraint", isAt({ x: 1.0, y: 2.0 }, { x: 1.0, y: 2.0 }), isAt({ x: 1.0, y: 2.0, name: "a" }, { x: 1.0, y: 2.0 }), isAt({ x: 1.0, y: 3.0 }, { x: 1.0, y: 2.0 }));
const isAtMaybe = (item, place) => __equal(place, item);
console.log("union", isAtMaybe({ x: 1.0, y: 2.0 }, { x: 1.0, y: 2.0 }), isAtMaybe({ x: 1.0, y: 2.0 }, null));
const isNamed = (item, other) => __equal(item, other);
console.log("undeclared", isNamed({ x: 1.0, name: "a" }, { x: 1.0, name: "a" }), isNamed({ x: 1.0 }, { x: 1.0, name: "a" }));
const isEither = (item, other) => __equal(item, other);
console.log("one of the constraints", isEither({ kind: "b" }, { kind: "b" }), isEither({ kind: "a", x: 1.0 }, { kind: "b" }));
// Anything that the constraint allows
const isEqual = (a, b) => __equal(a, b);
console.log("two parameters", isEqual({ x: 1.0 }, { x: 1.0 }), isEqual("a", 1.0), isEqual(["a"], ["a"]));
const isDecimal = (a, b) => __equal(a, b);
console.log("decimal", isDecimal(__toDecimal(1.5), __toDecimal(1.5)), isDecimal("a", __toDecimal(1.5)));
const isKey = (a, b) => a === b;
console.log("keys", isKey("x", "x"), isKey("x", "y"));
class Email extends __Email {
    text;
    constructor(text) {
        super();
        this.text = text;
    }
}
const isEmail = (a, b) => __equal(a, b);
console.log("class", isEmail(new Email("a"), new Email("a")), isEmail({ text: "a" }, new Email("a")));
const isRest = (a, b) => __equal(a, b);
console.log("mapped type", isRest({ x: "a" }, { x: "a" }), isRest({ y: "a" }, { x: "a" }));
// Inside of other values
const inList = (a, b) => __equal(a, b);
console.log("list", inList([{ x: 1.0, y: 2.0 }], [{ x: 1.0, y: 2.0 }]), inList([{ x: 1.0, y: 2.0 }], []));
const inTuple = (a, b) => __equal(a, b);
console.log("tuple", inTuple([{ x: 1.0, y: 2.0 }, 1n], [{ x: 1.0, y: 2.0 }, 1n]), inTuple([{ x: 1.0, y: 2.0 }, 1n], [{ x: 1.0, y: 2.0 }, 2n]));
const inDictionary = (a, b) => __equal(a, b);
console.log("dictionary", inDictionary({ home: { x: 1.0, y: 2.0 } }, { home: { x: 1.0, y: 2.0 } }), inDictionary({}, { home: { x: 1.0, y: 2.0 } }));
// A constraint with an optional property
const isNote = (a, b) => __equal(a, b);
console.log("optional", isNote({ note: "a" }, { note: "a" }), isNote({}, { note: "a" }));
const isPlain = (a, b) => __equal(a, b);
console.log("both missing", isPlain({}, {}), isPlain({ note: "a" }, {}), isPlain({}, { note: 1.0 }));
// Both can be missing or empty.
const isSame = (draft, sent) => __equal(draft, sent);
console.log("two optional", isSame({}, {}), isSame({ note: "a" }, {}), isSame({ note: "a" }, { note: 1.0 }));
const areEmpty = (texts, counts) => __equal(texts, counts);
console.log("empty lists", areEmpty([], []), areEmpty(["a"], [1.0]));
const areEmptyEntries = (texts, counts) => __equal(texts, counts);
console.log("empty dictionaries", areEmptyEntries({}, {}), areEmptyEntries({ a: "b" }, { a: 1.0 }));
const isEmptyList = (texts, none) => __equal(texts, none);
console.log("empty list", isEmptyList([], []), isEmptyList(["a"], []));
const hasNoRest = (a, b) => __equal(a, b);
console.log("rest", hasNoRest(["a"], ["a"]), hasNoRest(["a", 1.0], ["a", "b"]));
const endsAlike = (a, b) => __equal(a, b);
console.log("end", endsAlike(["a", 1n], ["a", 1n]), endsAlike(["a", 1n], ["a", 2n]));
const isMixed = (a, b) => __equal(a, b);
console.log("mixed keys", isMixed({ "count-a": 1.0 }, { "count-a": 1.0 }), isMixed({ "count-a": 1.0, b: "a" }, { "count-a": 1.0 }));
const isTree = (a, b) => __equal(a, b);
console.log("recursive", isTree({ name: "a", children: [{ name: "b", children: [] }] }, { name: "a", children: [{ name: "b", children: [] }] }), isTree({ name: "a", note: "b", children: [] }, { name: "a", children: [] }));
const isNode = (a, b) => __equal(a, b);
console.log("recursive and generic", isNode({ name: "a", children: [] }, { name: "a", children: [] }), isNode({ name: "a" }, { name: "a", children: [] }));
const isGrowing = (a, b) => __equal(a, b);
console.log("growing", isGrowing({ value: 1.0 }, { value: 1.0 }), isGrowing({ value: 1.0, name: "a" }, { value: 1.0 }));
// A whole value can be compared with `undefined` or `null`.
const isNothing = (name) => name === undefined || null === name;
const isNothingOf = (value, items) => value === undefined || items === null;
console.log("nothing", isNothing("a"), isNothingOf(1n, []), isNothingOf(undefined, []));
// A literal widens next to the value of a type parameter, also inside of a record.
const isOne = (a, b) => __equal(a, b, { x: (a, b) => __equalLiteral(a, b) });
const stored = [isOne];
console.log("literal", isOne({ x: 1.0 }, { x: 1n }), isOne({ x: 1n }, { x: 1n }), isOne({ x: 2.0 }, { x: 1n }), isOne("a", { x: 1n }));
const isOneOrText = (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, { x: (a, b) => __equalLiteral(a, b) }));
console.log("literal in a list", isOneOrText([{ x: 1.0 }], [{ x: 1n }]), isOneOrText("a", "a"));
const isWidened = (a, b) => __equal(a, b, { x: (a, b) => a == b });
const isWidened_1 = (a, b) => __equal(a, b, { x: (a, b) => __equalLiteral(b, a) });
console.log("version", isWidened({ x: 1n }, { x: 1.0 }), isWidened_1({ x: 1.0 }, { x: 1.0 }));
const areOnes = (a, b) => __equal(a, b, { x: (a, b) => a == b });
console.log("literal in a mapped type", areOnes({ x: 1n }, { x: 1.0 }), areOnes({ x: 1n }, { x: 2.0 }));
// After the comparison, `a` still has the type `T`.
const either = (a, b) => {
    if (a === b) {
        const same = a;
        return same;
    }
    return `${a} ${b}`;
};
console.log("narrowing", either("a", "a"), either("a", "b"));
const isRecord = (a, b) => __equal(a, b);
const isRecordOrList = (a, b) => __equal(a, b);
console.log("empty constraint", isRecord({ x: 1.0 }, () => 1.0), isRecord("a", "a"), isRecordOrList({ x: 1.0 }, [() => 1.0]));
//// [staticEqualityNever.classes.mjs]
import { Class as __Class } from "./ts-static-runtime.mjs";
export class Email extends __Class {}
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

//// [tests/cases/static/staticEqualityUndeclared.ts] ////

//// [staticEqualityUndeclared.ts]
// A property that only one side declares counts as missing on the other side, and equals `undefined` there.

type Draft = { text: string; note?: string };
type Sent = { text: string };
const isUnchanged = (draft: Draft, sent: Sent): boolean => draft === sent;
console.log("optional", isUnchanged({ text: "a" }, { text: "a" }), isUnchanged({ text: "a", note: "b" }, { text: "a" }), isUnchanged({ text: "b" }, { text: "a" }));

type Noted = { text: string; note: string | undefined };
const isWithoutNote = (noted: Noted, sent: Sent): boolean => sent === noted;
console.log("required", isWithoutNote({ text: "a", note: undefined }, { text: "a" }), isWithoutNote({ text: "a", note: "b" }, { text: "a" }));
const isSameNote = (noted: Noted, draft: Draft): boolean => noted === draft;
console.log("required and optional", isSameNote({ text: "a", note: undefined }, { text: "a" }), isSameNote({ text: "a", note: "b" }, { text: "a" }));

type Remarked = { text: string; remark?: bigint };
const isPlain = (draft: Draft, remarked: Remarked): boolean => draft === remarked;
console.log("two optional", isPlain({ text: "a" }, { text: "a" }), isPlain({ text: "a", note: "b" }, { text: "a" }), isPlain({ text: "a" }, { text: "a", remark: 1 }), isPlain({ text: "a", note: "b" }, { text: "a", remark: 1 }));

type Texts = { [key: string]: string };
const hasOnlyText = (texts: Texts, sent: Sent): boolean => texts === sent;
console.log("dictionary", hasOnlyText({ text: "a" }, { text: "a" }), hasOnlyText({ text: "a", note: "b" }, { text: "a" }), hasOnlyText({}, { text: "a" }), hasOnlyText({ note: "a" }, { text: "a" }));
const isDraft = (draft: Draft, texts: Texts): boolean => draft === texts;
console.log("dictionary and optional", isDraft({ text: "a" }, { text: "a" }), isDraft({ text: "a", note: "b" }, { text: "a", note: "b" }), isDraft({ text: "a" }, { text: "a", note: "b" }));
const isNoted = (noted: Noted, texts: Texts): boolean => noted === texts;
console.log("dictionary and undefined", isNoted({ text: "a", note: undefined }, { text: "a" }), isNoted({ text: "a", note: "b" }, { text: "a" }));
const isEmpty = (texts: Texts): boolean => texts === {};
const areEmpty = (counts: { [key: string]: double }, name: { name?: string }): boolean => counts === name;
console.log("empty", isEmpty({}), isEmpty({ a: "b" }), areEmpty({}, {}), areEmpty({ name: 1.0 }, { name: "a" }), areEmpty({}, { name: "a" }));
type Known = { text: string; note: string | undefined; [key: string]: string | undefined };
const isKnown = (known: Known, sent: Sent): boolean => known === sent;
console.log("known keys", isKnown({ text: "a", note: undefined }, { text: "a" }), isKnown({ text: "a", note: undefined, x: undefined }, { text: "a" }), isKnown({ text: "a", note: "b" }, { text: "a" }), isKnown({ text: "a", note: undefined, x: "b" }, { text: "a" }));
type Attributes = { [key: `data-${string}`]: string };
const isAttribute = (attributes: Attributes, other: { "data-id": string; id?: string }): boolean => attributes === other;
console.log("keys with a pattern", isAttribute({ "data-id": "a" }, { "data-id": "a" }), isAttribute({ "data-id": "a" }, { "data-id": "a", id: "b" }));

// The same holds inside of other values.
const inList = (drafts: Draft[], sent: Sent[]): boolean => drafts === sent;
console.log("list", inList([{ text: "a" }], [{ text: "a" }]), inList([{ text: "a", note: "b" }], [{ text: "a" }]), inList([], []), inList([{ text: "a" }], []));
const inTuple = (a: [{ k: undefined }, 2], b: [{}, 2.0]): boolean => a === b;
console.log("tuple", inTuple([{ k: undefined }, 2], [{}, 2.0]));
const inRecord = (a: { draft: Draft; count: 3 }, b: { draft: Sent; count: double }): boolean => a === b;
console.log("record", inRecord({ draft: { text: "a" }, count: 3 }, { draft: { text: "a" }, count: 3.0 }), inRecord({ draft: { text: "a", note: "b" }, count: 3 }, { draft: { text: "a" }, count: 3.0 }));
const inDictionary = (a: { [key: string]: Draft }, b: { [key: string]: Sent }): boolean => a !== b;
console.log("in dictionary", inDictionary({ x: { text: "a" } }, { x: { text: "a" } }), inDictionary({ x: { text: "a", note: "b" } }, { x: { text: "a" } }));
const inUnion = (a: Draft | undefined, b: Sent | string): boolean => a === b;
console.log("union", inUnion({ text: "a" }, { text: "a" }), inUnion({ text: "a", note: "b" }, { text: "a" }), inUnion(undefined, "a"));
type Tree = { name: string; note?: string; children: Tree[] };
type Outline = { name: string; children: Outline[] };
const isOutline = (tree: Tree, outline: Outline): boolean => tree === outline;
console.log("recursive", isOutline({ name: "a", children: [{ name: "b", children: [] }] }, { name: "a", children: [{ name: "b", children: [] }] }), isOutline({ name: "a", children: [{ name: "b", note: "c", children: [] }] }, { name: "a", children: [{ name: "b", children: [] }] }));
class Post {
    constructor(private draft: Draft, private sent: Sent) {}
    isUnchanged(): boolean { return this.draft === this.sent; }
}
console.log("class", new Post({ text: "a" }, { text: "a" }).isUnchanged(), new Post({ text: "a", note: "b" }, { text: "a" }).isUnchanged());

// The entry of the dictionary is a text and that of the record isn't, but both can be missing. So `2` still widens.
const besides = (a: string | [{ note: undefined | double }, 2], b: string | [Texts, 2.0]): boolean => a === b;
console.log("missing entry", besides([{ note: undefined }, 2], [{}, 2.0]), besides([{ note: 1.0 }, 2], [{ note: "a" }, 2.0]), besides([{ note: undefined }, 2], [{ note: "a" }, 2.0]));

// Generic code.
type Entry<T> = { value: T; note?: string };
const isSameEntry = <T extends Data>(a: Entry<T>, b: { value: T }): boolean => a === b;
console.log("generic", isSameEntry({ value: { x: 1.0 } }, { value: { x: 1.0 } }), isSameEntry({ value: 1, note: "a" }, { value: 1 }), isSameEntry<bigint>({ value: 1 }, { value: 2 }));
const isAbsent = <T extends Data>(a: { text: string; value: T }, b: Sent): boolean => a === b;
console.log("generic property", isAbsent<undefined>({ text: "a", value: undefined }, { text: "a" }), isAbsent({ text: "a", value: "b" }, { text: "a" }));
const isEntry = <T extends Data>(a: { [key: string]: T }, b: { value: T; other?: T }): boolean => a === b;
console.log("generic dictionary", isEntry<bigint>({ value: 1 }, { value: 1 }), isEntry<bigint>({ value: 1, other: 2 }, { value: 1 }), isEntry<bigint>({ value: 1, other: 2 }, { value: 1, other: 2 }));
const isOne = <T extends Data>(a: { value: T | 1; note?: string }, b: { value: T }): boolean => a === b;
console.log("version", isOne<double>({ value: 1 }, { value: 1.0 }), isOne<double>({ value: 1, note: "a" }, { value: 1.0 }), isOne<string>({ value: 1 }, { value: "a" }));

// A function that only one side can have is compared with a missing property.
type Button = { label: string; onPress?: () => string };
const isInactive = (button: Button, label: { label: string }): boolean => button === label;
console.log("function", isInactive({ label: "a" }, { label: "a" }), isInactive({ label: "a", onPress: () => "b" }, { label: "a" }));
const isStored = (button: Button, stored: { label: string; [key: string]: string }): boolean => button === stored;
console.log("function and dictionary", isStored({ label: "a" }, { label: "a" }), isStored({ label: "a", onPress: () => "b" }, { label: "a", onPress: "b" }));
const inButtons = (a: string | [Button], b: string | [{ label: string }]): boolean => a === b;
console.log("functions in a union", inButtons([{ label: "a" }], [{ label: "a" }]), inButtons([{ label: "a", onPress: () => "b" }], [{ label: "a" }]));
const isIdle = <T>(a: { label: string; run?: T }, b: { label: string }): boolean => a === b;
console.log("generic function", isIdle<() => double>({ label: "a", run: () => 1.0 }, { label: "a" }), isIdle<() => double>({ label: "a" }, { label: "a" }));


//// [staticEqualityUndeclared.js]
// A property that only one side declares counts as missing on the other side, and equals `undefined` there.
import { equal as __equal, equalLiteral as __equalLiteral } from "./ts-static-runtime.mjs";
import { Post as __Post } from "./staticEqualityUndeclared.classes.mjs";
const isUnchanged = (draft, sent) => __equal(draft, sent);
console.log("optional", isUnchanged({ text: "a" }, { text: "a" }), isUnchanged({ text: "a", note: "b" }, { text: "a" }), isUnchanged({ text: "b" }, { text: "a" }));
const isWithoutNote = (noted, sent) => __equal(sent, noted);
console.log("required", isWithoutNote({ text: "a", note: undefined }, { text: "a" }), isWithoutNote({ text: "a", note: "b" }, { text: "a" }));
const isSameNote = (noted, draft) => __equal(noted, draft);
console.log("required and optional", isSameNote({ text: "a", note: undefined }, { text: "a" }), isSameNote({ text: "a", note: "b" }, { text: "a" }));
const isPlain = (draft, remarked) => __equal(draft, remarked);
console.log("two optional", isPlain({ text: "a" }, { text: "a" }), isPlain({ text: "a", note: "b" }, { text: "a" }), isPlain({ text: "a" }, { text: "a", remark: 1n }), isPlain({ text: "a", note: "b" }, { text: "a", remark: 1n }));
const hasOnlyText = (texts, sent) => __equal(texts, sent);
console.log("dictionary", hasOnlyText({ text: "a" }, { text: "a" }), hasOnlyText({ text: "a", note: "b" }, { text: "a" }), hasOnlyText({}, { text: "a" }), hasOnlyText({ note: "a" }, { text: "a" }));
const isDraft = (draft, texts) => __equal(draft, texts);
console.log("dictionary and optional", isDraft({ text: "a" }, { text: "a" }), isDraft({ text: "a", note: "b" }, { text: "a", note: "b" }), isDraft({ text: "a" }, { text: "a", note: "b" }));
const isNoted = (noted, texts) => __equal(noted, texts);
console.log("dictionary and undefined", isNoted({ text: "a", note: undefined }, { text: "a" }), isNoted({ text: "a", note: "b" }, { text: "a" }));
const isEmpty = (texts) => __equal(texts, {});
const areEmpty = (counts, name) => __equal(counts, name);
console.log("empty", isEmpty({}), isEmpty({ a: "b" }), areEmpty({}, {}), areEmpty({ name: 1.0 }, { name: "a" }), areEmpty({}, { name: "a" }));
const isKnown = (known, sent) => __equal(known, sent);
console.log("known keys", isKnown({ text: "a", note: undefined }, { text: "a" }), isKnown({ text: "a", note: undefined, x: undefined }, { text: "a" }), isKnown({ text: "a", note: "b" }, { text: "a" }), isKnown({ text: "a", note: undefined, x: "b" }, { text: "a" }));
const isAttribute = (attributes, other) => __equal(attributes, other);
console.log("keys with a pattern", isAttribute({ "data-id": "a" }, { "data-id": "a" }), isAttribute({ "data-id": "a" }, { "data-id": "a", id: "b" }));
// The same holds inside of other values.
const inList = (drafts, sent) => __equal(drafts, sent);
console.log("list", inList([{ text: "a" }], [{ text: "a" }]), inList([{ text: "a", note: "b" }], [{ text: "a" }]), inList([], []), inList([{ text: "a" }], []));
const inTuple = (a, b) => __equal(a, b, { "1": (a, b) => a == b });
console.log("tuple", inTuple([{ k: undefined }, 2n], [{}, 2.0]));
const inRecord = (a, b) => __equal(a, b, { count: (a, b) => a == b });
console.log("record", inRecord({ draft: { text: "a" }, count: 3n }, { draft: { text: "a" }, count: 3.0 }), inRecord({ draft: { text: "a", note: "b" }, count: 3n }, { draft: { text: "a" }, count: 3.0 }));
const inDictionary = (a, b) => !__equal(a, b);
console.log("in dictionary", inDictionary({ x: { text: "a" } }, { x: { text: "a" } }), inDictionary({ x: { text: "a", note: "b" } }, { x: { text: "a" } }));
const inUnion = (a, b) => __equal(a, b);
console.log("union", inUnion({ text: "a" }, { text: "a" }), inUnion({ text: "a", note: "b" }, { text: "a" }), inUnion(undefined, "a"));
const isOutline = (tree, outline) => __equal(tree, outline);
console.log("recursive", isOutline({ name: "a", children: [{ name: "b", children: [] }] }, { name: "a", children: [{ name: "b", children: [] }] }), isOutline({ name: "a", children: [{ name: "b", note: "c", children: [] }] }, { name: "a", children: [{ name: "b", children: [] }] }));
class Post extends __Post {
    draft;
    sent;
    constructor(draft, sent) {
        super();
        this.draft = draft;
        this.sent = sent;
    }
    isUnchanged() { return __equal(this.draft, this.sent); }
}
console.log("class", new Post({ text: "a" }, { text: "a" }).isUnchanged(), new Post({ text: "a", note: "b" }, { text: "a" }).isUnchanged());
// The entry of the dictionary is a text and that of the record isn't, but both can be missing. So `2` still widens.
const besides = (a, b) => __equal(a, b, { "1": (a, b) => a == b });
console.log("missing entry", besides([{ note: undefined }, 2n], [{}, 2.0]), besides([{ note: 1.0 }, 2n], [{ note: "a" }, 2.0]), besides([{ note: undefined }, 2n], [{ note: "a" }, 2.0]));
const isSameEntry = (a, b) => __equal(a, b);
console.log("generic", isSameEntry({ value: { x: 1.0 } }, { value: { x: 1.0 } }), isSameEntry({ value: 1n, note: "a" }, { value: 1n }), isSameEntry({ value: 1n }, { value: 2n }));
const isAbsent = (a, b) => __equal(a, b);
console.log("generic property", isAbsent({ text: "a", value: undefined }, { text: "a" }), isAbsent({ text: "a", value: "b" }, { text: "a" }));
const isEntry = (a, b) => __equal(a, b);
console.log("generic dictionary", isEntry({ value: 1n }, { value: 1n }), isEntry({ value: 1n, other: 2n }, { value: 1n }), isEntry({ value: 1n, other: 2n }, { value: 1n, other: 2n }));
const isOne = (a, b) => __equal(a, b, { value: (a, b) => __equalLiteral(b, a) });
const isOne_1 = (a, b) => __equal(a, b);
console.log("version", isOne({ value: 1n }, { value: 1.0 }), isOne({ value: 1n, note: "a" }, { value: 1.0 }), isOne_1({ value: 1n }, { value: "a" }));
const isInactive = (button, label) => __equal(button, label);
console.log("function", isInactive({ label: "a" }, { label: "a" }), isInactive({ label: "a", onPress: () => "b" }, { label: "a" }));
const isStored = (button, stored) => __equal(button, stored);
console.log("function and dictionary", isStored({ label: "a" }, { label: "a" }), isStored({ label: "a", onPress: () => "b" }, { label: "a", onPress: "b" }));
const inButtons = (a, b) => __equal(a, b);
console.log("functions in a union", inButtons([{ label: "a" }], [{ label: "a" }]), inButtons([{ label: "a", onPress: () => "b" }], [{ label: "a" }]));
const isIdle = (a, b) => __equal(a, b);
console.log("generic function", isIdle({ label: "a", run: () => 1.0 }, { label: "a" }), isIdle({ label: "a" }, { label: "a" }));
//// [staticEqualityUndeclared.classes.mjs]
import { Class as __Class } from "./ts-static-runtime.mjs";
export class Post extends __Class {}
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

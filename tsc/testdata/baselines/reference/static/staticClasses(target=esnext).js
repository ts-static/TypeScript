//// [tests/cases/static/staticClasses.ts] ////

//// [staticClasses.ts]
// The features that a class has.


type Point = { x: double; y: double };

export class Email {
    private constructor(public domain: string, private text: string) {}
    static parse(text: string): Email | Error {
        return text === "" ? new Error("empty") : new Email("example.org", text);
    }
    static readonly(): string { return "a static function"; }
    show(): string { return this.text; }
    withDomain(domain: string): Email { return new Email(domain, this.text); }
    isSameText(other: Email): boolean { return this.text === other.text; }
}

const email = Email.parse("me@example.org");
console.log(match(email, (e: Email) => `${e.show()} at ${e.domain}`, e => e.message));
console.log(match(Email.parse(""), (e: Email) => e.show(), e => e.message));
console.log(match(email, (e: Email) => e.withDomain("a.at").domain, e => e.message));
console.log(match(email, (e: Email) => e.isSameText(e.withDomain("b")), _ => false), Email.readonly());

// Every assignment of a field converts the value, so only `x` is left.
class Fields {
    initial: { x: bigint } = { x: 1 };
    computed = [1, 2].map(n => n + 1);
    assigned: { x: double };
    optional?: string;
    readonly last: double;
    private secret = "s";
    constructor(point: Point, public size: double = 3, { y }: Point = { x: 5.5, y: 6.5 }) {
        this.assigned = point;
        if (this.assigned.x === 1.5) {
            this.last = y;
        } else {
            this.last = 0;
        }
    }
    reveal() { return this.secret; }
}
const wide = { x: 7, z: "dropped" };
const point = { x: 1.5, y: 2.5 };
const fields = new Fields(point);
console.log(fields.initial, fields.computed, fields.assigned, fields.optional, fields.last, fields.size, fields.reveal());
console.log(new Fields({ x: 0.5, y: 1.5 }, 4, point).last);

class FromWide {
    constructor(public narrow: { x: bigint }) {}
    field: { x: bigint } = wide;
}
console.log(new FromWide(wide).narrow, new FromWide(wide).field);

// `this` in arrow functions of a method, and methods that are read without being called.
class Counter {
    constructor(private start: bigint) {}
    get(): bigint { return this.start; }
    addAll(numbers: bigint[]): bigint[] { return numbers.map(n => n + this.start); }
    later(): () => bigint { return () => this.get() + match(this.start, (one: 1) => 100, _ => this.start); }
    itself(): Counter { return this; }
    unbound(): () => bigint { return this.get; }
    fromPattern(): bigint {
        const { get, start } = this;
        return get() + start;
    }
}
const counter = new Counter(1);
const { get } = counter;
const read = counter.get;
console.log(counter.addAll([1, 2]), counter.later()(), counter.itself().get(), counter.unbound()(), counter.fromPattern(), get(), read());

// A field can hold a function, which is not a method.
class Button {
    constructor(public label: string, public onClick: (at: { x: bigint }) => string) {}
    click(at: { x: bigint }): string { return this.onClick(at); }
}
const button = new Button("ok", ({ x }) => `clicked at ${x}`);
console.log(button.click(wide), button.onClick(wide), button.onClick({ x: 2 }));

// Classes that refer to each other, and one without a constructor
class Empty {
    next(): Node2 { return new Node2("n", undefined); }
}
class Node2 {
    constructor(public name: string, public next: Node2 | undefined) {}
    length(): bigint { return this.next === undefined ? 1 : 1 + this.next.length(); }
}
console.log(new Empty().next().name, new Node2("a", new Node2("b", undefined)).length());

// A generic method for which one version is enough
class Box {
    constructor(private n: bigint) {}
    pair<T>(v: T): { n: bigint; v: T } { return { n: this.n, v }; }
}
console.log(new Box(1).pair("a"), new Box(2).pair({ x: 1.5 }).v.x);

// JavaScript objects inherit a method with this name.
class Named {
    constructor(private name: string) {}
    toString(): string { return this.name; }
}
console.log(new Named("n").toString());


//// [staticClasses.js]
// The features that a class has.
import { Error as __Error, console as __console } from "./ts-static-runtime.mjs";
import { Email as __Email, Fields as __Fields, FromWide as __FromWide, Counter as __Counter, Button as __Button, Empty as __Empty, Node2 as __Node2, Box as __Box, Named as __Named } from "./staticClasses.classes.mjs";
export class Email extends __Email {
    domain;
    text;
    constructor(domain, text) {
        super();
        this.domain = domain;
        this.text = text;
    }
    static parse(text) {
        return text === "" ? new __Error("empty") : new Email("example.org", text);
    }
    static readonly() { return "a static function"; }
    show() { return this.text; }
    withDomain(domain) { return new Email(domain, this.text); }
    isSameText(other) { return this.text === other.text; }
}
const email = Email.parse("me@example.org");
console.log(email instanceof __Email ? ((e) => `${e.show()} at ${e.domain}`)(email) : (e => e.message)(email));
console.log((v_1 => v_1 instanceof __Email ? ((e) => e.show())(v_1) : (e => e.message)(v_1))(Email.parse("")));
console.log(email instanceof __Email ? ((e) => e.withDomain("a.at").domain)(email) : (e => e.message)(email));
console.log(email instanceof __Email ? ((e) => e.isSameText(e.withDomain("b")))(email) : (_ => false)(email), Email.readonly());
// Every assignment of a field converts the value, so only `x` is left.
class Fields extends __Fields {
    size;
    initial = { x: 1n };
    computed = [1n, 2n].map(n => n + 1n);
    assigned;
    optional;
    last;
    secret = "s";
    constructor(point, size = 3, { y } = { x: 5.5, y: 6.5 }) {
        super();
        this.size = size;
        this.assigned = __convert_1(point);
        if (this.assigned.x === 1.5) {
            this.last = y;
        }
        else {
            this.last = 0;
        }
    }
    reveal() { return this.secret; }
}
const wide = { x: 7n, z: "dropped" };
const point = { x: 1.5, y: 2.5 };
const fields = new Fields(point);
console.log(fields.initial, fields.computed, fields.assigned, fields.optional, fields.last, fields.size, fields.reveal());
console.log(new Fields({ x: 0.5, y: 1.5 }, 4, point).last);
class FromWide extends __FromWide {
    narrow;
    constructor(narrow) {
        super();
        this.narrow = narrow;
    }
    field = __convert_2(wide);
}
console.log(new FromWide(__convert_3(wide)).narrow, new FromWide(__convert_3(wide)).field);
// `this` in arrow functions of a method, and methods that are read without being called.
class Counter extends __Counter {
    start;
    constructor(start) {
        super();
        this.start = start;
    }
    get() { return this.start; }
    addAll(numbers) { return numbers.map(n => n + this.start); }
    later() { return () => this.get() + (v_2 => v_2 === 1n ? ((one) => 100n)(v_2) : (_ => this.start)(v_2))(this.start); }
    itself() { return this; }
    unbound() { return __bind_1(this, "get"); }
    fromPattern() {
        const { get, start } = __convert_4(this);
        return get() + start;
    }
}
const counter = new Counter(1n);
const { get } = __convert_5(counter);
const read = __bind_1(counter, "get");
console.log(counter.addAll([1n, 2n]), counter.later()(), counter.itself().get(), counter.unbound()(), counter.fromPattern(), get(), read());
// A field can hold a function, which is not a method.
class Button extends __Button {
    label;
    onClick;
    constructor(label, onClick) {
        super();
        this.label = label;
        this.onClick = onClick;
    }
    click(at) { return this.onClick(at); }
}
const button = new Button("ok", ({ x }) => `clicked at ${x}`);
__console.log(button.click(__convert_6(wide)), button.onClick(__convert_7(wide)), button.onClick({ x: 2n }));
// Classes that refer to each other, and one without a constructor
class Empty extends __Empty {
    next() { return new Node2("n", undefined); }
}
class Node2 extends __Node2 {
    name;
    next;
    constructor(name, next) {
        super();
        this.name = name;
        this.next = next;
    }
    length() { return this.next === undefined ? 1n : 1n + this.next.length(); }
}
__console.log(new Empty().next().name, new Node2("a", new Node2("b", undefined)).length());
// A generic method for which one version is enough
class Box extends __Box {
    n;
    constructor(n) {
        super();
        this.n = n;
    }
    pair(v) { return { n: this.n, v }; }
}
console.log(new Box(1n).pair("a"), new Box(2n).pair({ x: 1.5 }).v.x);
// JavaScript objects inherit a method with this name.
class Named extends __Named {
    name;
    constructor(name) {
        super();
        this.name = name;
    }
    toString() { return this.name; }
}
console.log(new Named("n").toString());
function __convert_1(v) {
    return { x: v.x };
}
function __convert_2(v) {
    return { x: v.x };
}
function __convert_3(v) {
    return { x: v.x };
}
function __bind_1(v, name) {
    const f = v?.[name];
    return f === void 0 || Object.hasOwn(v, name) ? f : f.bind(v);
}
function __convert_4(v) {
    return { ...v, get: __bind_1(v, "get") };
}
function __convert_5(v) {
    return { get: __bind_1(v, "get") };
}
function __convert_6(v) {
    return { x: v.x };
}
function __convert_7(v) {
    return { x: v.x };
}
//// [staticClasses.classes.mjs]
import { Class as __Class } from "./ts-static-runtime.mjs";
export class Email extends __Class {}
export class Fields extends __Class {}
export class FromWide extends __Class {}
export class Counter extends __Class {}
export class Button extends __Class {}
export class Empty extends __Class {}
export class Node2 extends __Class {}
export class Box extends __Class {}
export class Named extends __Class {}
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

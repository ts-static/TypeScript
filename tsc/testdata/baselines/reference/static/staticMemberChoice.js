//// [tests/cases/static/staticMemberChoice.ts] ////

//// [staticMemberChoice.ts]
// Which member of a union takes a value: its own type if that is a member, and otherwise the first one that it converts to.
// See docs/ts-static/member-choice.md and ADR 0004.


export {};

type Animal = { name: string };
type Dog = { name: string; breed: string };
type OrDog<T> = T | Dog;
type Person = { name: string; phone?: string };
type Company = { name: string; vat?: string };

const tom: Animal = { name: "Tom" };
const rex: Dog = { name: "Rex", breed: "Collie" };
const ann: Person = { name: "Ann", phone: "555" };
const acme: Company = { name: "Acme", vat: "U1" };
const choose = (b: boolean) => b ? ann : acme;
const contact = choose(false);

// A value whose type is a member stays whole.
const pet: OrDog<Animal> = rex;
const list: OrDog<Animal>[] = [tom, rex];
const box: { pet: OrDog<Animal> } = { pet: rex };
const entries: { [key: string]: OrDog<Animal> } = { a: rex };
const tuple: [OrDog<Animal>, bigint] = [rex, 1];
const make: () => OrDog<Animal> = () => rex;
const show = (v: OrDog<Animal>) => v;
console.log(pet, list, box, entries, tuple, make(), show(rex));

// A type that is written again is the same member.
const again: OrDog<Animal> = ((dog: { breed: string; name: string }) => dog)(rex);
console.log(again);

// So does each member of a joined value.
const orNull: typeof contact | null = contact;
const orText = (v: typeof contact): typeof contact | string => v;
const back: typeof contact = acme;
const inside: { item: typeof contact | null }[] = [{ item: contact }];
console.log(orNull, orText(contact), orText(acme), back, inside);

// A return type can be such a union, also inside of another type.
const written = (b: boolean): Person | Company => b ? ann : acme;
const twoReturns = (b: boolean): Person | Company => { if (b) return ann; return acme; };
type Make = (b: boolean) => Person | Company;
const made: Make = written;
console.log(written(false), twoReturns(false), made(false));

// Conditional and mapped types can create such unions, too.
type Pet<T> = T extends "any" ? Animal : Dog;
const conditional: Pet<"any" | "dog"> = rex;
type OrDogs<T> = { [K in keyof T]: T[K] | Dog };
const mapped: OrDogs<{ pet: Animal }> = { pet: rex };
type Values<T> = T[keyof T];
const value: Values<{ a: Animal; b: Dog }> = rex;
console.log(conditional, mapped, value);

// Types that grow choose the same on every level.
type Deep<T> = { v: T | Dog; n?: Deep<T[]> };
type Dogs<T> = { v: Dog; n?: Dogs<T[]> };
const deep: Deep<Animal> = { v: rex, n: { v: rex } };
const dogs: Dogs<Animal> = { v: rex, n: { v: rex, n: { v: rex } } };
const deepDogs: Deep<Animal> = dogs;
console.log(deep, deepDogs);

// The type parameter hides the better member.
const forget = <T>(v: T, dog: Dog): T | Animal => dog;
console.log(forget<Dog>(rex, rex));

// Literals keep their value next to their base type. Otherwise, the first member decides.
type Size = 1 | double;
const added = (v: Size): Size | bigint => v;
const generic = <T>(v: T): T | bigint => v;
const kind = (v: bigint | double): string => match(v, (b: bigint) => "bigint", rest => "double");
const one: Size = 1;
console.log(kind(one), kind(added(one)), kind(generic<Size>(one)), kind(3));
const amount: double | bigint = 3;
console.log(amount, kind(amount));
type Price = 1.5 | decimal;
const priced = (v: Price): Price | double => v;
const kindOfPrice = (v: Price | double): string => match(v, (d: decimal) => "decimal", rest => "double");
console.log(kindOfPrice(priced(1.5)), kindOfPrice(priced(((d: decimal) => d)(2.5))));
const record = (v: { size: Size }): { size: Size | bigint } => v;
console.log(record({ size: 1 }));

// Functions: a label for each member, also if an earlier one is more general.
const hello: (name: string) => string = name => name;
const hi: () => string = () => "hi";
const either = <S, T>(b: boolean, left: S, right: T): S | T => b ? left : right;
const branch = (b: boolean) => b ? hello : hi;
const functions = branch(true);
const slot: typeof functions = hi;
const kindOf = (f: typeof functions) => match(f, (s: () => string) => "short", _ => "long");
console.log(kindOf(slot), kindOf(branch(true)), kindOf(branch(false)), kindOf(either(false, hello, hi)), kindOf(either(true, hello, hi)));
console.log([hello, hi].map(f => match(f, (s: () => string) => "short", _ => "long")));
const orHello = (f: typeof hello | undefined) => f ?? hi;
console.log(kindOf(orHello(undefined)), kindOf(orHello(hello)));
const withShort: { f?: () => string } = { f: hi };
const spread = { f: hello, ...withShort };
const spreadNone = { f: hello, ...(((v: { f?: () => string }) => v)({})) };
console.log(kindOf(spread.f), kindOf(spreadNone.f));

// A call passes everything that some member declares.
const forPerson = (p: Person) => p.phone ?? "no phone";
const forCompany = (c: Company) => c.vat ?? "no vat";
const run = (b: boolean) => b ? forPerson : forCompany;
console.log(run(false)(acme), run(true)(ann), either(false, forPerson, forCompany)(acme));


//// [staticMemberChoice.js]
// Which member of a union takes a value: its own type if that is a member, and otherwise the first one that it converts to.
// See docs/ts-static/member-choice.md and ADR 0004.
import { console as __console, decimal as __decimal, toDecimal as __toDecimal } from "./ts-static-runtime.mjs";
const tom = { name: "Tom" };
const rex = { name: "Rex", breed: "Collie" };
const ann = { name: "Ann", phone: "555" };
const acme = { name: "Acme", vat: "U1" };
const choose = (b) => b ? ann : acme;
const contact = choose(false);
// A value whose type is a member stays whole.
const pet = rex;
const list = [tom, rex];
const box = { pet: rex };
const entries = { a: rex };
const tuple = [rex, 1n];
const make = () => rex;
const show = (v) => v;
console.log(pet, list, box, entries, tuple, make(), show(rex));
// A type that is written again is the same member.
const again = ((dog) => dog)(rex);
console.log(again);
// So does each member of a joined value.
const orNull = contact;
const orText = (v) => v;
const back = acme;
const inside = [{ item: contact }];
console.log(orNull, orText(contact), orText(acme), back, inside);
// A return type can be such a union, also inside of another type.
const written = (b) => b ? ann : acme;
const twoReturns = (b) => { if (b)
    return ann; return acme; };
const made = written;
console.log(written(false), twoReturns(false), made(false));
const conditional = rex;
const mapped = { pet: rex };
const value = rex;
console.log(conditional, mapped, value);
const deep = { v: rex, n: { v: rex } };
const dogs = { v: rex, n: { v: rex, n: { v: rex } } };
const deepDogs = dogs;
console.log(deep, deepDogs);
// The type parameter hides the better member.
const forget = (v, dog) => __convert_1(dog);
console.log(forget(rex, rex));
const added = (v) => v;
const generic = (v) => v;
const kind = (v) => typeof v === "bigint" ? ((b) => "bigint")(v) : (rest => "double")(v);
const one = 1n;
__console.log(kind(one), kind(added(one)), kind(generic(one)), kind(3n));
const amount = 3;
console.log(amount, kind(amount));
const priced = (v) => v;
const kindOfPrice = (v) => v instanceof __decimal ? ((d) => "decimal")(v) : (rest => "double")(v);
__console.log(kindOfPrice(priced(1.5)), kindOfPrice(priced(((d) => d)(__toDecimal(2.5)))));
const record = (v) => v;
console.log(record({ size: 1n }));
// Functions: a label for each member, also if an earlier one is more general.
const hello = name => name;
const hi = () => "hi";
const either = (b, left, right) => b ? left : right;
const either_1 = (b, left, right) => b ? __label_1(left, 0) : __label_1(right, 1);
const branch = (b) => b ? __label_1(hello, 0) : __label_1(hi, 1);
const functions = branch(true);
const slot = __label_1(hi, 1);
const kindOf = (f) => f.label === 1 ? ((s) => "short")(f) : (_ => "long")(f);
console.log(kindOf(slot), kindOf(branch(true)), kindOf(branch(false)), kindOf(either_1(false, hello, hi)), kindOf(either_1(true, hello, hi)));
console.log([__label_1(hello, 0), __label_1(hi, 1)].map(f => f.label === 1 ? ((s) => "short")(f) : (_ => "long")(f)));
const orHello = (f) => __convert_2(f) ?? __label_1(hi, 1);
console.log(kindOf(orHello(undefined)), kindOf(orHello(hello)));
const withShort = { f: hi };
const spread = { f: __label_1(hello, 0), ...__convert_3(withShort) };
const spreadNone = { f: __label_1(hello, 0), ...__convert_4((((v) => v)({}))) };
console.log(kindOf(spread.f), kindOf(spreadNone.f));
// A call passes everything that some member declares.
const forPerson = (p) => p.phone ?? "no phone";
const forCompany = (c) => c.vat ?? "no vat";
const run = (b) => b ? __label_1(forPerson, 0) : __label_1(forCompany, 1);
__console.log(__convert_5(run(false))(acme), __convert_5(run(true))(ann), __convert_5(either_1(false, forPerson, forCompany))(acme));
function __convert_1(v) {
    return { name: v.name };
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_2(v) {
    return typeof v === "function" ? __label_1(v, 0) : v;
}
function __convert_3(v) {
    return { ...(Object.hasOwn(v, "f") && { f: __label_1(v.f, 1) }) };
}
function __convert_4(v) {
    return { ...(Object.hasOwn(v, "f") && { f: __label_1(v.f, 1) }) };
}
function __convert_5(v) {
    return v.label === 0 ? __convert_8(v) : __convert_6(v);
}
function __convert_6(f) {
    return a1 => f(__convert_7(a1));
}
function __convert_7(v) {
    return { name: v.name, ...(Object.hasOwn(v, "vat") && { vat: v.vat }) };
}
function __convert_8(f) {
    return a1 => f(__convert_9(a1));
}
function __convert_9(v) {
    return { name: v.name, ...(Object.hasOwn(v, "phone") && { phone: v.phone }) };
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

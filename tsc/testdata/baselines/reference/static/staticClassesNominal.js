//// [tests/cases/static/staticClassesNominal.ts] ////

//// [staticClassesNominal.ts]
// A class is told apart by its declaration, not by its members.


export {};

class Meter { constructor(public value: double) {} }
class Second { constructor(public value: double) {} }
type Value = { value: double };
type Dictionary = { [key: string]: double };

const kind = (v: Meter | Second | Value | bigint[] | null) => match(v,
    (m: Meter) => `meter ${m.value}`,
    (s: Second) => `second ${s.value}`,
    (r: Value) => `record ${r.value}`,
    (xs: bigint[]) => "array",
    _ => "null");
console.log(kind(new Meter(1)), kind(new Second(2)), kind({ value: 3 }), kind([1]), kind(null));

const inDictionary = (v: Dictionary | Meter) => match(v, (d: Dictionary) => "dictionary", m => `meter ${m.value}`);
console.log(inDictionary({ value: 1 }), inDictionary(new Meter(1)));

// Conversions of a union leave the values of classes as they are.
type Wide = { value: double; extra: string };
const narrow = (v: Wide | Meter | Second): Value | Second | Meter => v;
console.log(kind(narrow({ value: 1, extra: "e" })), kind(narrow(new Meter(1))), kind(narrow(new Second(1))));
const wide: Wide = { value: 1, extra: "e" };
const list: (Meter | Value)[] = [new Meter(1), wide].map(v => v);
console.log(list.map(kind).join(", "));
const inRecord: { v: Meter | Value } = { v: wide };
console.log(kind(inRecord.v));

// A pattern without a type selects the classes with a public member of this name, and binds methods.
class Circle {
    constructor(public radius: double, private name: string) {}
    area(): double { return this.radius * this.radius * 3; }
}
class Named { constructor(public name: string) {} }
const describe = (v: Circle | Named | { side: double }) => match(v,
    ({ name }) => `named ${name}`,
    ({ side }) => `square ${side}`,
    ({ area, radius }) => `circle ${area()} ${radius}`);
console.log(describe(new Circle(2, "c")), describe(new Named("n")), describe({ side: 2 }));
const annotated = (v: Circle | string) => match(v, ({ area }: Circle) => area(), _ => 0.0);
console.log(annotated(new Circle(1, "c")));

// In generic code, where the type of the value is only known as `T`
const isMeter = <T>(v: T): boolean => match(v, (_: Meter) => true, _ => false);
const isValue = <T>(v: T): boolean => match(v, (_: Value) => true, _ => false);
console.log(isMeter(new Meter(1)), isMeter(new Second(1)), isMeter({ value: 1.5 }), isMeter("a"), isMeter(null));
console.log(isValue(new Meter(1)), isValue(new Error("a")), isValue({ value: 1.5 }), isValue(undefined));
const same = <T extends Meter>(v: T): T => v;
console.log(same(new Meter(4)).value);

// A discriminant narrows classes too.
class Cat { constructor(public lives: bigint) {} kind: "cat" = "cat"; }
class Dog { kind: "dog" = "dog"; bark(): string { return "wau"; } }
const speak = (v: Cat | Dog) => v.kind === "cat" ? `${v.lives}` : v.bark();
console.log(speak(new Cat(9)), speak(new Dog()));

// Fields with functions that need labels
class Labelled { constructor(public f: (() => string) | (() => double)) {} }
const call = (v: Labelled) => match(v.f, (s: () => string) => s(), d => `${d()}`);
console.log(call(new Labelled(() => "text")), call(new Labelled(() => 1.5)));
const fromField = (v: Labelled | { f: (() => double) | (() => string) }) => match(v.f, (s: () => string) => s(), d => `${d()}`);
console.log(fromField(new Labelled(() => "text")), fromField({ f: () => "record" }), fromField(new Labelled(() => 2.5)));
const viaPattern = ({ f }: Labelled) => match(f, (s: () => string) => s(), d => `${d()}`);
console.log(viaPattern(new Labelled(() => "text")), viaPattern(new Labelled(() => 1.5)));

// The names of the program don't matter to the emitted tests, and neither does the order of the declarations.
const before = (v: Later | string) => match(v, (Later: Later) => Later.x, s => s);
console.log(before("before"));
class Later { x: string = "later"; }
console.log(before(new Later()));
class decimal { digits: string = "own"; }
const own = (v: decimal | { digits: string }) => match(v, (d: decimal) => "class", r => "record");
console.log(own(new decimal()), own({ digits: "1" }));
class Class { x: bigint = 1; }
class __Class { x: bigint = 2; }
const which = (v: Class | __Class | { x: bigint }) => match(v, (c: Class) => "Class", (c: __Class) => "__Class", r => "record");
console.log(which(new Class()), which(new __Class()), which({ x: 3 }));
class Error2 { x: bigint = 1; }
const __Error2 = "a variable of the program";
console.log(match(new Error2(), ({ x }) => x), __Error2);


//// [staticClassesNominal.js]
// A class is told apart by its declaration, not by its members.
import { Class as __Class_1, Error as __Error, console as __console } from "./ts-static-runtime.mjs";
import { Meter as __Meter, Second as __Second, Circle as __Circle, Named as __Named, Cat as __Cat, Dog as __Dog, Labelled as __Labelled, Later as __Later, decimal as __decimal, Class as __Class_2, __Class as ____Class, Error2 as __Error2_1 } from "./staticClassesNominal.classes.mjs";
class Meter extends __Meter {
    value;
    constructor(value) {
        super();
        this.value = value;
    }
}
class Second extends __Second {
    value;
    constructor(value) {
        super();
        this.value = value;
    }
}
const kind = (v) => v instanceof __Meter ? ((m) => `meter ${m.value}`)(v) : v instanceof __Second ? ((s) => `second ${s.value}`)(v) : v !== null && !Array.isArray(v) ? ((r) => `record ${r.value}`)(v) : Array.isArray(v) ? ((xs) => "array")(v) : (_ => "null")(v);
__console.log(kind(new Meter(1)), kind(new Second(2)), kind({ value: 3 }), kind([1n]), kind(null));
const inDictionary = (v) => !(v instanceof __Class_1) ? ((d) => "dictionary")(v) : (m => `meter ${m.value}`)(v);
__console.log(inDictionary({ value: 1 }), inDictionary(new Meter(1)));
const narrow = (v) => __convert_1(v);
__console.log(kind(narrow({ value: 1, extra: "e" })), kind(narrow(new Meter(1))), kind(narrow(new Second(1))));
const wide = { value: 1, extra: "e" };
const list = __convert_3([new Meter(1), wide].map(v => v));
console.log(list.map(kind).join(", "));
const inRecord = __convert_5({ v: wide });
console.log(kind(inRecord.v));
// A pattern without a type selects the classes with a public member of this name, and binds methods.
class Circle extends __Circle {
    radius;
    name;
    constructor(radius, name) {
        super();
        this.radius = radius;
        this.name = name;
    }
    area() { return this.radius * this.radius * 3; }
}
class Named extends __Named {
    name;
    constructor(name) {
        super();
        this.name = name;
    }
}
const describe = (v) => v instanceof __Named ? (({ name }) => `named ${name}`)(v) : !(v instanceof __Class_1) ? (({ side }) => `square ${side}`)(v) : ((p_1) => {
    const { area, radius } = __convert_6(p_1);
    return `circle ${area()} ${radius}`;
})(v);
__console.log(describe(new Circle(2, "c")), describe(new Named("n")), describe({ side: 2 }));
const annotated = (v) => v instanceof __Circle ? ((p_2) => {
    const { area } = __convert_7(p_2);
    return area();
})(v) : (_ => 0.0)(v);
console.log(annotated(new Circle(1, "c")));
// In generic code, where the type of the value is only known as `T`
const isMeter = (v) => v instanceof __Meter ? ((_) => true)(v) : (_ => false)(v);
const isValue = (v) => typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof __Class_1) && typeof v.value === "number" ? ((_) => true)(__convert_8(v)) : (_ => false)(v);
console.log(isMeter(new Meter(1)), isMeter(new Second(1)), isMeter({ value: 1.5 }), isMeter("a"), isMeter(null));
console.log(isValue(new Meter(1)), isValue(new __Error("a")), isValue({ value: 1.5 }), isValue(undefined));
const same = (v) => v;
console.log(same(new Meter(4)).value);
// A discriminant narrows classes too.
class Cat extends __Cat {
    lives;
    constructor(lives) {
        super();
        this.lives = lives;
    }
    kind = "cat";
}
class Dog extends __Dog {
    kind = "dog";
    bark() { return "wau"; }
}
const speak = (v) => v.kind === "cat" ? `${v.lives}` : v.bark();
__console.log(speak(new Cat(9n)), speak(new Dog()));
// Fields with functions that need labels
class Labelled extends __Labelled {
    f;
    constructor(f) {
        super();
        this.f = f;
    }
}
const call = (v) => (v_1 => v_1.label === 0 ? ((s) => s())(v_1) : (d => `${d()}`)(v_1))(v.f);
__console.log(call(new Labelled(__label_1(() => "text", 0))), call(new Labelled(__label_1(() => 1.5, 1))));
const fromField = (v) => (v_2 => v_2.label === 0 ? ((s) => s())(v_2) : (d => `${d()}`)(v_2))(__convert_9(v).f);
__console.log(fromField(new Labelled(__label_1(() => "text", 0))), fromField(__convert_12({ f: () => "record" })), fromField(new Labelled(__label_1(() => 2.5, 1))));
const viaPattern = ({ f }) => f.label === 0 ? ((s) => s())(f) : (d => `${d()}`)(f);
__console.log(viaPattern(new Labelled(__label_1(() => "text", 0))), viaPattern(new Labelled(__label_1(() => 1.5, 1))));
// The names of the program don't matter to the emitted tests, and neither does the order of the declarations.
const before = (v) => v instanceof __Later ? ((Later) => Later.x)(v) : (s => s)(v);
console.log(before("before"));
class Later extends __Later {
    x = "later";
}
console.log(before(new Later()));
class decimal extends __decimal {
    digits = "own";
}
const own = (v) => v instanceof __decimal ? ((d) => "class")(v) : (r => "record")(v);
console.log(own(new decimal()), own({ digits: "1" }));
class Class extends __Class_2 {
    x = 1n;
}
class __Class extends ____Class {
    x = 2n;
}
const which = (v) => v instanceof __Class_2 ? ((c) => "Class")(v) : v instanceof ____Class ? ((c) => "__Class")(v) : (r => "record")(v);
console.log(which(new Class()), which(new __Class()), which({ x: 3n }));
class Error2 extends __Error2_1 {
    x = 1n;
}
const __Error2 = "a variable of the program";
console.log((v_3 => (({ x }) => x)(v_3))(new Error2()), __Error2);
function __convert_1(v) {
    return !(v instanceof __Class_1) ? __convert_2(v) : v;
}
function __convert_2(v) {
    return { value: v.value };
}
function __convert_3(v) {
    return v.map(__convert_4);
}
function __convert_4(v) {
    return !(v instanceof __Class_1) ? __convert_2(v) : v;
}
function __convert_5(v) {
    return { v: __convert_2(v.v) };
}
function __convert_6(v) {
    return { ...v, area: __bind_1(v, "area") };
}
function __bind_1(v, name) {
    const f = v?.[name];
    return f === void 0 || Object.hasOwn(v, name) ? f : f.bind(v);
}
function __convert_7(v) {
    return { area: __bind_1(v, "area") };
}
function __convert_8(v) {
    return { value: v.value };
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_9(v) {
    return !(v instanceof __Class_1) ? __convert_10(v) : v;
}
function __convert_10(v) {
    return { f: __convert_11(v.f) };
}
function __convert_11(v) {
    return v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
function __convert_12(v) {
    return { f: __label_1(v.f, 1) };
}
//// [staticClassesNominal.classes.mjs]
import { Class as ___Class } from "./ts-static-runtime.mjs";
export class Meter extends ___Class {}
export class Second extends ___Class {}
export class Circle extends ___Class {}
export class Named extends ___Class {}
export class Cat extends ___Class {}
export class Dog extends ___Class {}
export class Labelled extends ___Class {}
export class Later extends ___Class {}
export class decimal extends ___Class {}
export class Class extends ___Class {}
export class __Class extends ___Class {}
export class Error2 extends ___Class {}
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

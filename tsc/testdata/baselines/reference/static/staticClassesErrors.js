//// [tests/cases/static/staticClassesErrors.ts] ////

//// [staticClassesErrors.ts]
// The features of a class that ts-static doesn't have, and the places where it can't be declared.


export {};

class Base { x: bigint = 1; }
type HasX = { x: bigint };
class Extended extends Base {}
class Implemented implements HasX { x: bigint = 1; }
abstract class Abstract { abstract f(): void; }
class Protected {
    protected x: bigint = 1;
    constructor(protected y: bigint) {}
}
class Generic<T> { constructor(public v: T) {} }
class Accessors {
    get x(): bigint { return 1; }
    set x(v: bigint) {}
}
class AutoAccessor { accessor x: bigint = 1; }
class Static {
    static count: bigint = 0;
    static { console.log("runs"); }
}
class PrivateName {
    #text = "a";
    #show(): string { return "a"; }
}
class Computed {
    ["a" + "b"](): bigint { return 1; }
    ["c"]: bigint = 1;
    1: bigint = 1;
}
class Index { [key: string]: bigint; }
class Overloaded {
    constructor(x: string);
    constructor(x: bigint);
    constructor(x: string | bigint) {}
    f(x: string): string;
    f(x: bigint): bigint;
    f(x: string | bigint): string | bigint { return x; }
}
class OptionalMethod { f?(): void; }
class Asserted { x!: bigint; }
class Untyped {
    x;
    constructor() { this.x = 1; }
}
class Returned {
    constructor(v: Returned) { return v; }
}
class Inherited {
    toString: string = "a";
    valueOf?: bigint;
    __proto__(): bigint { return 1; }
    constructor(public hasOwnProperty: bigint) {}
}
class Overridden { override f(): void {} }
class Declared { declare x: bigint; }
const decorate = (v: Base): Base => v;
@decorate
class Decorated {}
class ReturnsThis {
    f(): this { return this; }
}
class Versions {
    // It would need several versions.
    isText<T>(v: T): boolean { return match(v, (_: { a: () => string }) => true, _ => false); }
}

const expression = class { x: bigint = 1; };
const nested = () => {
    class Inner { x: bigint = 1; }
    return 1;
};
{
    class InBlock {}
}


//// [staticClassesErrors.js]
// The features of a class that ts-static doesn't have, and the places where it can't be declared.
import { Base as __Base, Abstract as __Abstract, Protected as __Protected, Generic as __Generic, Accessors as __Accessors, AutoAccessor as __AutoAccessor, Static as __Static, PrivateName as __PrivateName, Computed as __Computed, Index as __Index, Overloaded as __Overloaded, OptionalMethod as __OptionalMethod, Asserted as __Asserted, Untyped as __Untyped, Returned as __Returned, Inherited as __Inherited, Overridden as __Overridden, Declared as __Declared, Decorated as __Decorated, ReturnsThis as __ReturnsThis, Versions as __Versions, Inner as __Inner, InBlock as __InBlock } from "./staticClassesErrors.classes.mjs";
class Base extends __Base {
    x = 1n;
}
class Extended extends Base {
}
class Implemented {
    x = 1n;
}
class Abstract extends __Abstract {
}
class Protected extends __Protected {
    y;
    x = 1n;
    constructor(y) {
        super();
        this.y = y;
    }
}
class Generic extends __Generic {
    v;
    constructor(v) {
        super();
        this.v = v;
    }
}
class Accessors extends __Accessors {
    get x() { return 1n; }
    set x(v) { }
}
class AutoAccessor extends __AutoAccessor {
    accessor x = 1n;
}
class Static extends __Static {
    static count = 0n;
    static { console.log("runs"); }
}
class PrivateName extends __PrivateName {
    #text = "a";
    #show() { return "a"; }
}
class Computed extends __Computed {
    ["a" + "b"]() { return 1n; }
    ["c"] = 1n;
    1 = 1n;
}
class Index extends __Index {
}
class Overloaded extends __Overloaded {
    constructor(x) { super(); }
    f(x) { return x; }
}
class OptionalMethod extends __OptionalMethod {
}
class Asserted extends __Asserted {
    x;
}
class Untyped extends __Untyped {
    x;
    constructor() { super(); this.x = 1n; }
}
class Returned extends __Returned {
    constructor(v) { super(); return v; }
}
class Inherited extends __Inherited {
    hasOwnProperty;
    toString = "a";
    valueOf;
    __proto__() { return 1n; }
    constructor(hasOwnProperty) {
        super();
        this.hasOwnProperty = hasOwnProperty;
    }
}
class Overridden extends __Overridden {
    f() { }
}
class Declared extends __Declared {
}
const decorate = (v) => v;
@decorate
class Decorated extends __Decorated {
}
class ReturnsThis extends __ReturnsThis {
    f() { return this; }
}
class Versions extends __Versions {
    // It would need several versions.
    isText(v) { return match(v, (_) => true, _ => false); }
}
const expression = class {
    x = 1n;
};
const nested = () => {
    class Inner extends __Inner {
        x = 1n;
    }
    return 1n;
};
{
    class InBlock extends __InBlock {
    }
}
//// [staticClassesErrors.classes.mjs]
import { Class as __Class } from "./ts-static-runtime.mjs";
export class Base extends __Class {}
export class Abstract extends __Class {}
export class Protected extends __Class {}
export class Generic extends __Class {}
export class Accessors extends __Class {}
export class AutoAccessor extends __Class {}
export class Static extends __Class {}
export class PrivateName extends __Class {}
export class Computed extends __Class {}
export class Index extends __Class {}
export class Overloaded extends __Class {}
export class OptionalMethod extends __Class {}
export class Asserted extends __Class {}
export class Untyped extends __Class {}
export class Returned extends __Class {}
export class Inherited extends __Class {}
export class Overridden extends __Class {}
export class Declared extends __Class {}
export class Decorated extends __Class {}
export class ReturnsThis extends __Class {}
export class Versions extends __Class {}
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

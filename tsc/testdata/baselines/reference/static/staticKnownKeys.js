//// [tests/cases/static/staticKnownKeys.ts] ////

//// [staticKnownKeys.ts]
// A comparison such as `d.a !== undefined` makes `a` a known key in the type of the dictionary, and of every record around it.
type D = { [key: string]: string };
type Known = { a: string; [key: string]: string };
const needs = (r: { a: string }): string => r.a;
const needsBoth = (r: { a: string; b: string }): string => r.a + r.b;
const x: D = { a: "x" };
const xy: D = { a: "x", b: "y" };

// Both operators and branches, and both ways to write the key
const branch = (d: D): string => d.a !== undefined ? needs(d) : "none";
const other = (d: D): string => d["a"] === undefined ? "none" : needs(d);
const swapped = (d: D): string => undefined !== d.a ? needs(d) : "none";
const early = (d: D): string => {
    if (d.a === undefined) {
        return "none";
    }
    return needs(d);
};
console.log(branch(x), branch({}), other(x), other({}), swapped(x), swapped({}), early(x), early({})); // x none x none …

// Several checks
const and = (d: D): string => d.a !== undefined && d.b !== undefined ? needsBoth(d) : "none";
const or = (d: D): string => d.a === undefined || d.b === undefined ? "none" : needsBoth(d);
const nestedIf = (d: D): string => {
    if (d.b !== undefined) {
        if (d.a !== undefined) {
            return needsBoth(d);
        }
        return d.b;
    }
    return "none";
};
console.log(and(xy), and(x), or(xy), or(x), nestedIf(xy), nestedIf({ b: "y" }), nestedIf(x)); // xy none xy none xy y none

// Where branches meet, the dictionary has its declared type again
const meet = (d: D): D => {
    if (d.a !== undefined) {
        console.log(needs(d));
    }
    const e = d;
    return e;
};
const meetNullable = (d: D | null): D | null => {
    if (d !== null) {
        if (d.a !== undefined) {
            console.log(needs(d));
        }
        const e = d;
        return e;
    }
    return d;
};
const eitherOne = (d: D): string => {
    if (d.a === undefined && d.b === undefined) {
        return "none";
    }
    const e = d;
    return e.a ?? e.b ?? "?";
};
console.log(meet(x), meetNullable(x), meetNullable(null), eitherOne(x), eitherOne({ b: "y" }), eitherOne({}));

// The key stays known in copies, closures, results, spreads, patterns and type arguments
const copy = (d: D): string => {
    if (d.a === undefined) return "none";
    const e = d;
    const a: string = e.a;
    const read = (): string => needs(d);
    const { a: b } = d;
    const c: string = b;
    return a + read() + c;
};
const result = (d: D) => d.a !== undefined ? d : null;
const spread = (d: D) => d.a !== undefined ? { ...d, b: 1 } : null;
const same = <T extends { [key: string]: string }>(v: T): T => v;
const argument = (d: D): string => d.a !== undefined ? same(d).a : "none";
const strict = <T extends Known>(v: T): string => v.a;
const constraint = (d: D): string => d.a !== undefined ? strict(d) : "none";
console.log(copy(x), copy({}), result(xy)?.a, result({}), spread(xy)?.a, argument(x), constraint(x)); // xxx none x null x x x

// A condition with a name
const alias = (d: D): string => {
    const has = d.a !== undefined;
    return has ? needs(d) : "none";
};
const aliasOfRead = (d: D): string => {
    const a = d.a;
    return a !== undefined ? needs(d) : "none";
};
const aliasOfPattern = (d: D): string => {
    const { a } = d;
    return a !== undefined ? needs(d) : "none";
};
console.log(alias(x), alias({}), aliasOfRead(x), aliasOfRead({}), aliasOfPattern(x), aliasOfPattern({}));

// Literals
type Kinds = { [key: string]: "x" | "y" | bigint };
const literal = (d: D): { a: "x" } | null => d.a === "x" ? d : null;
const literals = (d: Kinds): { a: "x" | "y" } | null => d.a === "x" || d.a === "y" ? d : null;
const notLiteral = (d: Kinds): bigint | "y" | undefined => d.a !== "x" ? d.a : undefined;
console.log(literal(x), literal({ a: "z" }), literals({ a: "y" }), literals({ a: 1 }), notLiteral({ a: 1 }), notLiteral({}));
const nullable = (d: { [key: string]: string | null }): string => d.a !== undefined ? d.a !== null ? needs(d) : "null" : "none";
console.log(nullable({ a: "x" }), nullable({ a: null }), nullable({})); // x null none

// Entries that can be `undefined`
type U = { [key: string]: string | undefined };
const maybe = (d: U): string => d.a !== undefined ? needs(d) : "none";
const known = (d: U): { a: string; [key: string]: string | undefined } | null => d.a !== undefined ? d : null;
console.log(maybe({ a: "x" }), maybe({ a: undefined }), known({ a: "x", b: undefined }), known({})); // x none { a: 'x', b: undefined } null

// A key that isn't a literal narrows only the read
const dynamic = (d: D, k: string): string => d[k] !== undefined ? d[k] : "none";
const constantKey = (d: D): string => {
    const k = "a";
    return d[k] !== undefined ? needs(d) : "none";
};
console.log(dynamic(x, "a"), dynamic(x, "b"), constantKey(x), constantKey({})); // x none x none

// Nested reads
type V = { id: string; d: D };
const needsV = (v: { d: { a: string } }): string => v.d.a;
const nested = (v: V): string => v.d.a !== undefined ? needs(v.d) + needsV(v) : "none";
const nestedCopy = (v: V): string => {
    if (v.d.a === undefined) return "none";
    const w = v;
    const read = (): string => needsV(v);
    return v.id + w.id + needsV(w) + read();
};
const deep = (v: { v: V; w: bigint }): { v: { d: { a: string } } } | null => v.v.d.a !== undefined ? v : null;
const twice = (v: { d: D; e: D }): { d: { a: string }; e: { b: string } } | null => v.d.a !== undefined && v.e.b !== undefined ? v : null;
console.log(nested({ id: "i", d: x }), nested({ id: "i", d: {} }), nestedCopy({ id: "i", d: x })); // xx none iixx
console.log(deep({ v: { id: "i", d: xy }, w: 1 }), deep({ v: { id: "i", d: {} }, w: 1 }), twice({ d: x, e: xy })); // { v: { d: { a: 'x' } } } null …
type Tree = { [key: string]: Tree };
const path = (t: Tree): { a: { b: {} } } | null => t.a?.b !== undefined ? t : null;
console.log(path({ a: { b: { c: {} } } }), path({ a: {} }), path({})); // { a: { b: {} } } null null
const optional = (v: { d?: D | null }): { d: { a: string } } | null => v.d?.a !== undefined ? v : null;
const optionalFirst = (v: { d?: D }): { d: { a: string } } | null => v.d !== undefined && v.d.a !== undefined ? v : null;
console.log(optional({ d: x }), optional({ d: null }), optional({}), optionalFirst({ d: x }), optionalFirst({})); // { d: { a: 'x' } } null null …

// Unions
const inUnion = (v: { kind: "d"; d: D } | { kind: "e"; e: bigint }): { d: { a: string } } | null => v.kind === "d" && v.d.a !== undefined ? v : null;
console.log(inUnion({ kind: "d", d: x }), inUnion({ kind: "d", d: {} }), inUnion({ kind: "e", e: 1 }));

// Generic code
const list = <T>(d: { [key: string]: T[] }): { a: T[] } | null => d.a !== undefined ? d : null;
console.log(list({ a: [1, 2] }), list<bigint>({}));

// The fields of a class
class Box {
    readonly d: D;
    constructor(d: D) {
        this.d = d;
    }
    get(): string {
        return this.d.a !== undefined ? needs(this.d) : "none";
    }
}
const field = (b: Box): string => b.d.a !== undefined ? needs(b.d) + b.get() : b.get();
console.log(field(new Box(x)), field(new Box({}))); // xx none

// The value that is narrowed can have entries of other types than the target
const drop = (d: { [key: string]: { x: bigint; y: bigint } }): { a: { x: bigint } } | null => d.a !== undefined ? d : null;
console.log(drop({ a: { x: 1, y: 2 }, b: { x: 3, y: 4 } })); // { a: { x: 1n } }
type G<T> = { [key: string]: T };

// The key is known in one member of a union
const u1 = (d: G<string>, e: G<string>) => d.a !== undefined ? d : e;
const u1a: string | undefined = u1({ a: "x" }, {}).a;
const u2 = (d: G<string>, e: G<string>) => d.a !== undefined ? e : d;
console.log(u1a, u1({}, { a: "e" }).a, u2({ a: "x" }, {}).a, u2({}, { a: "z" }).a);

// A record around it that converts to a dictionary
const r1 = (v: { d: G<string> }): G<G<string>> | null => v.d.a !== undefined ? v : null;
const r2 = (v: { d: G<string> }) => v.d.a !== undefined ? { ...v, e: 1 } : null;
const r3: string | undefined = r2({ d: { a: "x" } })?.d.a;
const sameNested = <T extends G<G<string>>>(v: T): T => v;
const r4 = (v: { d: G<string> }): string => v.d.a !== undefined ? sameNested(v).d.a : "no";
console.log(r1({ d: { a: "x" } }), r3, r4({ d: { a: "x" } }));

// An inferred type argument in generic code
const j = <T extends G<string>>(v: T): T => v;
const j1 = <U extends string>(u: U): U => j({ a: u }).a;
console.log(j1("q"));

// Numbers
const m1 = (d: G<double>): { a: double } | null => d.a === 1 ? d : null;
const m2 = (d: G<double | "x">): { a: "x" | double } | null => d.a !== "x" && d.a !== undefined ? d : null;
console.log(m1({ a: 1.0 }), m1({}), m2({ a: 2.0 }), m2({ a: "x" }));

// The type of an array around it stays the same
const a1 = (v: { xs: G<string>[] }): string => v.xs[0]?.a !== undefined ? v.xs[0].a : "none";
console.log(a1({ xs: [{ a: "x" }] }), a1({ xs: [] }));
export {};


//// [staticKnownKeys.js]
import { console as __console } from "./ts-static-runtime.mjs";
import { Box as __Box } from "./staticKnownKeys.classes.mjs";
const needs = (r) => r.a;
const needsBoth = (r) => r.a + r.b;
const x = { a: "x" };
const xy = { a: "x", b: "y" };
// Both operators and branches, and both ways to write the key
const branch = (d) => d.a !== undefined ? needs(__convert_1(d)) : "none";
const other = (d) => d["a"] === undefined ? "none" : needs(__convert_1(d));
const swapped = (d) => undefined !== d.a ? needs(__convert_1(d)) : "none";
const early = (d) => {
    if (d.a === undefined) {
        return "none";
    }
    return needs(__convert_1(d));
};
__console.log(branch(x), branch({}), other(x), other({}), swapped(x), swapped({}), early(x), early({})); // x none x none …
// Several checks
const and = (d) => d.a !== undefined && d.b !== undefined ? needsBoth(__convert_2(d)) : "none";
const or = (d) => d.a === undefined || d.b === undefined ? "none" : needsBoth(__convert_2(d));
const nestedIf = (d) => {
    if (d.b !== undefined) {
        if (d.a !== undefined) {
            return needsBoth(__convert_3(d));
        }
        return d.b;
    }
    return "none";
};
__console.log(and(xy), and(x), or(xy), or(x), nestedIf(xy), nestedIf({ b: "y" }), nestedIf(x)); // xy none xy none xy y none
// Where branches meet, the dictionary has its declared type again
const meet = (d) => {
    if (d.a !== undefined) {
        console.log(needs(__convert_1(d)));
    }
    const e = d;
    return e;
};
const meetNullable = (d) => {
    if (d !== null) {
        if (d.a !== undefined) {
            console.log(needs(__convert_1(d)));
        }
        const e = d;
        return e;
    }
    return d;
};
const eitherOne = (d) => {
    if (d.a === undefined && d.b === undefined) {
        return "none";
    }
    const e = d;
    return e.a ?? e.b ?? "?";
};
console.log(meet(x), meetNullable(x), meetNullable(null), eitherOne(x), eitherOne({ b: "y" }), eitherOne({}));
// The key stays known in copies, closures, results, spreads, patterns and type arguments
const copy = (d) => {
    if (d.a === undefined)
        return "none";
    const e = d;
    const a = e.a;
    const read = () => needs(__convert_1(d));
    const { a: b } = d;
    const c = b;
    return a + read() + c;
};
const result = (d) => d.a !== undefined ? d : null;
const spread = (d) => d.a !== undefined ? { ...d, b: 1n } : null;
const same = (v) => v;
const argument = (d) => d.a !== undefined ? same(d).a : "none";
const strict = (v) => v.a;
const constraint = (d) => d.a !== undefined ? strict(d) : "none";
__console.log(copy(x), copy({}), result(xy)?.a, result({}), spread(xy)?.a, argument(x), constraint(x)); // xxx none x null x x x
// A condition with a name
const alias = (d) => {
    const has = d.a !== undefined;
    return has ? needs(__convert_1(d)) : "none";
};
const aliasOfRead = (d) => {
    const a = d.a;
    return a !== undefined ? needs(__convert_1(d)) : "none";
};
const aliasOfPattern = (d) => {
    const { a } = d;
    return a !== undefined ? needs(__convert_1(d)) : "none";
};
__console.log(alias(x), alias({}), aliasOfRead(x), aliasOfRead({}), aliasOfPattern(x), aliasOfPattern({}));
const literal = (d) => __convert_4(d.a === "x" ? d : null);
const literals = (d) => __convert_6(d.a === "x" || d.a === "y" ? d : null);
const notLiteral = (d) => d.a !== "x" ? d.a : undefined;
console.log(literal(x), literal({ a: "z" }), literals({ a: "y" }), literals({ a: 1n }), notLiteral({ a: 1n }), notLiteral({}));
const nullable = (d) => d.a !== undefined ? d.a !== null ? needs(__convert_8(d)) : "null" : "none";
__console.log(nullable({ a: "x" }), nullable({ a: null }), nullable({})); // x null none
const maybe = (d) => d.a !== undefined ? needs(__convert_9(d)) : "none";
const known = (d) => d.a !== undefined ? d : null;
__console.log(maybe({ a: "x" }), maybe({ a: undefined }), known({ a: "x", b: undefined }), known({})); // x none { a: 'x', b: undefined } null
// A key that isn't a literal narrows only the read
const dynamic = (d, k) => __get_1(d, k) !== undefined ? __get_1(d, k) : "none";
const constantKey = (d) => {
    const k = "a";
    return d[k] !== undefined ? needs(__convert_1(d)) : "none";
};
__console.log(dynamic(x, "a"), dynamic(x, "b"), constantKey(x), constantKey({})); // x none x none
const needsV = (v) => v.d.a;
const nested = (v) => v.d.a !== undefined ? needs(__convert_1(v.d)) + needsV(__convert_10(v)) : "none";
const nestedCopy = (v) => {
    if (v.d.a === undefined)
        return "none";
    const w = v;
    const read = () => needsV(__convert_10(v));
    return v.id + w.id + needsV(__convert_10(w)) + read();
};
const deep = (v) => __convert_12(v.v.d.a !== undefined ? v : null);
const twice = (v) => __convert_16(v.d.a !== undefined && v.e.b !== undefined ? v : null);
__console.log(nested({ id: "i", d: x }), nested({ id: "i", d: {} }), nestedCopy({ id: "i", d: x })); // xx none iixx
console.log(deep({ v: { id: "i", d: xy }, w: 1n }), deep({ v: { id: "i", d: {} }, w: 1n }), twice({ d: x, e: xy })); // { v: { d: { a: 'x' } } } null …
const path = (t) => __convert_20(t.a?.b !== undefined ? t : null);
console.log(path({ a: { b: { c: {} } } }), path({ a: {} }), path({})); // { a: { b: {} } } null null
const optional = (v) => __convert_24(v.d?.a !== undefined ? v : null);
const optionalFirst = (v) => __convert_27(v.d !== undefined && v.d.a !== undefined ? v : null);
console.log(optional({ d: x }), optional({ d: null }), optional({}), optionalFirst({ d: x }), optionalFirst({})); // { d: { a: 'x' } } null null …
// Unions
const inUnion = (v) => __convert_30(v.kind === "d" && v.d.a !== undefined ? v : null);
console.log(inUnion({ kind: "d", d: x }), inUnion({ kind: "d", d: {} }), inUnion({ kind: "e", e: 1n }));
// Generic code
const list = (d) => __convert_33(d.a !== undefined ? d : null);
console.log(list({ a: [1n, 2n] }), list({}));
// The fields of a class
class Box extends __Box {
    d;
    constructor(d) {
        super();
        this.d = d;
    }
    get() {
        return this.d.a !== undefined ? needs(__convert_1(this.d)) : "none";
    }
}
const field = (b) => b.d.a !== undefined ? needs(__convert_1(b.d)) + b.get() : b.get();
__console.log(field(new Box(x)), field(new Box({}))); // xx none
// The value that is narrowed can have entries of other types than the target
const drop = (d) => __convert_35(d.a !== undefined ? d : null);
console.log(drop({ a: { x: 1n, y: 2n }, b: { x: 3n, y: 4n } })); // { a: { x: 1n } }
// The key is known in one member of a union
const u1 = (d, e) => d.a !== undefined ? d : e;
const u1a = u1({ a: "x" }, {}).a;
const u2 = (d, e) => d.a !== undefined ? e : d;
__console.log(u1a, u1({}, { a: "e" }).a, u2({ a: "x" }, {}).a, u2({}, { a: "z" }).a);
// A record around it that converts to a dictionary
const r1 = (v) => v.d.a !== undefined ? v : null;
const r2 = (v) => v.d.a !== undefined ? { ...v, e: 1n } : null;
const r3 = r2({ d: { a: "x" } })?.d.a;
const sameNested = (v) => v;
const r4 = (v) => v.d.a !== undefined ? sameNested(v).d.a : "no";
console.log(r1({ d: { a: "x" } }), r3, r4({ d: { a: "x" } }));
// An inferred type argument in generic code
const j = (v) => v;
const j1 = (u) => j({ a: u }).a;
console.log(j1("q"));
// Numbers
const m1 = (d) => __convert_38(d.a === 1 ? d : null);
const m2 = (d) => __convert_40(d.a !== "x" && d.a !== undefined ? d : null);
console.log(m1({ a: 1.0 }), m1({}), m2({ a: 2.0 }), m2({ a: "x" }));
// The type of an array around it stays the same
const a1 = (v) => v.xs[0]?.a !== undefined ? v.xs[0].a : "none";
__console.log(a1({ xs: [{ a: "x" }] }), a1({ xs: [] }));
function __convert_1(v) {
    return { a: v.a };
}
function __convert_2(v) {
    return { a: v.a, b: v.b };
}
function __convert_3(v) {
    return { a: v.a, b: v.b };
}
function __convert_4(v) {
    return v !== null ? __convert_5(v) : v;
}
function __convert_5(v) {
    return { a: v.a };
}
function __convert_6(v) {
    return v !== null ? __convert_7(v) : v;
}
function __convert_7(v) {
    return { a: v.a };
}
function __convert_8(v) {
    return { a: v.a };
}
function __convert_9(v) {
    return { a: v.a };
}
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
function __convert_10(v) {
    return { d: __convert_11(v.d) };
}
function __convert_11(v) {
    return { a: v.a };
}
function __convert_12(v) {
    return v !== null ? __convert_13(v) : v;
}
function __convert_13(v) {
    return { v: __convert_14(v.v) };
}
function __convert_14(v) {
    return { d: __convert_15(v.d) };
}
function __convert_15(v) {
    return { a: v.a };
}
function __convert_16(v) {
    return v !== null ? __convert_17(v) : v;
}
function __convert_17(v) {
    return { d: __convert_18(v.d), e: __convert_19(v.e) };
}
function __convert_18(v) {
    return { a: v.a };
}
function __convert_19(v) {
    return { b: v.b };
}
function __convert_20(v) {
    return v !== null ? __convert_21(v) : v;
}
function __convert_21(v) {
    return { a: __convert_22(v.a) };
}
function __convert_22(v) {
    return { b: __convert_23(v.b) };
}
function __convert_23(v) {
    return {};
}
function __convert_24(v) {
    return v !== null ? __convert_25(v) : v;
}
function __convert_25(v) {
    return { d: __convert_26(v.d) };
}
function __convert_26(v) {
    return { a: v.a };
}
function __convert_27(v) {
    return v !== null ? __convert_28(v) : v;
}
function __convert_28(v) {
    return { d: __convert_29(v.d) };
}
function __convert_29(v) {
    return { a: v.a };
}
function __convert_30(v) {
    return v !== null ? __convert_31(v) : v;
}
function __convert_31(v) {
    return { d: __convert_32(v.d) };
}
function __convert_32(v) {
    return { a: v.a };
}
function __convert_33(v) {
    return v !== null ? __convert_34(v) : v;
}
function __convert_34(v) {
    return { a: v.a };
}
function __convert_35(v) {
    return v !== null ? __convert_36(v) : v;
}
function __convert_36(v) {
    return { a: __convert_37(v.a) };
}
function __convert_37(v) {
    return { x: v.x };
}
function __convert_38(v) {
    return v !== null ? __convert_39(v) : v;
}
function __convert_39(v) {
    return { a: v.a };
}
function __convert_40(v) {
    return v !== null ? __convert_41(v) : v;
}
function __convert_41(v) {
    return { a: v.a };
}
//// [staticKnownKeys.classes.mjs]
import { Class as __Class } from "./ts-static-runtime.mjs";
export class Box extends __Class {}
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

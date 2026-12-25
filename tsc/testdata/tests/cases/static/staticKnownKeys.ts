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

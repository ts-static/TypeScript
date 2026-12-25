//// [tests/cases/static/staticUnsoundRulesErrors.ts] ////

//// [staticUnsoundRulesErrors.ts]
// Programs that use a rule of TypeScript that isn't sound there, or is close to one, and that are errors here. They are
// listed in docs/ts-static/unsound-rules.md, with the other tests of such rules.

// Parameters
const a1: (a?: string) => string = (a: string) => a;
const a2: (...a: [string] | [string, string]) => string = (a: string, b: string) => b;
const a3 = (xs: string[], f: (a: string) => string) => f(...xs);

// Generic functions
const b1: <T>(x: T) => T = <T extends string>(x: T): T => x;
const b2: <T, U>(x: T, y: U) => T = <T>(x: T, y: T): T => y;
const b3: <T>(x: T) => T = (x: string) => x;
const b4: (x: string) => { v: "a" } = <T extends string>(x: T): { v: T } => ({ v: x });

// Reads through a type parameter that can find nothing
const read = <T, K extends keyof T>(t: T, k: K): T[K] => t[k];
const c1: string = read<{ a?: string }, "a">({}, "a");
const c2 = <T extends { [key: string]: string }>(t: T, k: string): string => t[k];
const c3 = <T extends { [key: string]: string }>({ a }: T): string => a;
const c4 = <K extends string>(d: { [key: string]: string }, k: K): string => d[k];
const c5 = <K extends bigint>(xs: string[], k: K): string => xs[k];
const c6 = <T extends string[]>(t: T): T[0] => t[0];

// Mapped types and `keyof`
type Required<T> = { [P in keyof T]-?: T[P] };
type Optional<T> = { [P in keyof T]?: T[P] };
const d1 = <T>(t: T): Required<T> => t;
const d2 = <T extends { a: string }>(t: T): { [P in keyof T]: string } => t;
const d3 = <K extends string>(k: K): { [P in K]: bigint } => ({ [k]: 1 });
const d4 = <T extends { a: string }>(): Optional<T> => ({ a: "x" });
const d5 = <T extends { a: 1 } | { b: 1 }>(): keyof T => "a";

// Conditional types
const e1 = <T>(): T extends string ? 1 : 2 => 1;
const e2 = <T extends { a: string }>(): T extends { a: "x" } ? 1 : 2 => 2;

// Type arguments of aliases
type Keys<T> = { v: keyof T };
type Same<in out T> = { v: T };
type Test<T> = { v: "a" extends T ? "yes" : "no" };
const f1 = (v: Keys<{ a: 1; b: 2 }>): Keys<{ a: 1 }> => v;
const f2 = (v: Same<"a">): Same<string> => v;
const f3 = (v: Test<"b">): Test<string> => v;

// Dictionaries
const g1 = (v: { [key: string]: string }): { a?: bigint } => v;
const g2 = <T extends { [key: string]: string }>(v: T): { a?: bigint } => v;
const g3 = (k: string): { a?: bigint } => ({ [k]: "x" });

// Narrowing
type Pair = { k: "a"; v?: string } | { k: "b"; v: bigint };
const h1 = ({ k, v = 7 }: Pair): string => k === "a" ? v : "b";
const h2 = (o: { p?: { x: string } }, s: string | undefined): string => o.p?.x === s ? o.p.x : "no";
const isDefined = (x: string | undefined) => x !== undefined;
const h3 = (x: string | undefined): string => isDefined(x) ? x : "undefined";

// Operators
const i1 = <T extends double>(t: T): T => -t;
const i2 = <T extends string>(t: T): T => t + "";

// Arrays
const j1 = (a: string | undefined): [string?] => [a];
const j2 = (xs: string[]): [string?] => xs;
const j3: [string | undefined, bigint] = [, 1];

// Types of the library
const k1: String = "a";
const k2: Iterable<string, undefined, undefined> = ["a"];
const k3: { [key: string]: string } = ["a"];


//// [staticUnsoundRulesErrors.js]
// Programs that use a rule of TypeScript that isn't sound there, or is close to one, and that are errors here. They are
// listed in docs/ts-static/unsound-rules.md, with the other tests of such rules.
// Parameters
const a1 = (a) => a;
const a2 = (a, b) => b;
const a3 = (xs, f) => f(...xs);
// Generic functions
const b1 = (x) => x;
const b2 = (x, y) => y;
const b3 = (x) => x;
const b4 = (x) => ({ v: x });
// Reads through a type parameter that can find nothing
const read = (t, k) => __get_1(t, k);
const c1 = read({}, "a");
const c2 = (t, k) => __get_1(t, k);
const c3 = ({ a }) => a;
const c4 = (d, k) => __get_1(d, k);
const c5 = (xs, k) => xs[Number(k)];
const c6 = (t) => t[0];
const d1 = (t) => t;
const d2 = (t) => t;
const d3 = (k) => ({ [k]: 1n });
const d4 = () => ({ a: "x" });
const d5 = () => "a";
// Conditional types
const e1 = () => 1n;
const e2 = () => 2n;
const f1 = (v) => v;
const f2 = (v) => v;
const f3 = (v) => v;
// Dictionaries
const g1 = (v) => v;
const g2 = (v) => v;
const g3 = (k) => ({ [k]: "x" });
const h1 = ({ k, v = 7n }) => k === "a" ? v : "b";
const h2 = (o, s) => o.p?.x === s ? o.p.x : "no";
const isDefined = (x) => x !== undefined;
const h3 = (x) => isDefined(x) ? x : "undefined";
// Operators
const i1 = (t) => -t;
const i2 = (t) => t + "";
// Arrays
const j1 = (a) => [a];
const j2 = (xs) => xs;
const j3 = [, 1n];
// Types of the library
const k1 = "a";
const k2 = ["a"];
const k3 = ["a"];
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
export {};

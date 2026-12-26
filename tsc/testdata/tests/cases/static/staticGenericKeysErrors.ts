// A generic key can find nothing, and strings, arrays, functions and classes have no keys that generic code can read.

// @module: esnext

export {};

type D = { [key: string]: string };
type Required<T> = { [P in keyof T]-?: T[P] };
class C {
    constructor(private a: string, readonly v: string) {}
    m(): string { return this.a; }
}
const get = <T, K extends keyof T>(t: T, k: K): T[K] => t[k];

// Dictionaries
const known: { a: bigint; [key: string]: bigint } = { a: 1 };
const a1: string = get<D, string>({}, "b");
const a2: bigint = get(known, "b");
const a3 = <T extends D, K extends keyof T>(t: T, k: K): string => t[k];
const a4 = <T>(t: T, k: keyof T): T[keyof T] => t[k];
const a5: string = a4<D>({}, "b");
const a6 = <T extends { d: D }>(t: T, k: string): string => t.d[k];
const a7 = <T extends D, K extends keyof T>(t: T, k: K): T[K] => undefined;

// Types without keys
const b1 = get(["a"], 5);
const b2 = get("abc", "length");
const b3 = get("abc", "toUpperCase");
const b4 = get(new C("x", "y"), "m");
const b5 = get(new C("x", "y"), "v");
const b6 = get((x: string): string => x, "name");
const b7 = get<[string, bigint], "0">(["a", 1], "0");
const b8: keyof string = "length";
const b9: keyof C = "v";
const b10: keyof string[] = "length";
const b11: keyof (string | { length: bigint }) = "length";
const b12 = <T extends string[]>(): keyof T => "length";
const b13 = <T extends C>(t: T): T["a"] => t.a;
const b14 = <T extends string[]>(t: T): T["size"] => t.length;

// Mapped types
const c1 = <T, K extends keyof T>(m: { [P in keyof T]: bigint }, k: K): bigint => m[k];
const c2 = <T, K extends keyof T>(m: { [P in keyof T]-?: bigint }, k: K): bigint => m[k];
const c3 = <K extends string>(m: { [P in K]: bigint }, k: K): bigint => m[k];
const c4 = <T extends { a?: string }, K extends "a">(m: { [P in keyof T]: bigint }, k: K): bigint => m[k];
const c5 = <T extends { a: string } | { b: string }, K extends keyof T>(m: { [P in keyof T]: bigint }, k: K): bigint => m[k];
const c6 = <T, K extends keyof T>(m: { [P in keyof T as P]: bigint }, k: K): bigint => m[k];
const c7 = <T extends string[]>(m: { [P in keyof T]: bigint }, i: bigint): bigint => m[i];
const c8 = <T extends D>(m: { [P in keyof T]: bigint }): bigint => m["b"];
const c9 = <T, K extends keyof T>(m: { [P in keyof T]: { v: T[P] } }, k: K): { v: T[K] } => m[k];
const c10 = <K extends "a" | "b">(m: { [P in K]: bigint }): bigint => m.b;

// `Required<T>` promises a value where `T` has none.
const d1 = <T, K extends keyof T>(t: T, k: K): Required<T>[K] => t[k];
const d2 = <T extends { a?: string }, K extends "a">(t: T, k: K): Required<T>[K] => t[k];
const d3 = <T, K extends keyof T>(t: T, k: K, f: (v: Required<T>[K]) => string): string => f(t[k]);
const d4 = <T, K extends keyof T>(t: { [P in keyof T]?: T[P] }, k: K): Required<T>[K] => t[k];
type Present<T> = { [P in keyof T]-?: T[P] };
type Partial<T> = { [P in keyof T]?: T[P] };
const d5 = <T extends { a: string }, K extends "a">(t: Partial<T>, k: K): Present<Partial<T>>[K] => t[k];

// Values without keys don't convert to a mapped type, although they have none that it doesn't know.
const e1 = <K extends string>(): { [P in K]?: bigint } => ["a"];
const e2 = <K extends string>(): { [P in K]?: bigint } => "abc";
const e3 = <K extends string>(): { [P in K]?: bigint } => new C("x", "y");
const e4 = <K extends string>(): { [P in K]?: bigint } => (): string => "f";
const record = <K extends string>(m: { [P in K]: bigint }): bigint => 1;
const e5 = record([1]);
const e6 = record(new C("x", "y"));

// Patterns
const f1 = <T, K extends keyof T>(t: T, k: K): T[K] => {
    const { [k]: x } = t;
    return x;
};
const f2 = <T, K extends keyof T>(m: { [P in keyof T]: bigint }, k: K): bigint => {
    const { [k]: x } = m;
    return x;
};

// A value that generic code didn't find, inside of another type
type Boxed<T> = { [P in keyof T]: { v: T[P] } };
const box = <T, K extends keyof T>(t: T, k: K): { v: T[K] } => ({ v: t[k] });
const g1: { v: string } = box<D, string>({}, "b");
const g2 = <T extends D>(t: T): { [P in keyof T]: string } => t;
const boxAsRead = <T, K extends keyof T>(m: Boxed<T>, k: K): Boxed<T>[K] => m[k];
const g5: { v: string } | undefined = boxAsRead<D, string>({}, "b");
const g3: { [P in "a"]: D[P] } = { a: undefined };
const g4: { a: string } = g3;

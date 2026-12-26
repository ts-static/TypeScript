// Reads with a generic key find nothing where the key can be missing. The type says so, but stays exact at each call.

// @module: esnext

export {};

type D = { [key: string]: string };
type Known = { a: bigint; [key: string]: bigint };
type Person = { name: string; age: bigint; nick?: string };
type Optional<T> = { [P in keyof T]?: T[P] };
type Required<T> = { [P in keyof T]-?: T[P] };

const get = <T, K extends keyof T>(t: T, k: K): T[K] => t[k];
const person: Person = { name: "Ann", age: 3 };
const name: string = get(person, "name");
const age: bigint = get(person, "age");
const nick: string | undefined = get(person, "nick");
console.log("record", name, age, nick);

const d: D = { a: "x" };
const known: Known = { a: 1 };
const first: bigint = get(known, "a");
const missing: string | undefined = get(d, "b");
const other: bigint | undefined = get(known, "b");
console.log("dictionary", get(d, "a"), missing, first, other);
if (d.a !== undefined) {
    const checked: string = get(d, "a");
    console.log("checked", checked);
}

// A constraint with a dictionary, for which the inferred type knows its keys
const at = <T extends D, K extends keyof T>(t: T, k: K): T[K] => t[k];
const read = <T extends D, K extends keyof T>(t: T, k: K): string | undefined => t[k];
const inferred: string = at({ a: "1" }, "a");
console.log("constraint", inferred, at<D, string>({}, "b"), read<D, string>({}, "b"));

// Types that are written out
const entry: D[string] = undefined;
const entryB: D["b"] = undefined;
const any: D[keyof D] = undefined;
const element: string[][bigint] = "e";
console.log("written", entry, entryB, any, element);

// Without a type for the result, a mapped type is read exactly at each call.
const count = <T, K extends keyof T>(m: { [P in keyof T]: bigint }, k: K) => m[k];
const c1: bigint = count<{ a: string }, "a">({ a: 1 }, "a");
const c2: bigint | undefined = count<{ a?: string }, "a">({}, "a");
const c3: bigint | undefined = count<D, string>({}, "b");
console.log("mapped", c1, c2, c3);
const present = <T, K extends keyof T>(m: { [P in keyof T]-?: bigint }, k: K) => m[k];
const p1: bigint = present<{ a?: string }, "a">({ a: 1 }, "a");
const p2: bigint | undefined = present<D, string>({}, "b");
console.log("present", p1, p2);
const record = <K extends string>(m: { [P in K]: bigint }, k: K) => m[k];
const r1: bigint = record<"a">({ a: 1 }, "a");
const r2: bigint | undefined = record<string>({}, "b");
console.log("over keys", r1, r2);

// A key that is certainly there
const required = <T extends { a: string }, K extends "a">(m: { [P in keyof T]: bigint }, k: K): bigint => m[k];
const literal = <K extends "a" | "b">(m: { [P in K]: bigint }, k: K): bigint => m[k];
const sure = <T extends { a: string }, K extends "a">(t: T, k: K): T[K] => t[k];
console.log("certain", required<{ a: string }, "a">({ a: 1 }, "a"), literal<"a">({ a: 2 }, "a"), sure<{ a: string }, "a">({ a: "s" }, "a"));

// Copies of `T` have the same types as `T`, or `undefined` in addition.
const fromRequired = <T, K extends keyof T>(t: Required<T>, k: K): T[K] => t[k];
const ownType = <T, K extends keyof T>(t: Required<T>, k: K): Required<T>[K] => t[k];
const fromOptional = <T, K extends keyof T>(t: Optional<T>, k: K): T[K] | undefined => t[k];
const fromPart = <T, K extends keyof T>(t: { [P in K]: T[P] }, k: K): T[K] => t[k];
const own: string = ownType<{ a?: string }, "a">({ a: "o" }, "a");
console.log("copies", fromRequired<{ a?: string }, "a">({ a: "r" }, "a"), own, fromOptional<{ a: string }, "a">({}, "a"), fromPart<D, string>({}, "b"));

// Other types around the read
const all = <T>(t: T, k: keyof T): T[keyof T] => t[k];
const chained = <T, K extends keyof T>(t: T | undefined, k: K): T[K] | undefined => t?.[k];
const nested = <T extends { d: D }>(t: T, k: string) => t.d[k];
const both = <T, K extends keyof T>(t: T & { own: bigint }, k: K) => t[k];
const kept = <T, K extends keyof T & string>(t: T, k: K): string => match(t[k], (u: undefined) => "nothing", rest => "something");
const fallback = <T extends D, K extends keyof T>(t: T, k: K): string => t[k] ?? "fallback";
console.log("around", all<D>({}, "b"), chained<D, string>({}, "b"), chained<D, string>(undefined, "b"), nested({ d: {} }, "b"), both<{ a: string }, "a">({ a: "s", own: 1 }, "a"));
console.log("tested", kept(d, "a"), kept(d, "b"), fallback<D, string>({}, "b"));

// Mapped types over dictionaries, arrays and strings keep their entries and elements.
type Same<T> = { [P in keyof T]: T[P] };
const entries: Same<D> = { a: "x" };
const dictionary: D = entries;
const withoutA: D = ((o: Omit<D, "a">): D => o)({ b: "s" });
const elements: string[] = ((s: Same<string[]>): string[] => s)(["a"]);
const pair: Same<[string, bigint]> = ["a", 1];
const text: Same<string> = "a";
console.log("copied", dictionary, withoutA, elements, pair, text);

// A name that is written, or in a constraint, reads a property of a string, array or class.
class C {
    constructor(readonly v: string) {}
}
class E {
    constructor(readonly v: bigint) {}
}
const length = <T extends string[]>(t: T): bigint => t["length"];
const lengthOfPart = <T extends { a: string[] }>(t: T): bigint => t.a.length;
const field = <T extends C>(t: T): string => t.v;
const either = <T extends C | E>(t: T, vs: T["v"][]): string => `${vs.length}`;
const key = <K extends "length">(k: K): bigint => "abc"[k];
const upper = <K extends "toUpperCase">(k: K): string => "abc"[k]();
const lengthByKey = <T extends string[], K extends "length">(t: T, k: K): bigint => t[k];
const classField: C["v"] = "c";
console.log("by name", length(["a"]) === 1, lengthOfPart({ a: [] }), field(new C("f")), either<E>(new E(4), [5]), key("length") === 3, upper("toUpperCase"), lengthByKey(["a"], "length") === 1, classField);
const tuple = <S extends string>(t: [S, bigint]): S => t[0];
const index = <S extends string>(t: S[], i: bigint): S | undefined => t[i];
const byIndex = <K extends bigint>(xs: string[], k: K): string | undefined => xs[k];
console.log("by index", tuple(["t", 1]), index(["a"], 5), byIndex(["a"], 0), byIndex(["a"], 5));

// A copy has only entries that are present, but generic code can put what it didn't find into another type.
type Nullable<T> = { [P in keyof T]: T[P] | null };
type Boxed<T> = { [P in keyof T]: { v: T[P] } };
const same = <T>(e: Same<T>): Same<T> => e;
const kindOfEntry = (s: Same<D>): string => match(s, (r: { a: string }) => "string", rest => "none");
console.log("entries", same<D>({ a: undefined }), kindOfEntry({ a: undefined }), ((n: Nullable<D>): Nullable<D> => n)({ a: null, b: undefined }));
const readBox = <T, K extends keyof T>(m: Boxed<T>, k: K): Boxed<T>[K] => m[k];
const mentioned: Same<{ [key: string]: string | undefined }> = { a: undefined };
const box = <T, K extends keyof T>(t: T, k: K): { v: T[K] } => ({ v: t[k] });
const boxed: { v: string | undefined } = box<D, string>({}, "b");
console.log("inside", mentioned, boxed, box({ a: "x" }, "a"), readBox<D, string>({ a: { v: undefined } }, "a"), readBox<D, string>({}, "b"));

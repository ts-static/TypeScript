// A read through a constraint has the type that the constraint declares, and drops what the type argument adds. A value converts to
// `T["a"]` or `keyof T` if it fits for every `T`.

// @module: esnext

export {};

type Size = { width: double; height: double };
type Sizes = { small: double; large: double };
type Box = { width: double; height: double; unit: string };
type Pick<T, K extends keyof T> = { [P in K]: T[P] };
type Optional<T> = { [P in keyof T]?: bigint };
const box: Box = { width: 2, height: 3, unit: "cm" };
const product = { size: box, parts: { first: box }, list: [box], nick: "tiny" };

// Reads drop undeclared properties.
const byName = <T extends { size: Size }>(t: T) => t.size;
const byKey = <T extends { size: Size }>(t: T) => t["size"];
const byPattern = <T extends { size: Size }>({ size }: T) => size;
const byInnerPattern = <T extends { parts: { first: Size } }>(t: T) => { const { parts: { first } } = t; return first; };
const nested = <T extends { parts: { first: Size } }>(t: T) => t.parts.first;
const element = <T extends Size[]>(t: T) => t[0];
const ofTuple = <T extends [Size, string]>(t: T) => t[0];
const mapped = <T extends Size>(sizes: T[]) => sizes.map((size: Size) => size);
const nick = <T extends { nick?: string }>(t: T): string | undefined => t.nick;
const boxAndText: [Box, string] = [box, "x"];
console.log("by name", byName(product), byKey(product), byPattern(product));
console.log("nested", nested(product), byInnerPattern(product));
console.log("elements", element([box]), ofTuple(boxAndText), mapped([box]));
console.log("optional", nick(product), nick<{ nick?: string; other: 1 }>({ other: 1 }));

// A type with a name stays exact, and so does a generic key.
const named = <S extends Size>(t: { size: S }): S => t.size;
const namedElement = <S extends Size>(sizes: S[]): S | undefined => sizes[0];
const ofKey = <T, K extends keyof T>(t: T, k: K): T[K] => t[k];
const ofLiteralKey = <T extends { size: Size }, K extends "size">(t: T, k: K): T[K] => t[k];
const same = <T extends { size: Size }>(size: T["size"]): T["size"] => size;
const list = <T extends { size: Size }>(size: T["size"]): (T["size"] | string)[] => { const all: T["size"][] = [size]; return [...all, "end"]; };
const unit: string = named(product).unit;
console.log("exact", unit, namedElement([box]), ofKey(product, "size"), ofLiteralKey(product, "size"), same<{ size: Box }>(box), list<{ size: Box }>(box));

// The whole value has the exact types of its parts.
const pick = <T extends { size: Size; nick?: string }>(t: T): Pick<T, "size"> => t;
const part = <T extends { size: Size; nick?: string }>(t: T): { size: T["size"]; nick?: string } => t;
const deepPart = <T extends { parts: { first: Size } }>(t: T): { parts: { first: T["parts"]["first"] } } => t;
const elements = <T extends Size[]>(t: T): T[bigint][] => t;
const spreadElements = <T extends bigint[]>(t: T): T[bigint][] => [...t];
const wider = <T extends bigint[]>(t: T): (T[bigint] | string)[] => t;
const both = <T extends [Size, string]>(t: T): [T[0], T[1]] => t;
console.log("whole", pick(product), pick<{ size: Box; x: 1 }>({ size: box, x: 1 }), part(product), deepPart(product));
console.log("whole lists", elements([box]), spreadElements([1, 2]), wider([1]), both(boxAndText));

type F = () => string;
type G = () => bigint;
const show = (v: F | G | undefined): string => match(v, (f: F) => `F ${f()}`, (g: G) => `G ${g() + 1}`, (u: undefined) => "none");
const functions: [F, G] = [() => "f", () => 1];
const withLabels = <T extends (F | G)[]>(t: T): T[bigint][] => t;
const spreadWithLabels = <T extends (F | G)[]>(t: T): T[bigint][] => [...t];
const partWithLabels = <T extends { f: F | G; g?: F | G }>(t: T): { f: T["f"]; g?: T["g"] } => t;
const labelled = withLabels(functions);
const spread = spreadWithLabels(functions);
const record: { f: F | G; g?: F | G } = partWithLabels<{ f: G; g: F }>({ f: () => 2, g: () => "h" });
console.log("labels", show(labelled[0]), show(labelled[1]), show(spread[0]), show(spread[1]), show(record.f), show(record.g));

// The same goes for a fixed type with a generic key, see also staticNeverKeys. A new value needs the type of the properties.
const sizes: Sizes = { small: 1, large: 2 };
const ofFixed = <K extends keyof Sizes>(k: K): Sizes[K] => sizes[k];
const zero = <K extends keyof Sizes>(k: K): double => 0.0;
console.log("fixed", ofFixed("small"), zero("small"));

// Conversions of a read
const fold = <T, R>(values: T[], start: R, f: (result: R, value: T) => R): R =>
    match(values, ([first, ...rest]: [T, ...T[]]) => fold(rest, f(start, first), f), _ => start);
const total = <T extends { price: double }>(first: T, rest: T[]) => fold(rest, first.price, (sum, item) => sum + item.price);
const before = <T extends { size: Size }>(t: T) => ({ unit: "cm", ...t.size });
const after = <T extends { size: Size }>(t: T) => ({ ...t.size, unit: "cm" });
const equal = <T extends { size: Size }>(a: T, b: T) => a.size === b.size;
const other: { size: Box } = { size: { width: 2, height: 3, unit: "inch" } };
const metre: { size: Box } = { size: { width: 1, height: 1, unit: "m" } };
console.log("total", total<{ price: 1.5; x: 1 }>({ price: 1.5, x: 1 }, [{ price: 1.5, x: 1 }]));
console.log("spread", before(metre), after(metre));
console.log("equality", equal<{ size: Box }>({ size: box }, other));

// Changing one property keeps the others.
const double = <T extends { price: double }>(v: T) => ({ ...v, price: v.price * 2.0 });
const doubled = <T extends { price: double }>(v: T): Omit<T, "price"> & { price: double } => ({ ...v, price: v.price * 2.0 });
console.log("changed", double({ price: 1.5, name: "tea" }), doubled({ price: 1.5, name: "tea" }).name);

// Conversions, arguments and results of `match`
const choose = <T extends { a: string | bigint }>(t: T, value: T["a"], use: boolean): T["a"] | null => match(use, (yes: true) => value, (no: false) => null);
const tested = <T extends { a: string | bigint }>(value: T["a"]): string => match(value, (s: string) => `text ${s}`, (n: bigint) => `number ${n}`);
const passed = <T extends { a: Size }>(value: T["a"], f: (v: T["a"]) => string): string => f(value);
const widened = <T extends { a: Size }>(value: T["a"]): Size => value;
console.log("match", choose({ a: "x" }, "x", true), choose({ a: "x" }, "x", false), tested<{ a: "x" }>("x"), tested<{ a: 1 }>(1));
console.log("passed", passed<{ a: Box }>(box, b => b.unit), widened<{ a: Box }>(box));

// Keys that the constraint requires
const required = <T extends { a: bigint; b?: bigint } & { c: string }>(): (keyof T)[] => ["a", "c"];
const inBoth = <T extends { a: 1; b: 2 } | { a: 2; c: 3 }>(): keyof T => "a";
const requiredByCopy = <U extends { a: 1; b?: 2 }, T extends { [P in keyof U]: bigint }>(): keyof T => "a";
const requiredByEach = <U, T extends { [P in keyof U]-?: bigint }, K extends keyof U>(k: K): keyof T => k;
const ofEntries = <T extends { [name: string]: bigint }>(): keyof T => "any";
const ofIntersection = <T>(k: keyof T): keyof (T & { own?: 1 }) => k;
const ofRest = <T>(k: keyof T): keyof Unmatched<T, null> => k;
const inner = <T extends { a: bigint; b?: bigint }>(t: T): [T["a"], bigint] => [ofKey(t, "a"), ofKey<T, "a">(t, "a")];
const present = <T extends { a: bigint; b?: bigint }>(): Optional<T> => ({ a: 1 });
console.log("keys", required<{ a: 1; c: "" }>(), inBoth<{ a: 1; b: 2 }>(), requiredByCopy<{ a: 1 }, { a: 1 }>(), requiredByEach<{ a: 1 }, { a: 1 }, "a">("a"));
console.log("more keys", ofEntries<{ [name: string]: bigint }>(), ofIntersection<{ a: 1 }>("a"), ofRest<{ a: 1 }>("a"), inner({ a: 1 }), present<{ a: 1 }>());

// An optional key can still be read. If the type argument doesn't declare it, the type is `unknown`.
const readOptional = <T extends { a?: bigint; b: bigint }, K extends "a" | "b">(t: T, k: K): bigint | undefined => t[k];
const readOfWider = <T, U extends T, K extends keyof T>(u: U, k: K) => u[k];
console.log("optional keys", readOptional<{ b: 1 }, "a">({ b: 1 }, "a"), readOptional({ a: 2, b: 1 }, "a"), readOfWider<{ a: 1 }, { a: 1; b: 2 }, "a">({ a: 1, b: 2 }, "a"));

// Types with a type argument are compared by what they contain.
type Keys<T> = { key: keyof T };
type Value<T extends { a: string }> = { value: T["a"] };
const keys: Keys<{ a: 1; b: 2 }> = ((k: Keys<{ a: 1 }>): Keys<{ a: 1 }> => k)({ key: "a" });
const value: Value<{ a: string }> = ((v: Value<{ a: "x" }>): Value<{ a: "x" }> => v)({ value: "x" });
console.log("arguments", keys, value);
const boundKeys = <T>(k: Keys<T>): Keys<T & { own: 1 }> => k;
console.log("bound", boundKeys<{ a: 1 }>({ key: "a" }));

// A type argument satisfies a constraint only if it converts to it. `{}` accepts only records and dictionaries.

const forget = <T extends {}>(v: T): {} => v;
class Point {
    constructor(readonly x: bigint) {}
}

// Inferred type arguments
forget("x");
forget(3);
forget(3.0);
forget(true);
forget(["x"]);
forget([]);
forget(() => 1);
forget(new Point(1));
forget(new Error("a"));
const inferUnion = (v: string | {}) => forget(v);
const fromResult = <T extends {}>(f: () => T): T => f();
fromResult(() => "x");
const create = <T extends {}>(): T[] => [];
const texts: string[] = create();

// Explicit ones
forget<string>("x");
forget<3>(3);
forget<string[]>([]);
forget<() => void>(() => undefined);
forget<Point>(new Point(1));
forget<string | { x: 1 }>("x");
const forgetText = forget<string>;

// Functions that are passed on
["x"].map(forget);
const forText: (v: string) => {} = forget;
const forTexts: <T extends string>(v: T) => {} = forget;
const forAll: <T>(v: T) => {} = forget;

// Programs that gave wrong results
const isPair = <T extends {}>(v: string | [T, 2], w: string | [bigint, 2.0]): boolean => v === w;
const one: bigint = 1;
isPair<bigint>([one, 2], [one, 2.0]);
const isThree = <T extends {}>(v: T | undefined): boolean => v === 3;
isThree(3.0);

// Constraints that contain `{}` or only optional properties
const withSize = <T extends { size?: double }>(v: T): double => v.size ?? 1.0;
withSize(3.0);
withSize("text");
withSize<double>(3.0);
const oneOf = <T extends {} | string>(v: T): T => v;
oneOf(3);
oneOf<bigint[]>([]);
const data = <T extends Data & {}>(v: T): boolean => v === v;
data("x");
data<string>("x");
const inner = <T extends { a: {}; f: () => {} }>(v: T): T => v;
inner({ a: "x", f: () => ({}) });
inner({ a: {}, f: () => "x" });
inner<{ a: {}; f: () => string }>({ a: {}, f: () => "x" });
const list = <T extends {}[]>(v: T): T => v;
list(["x"]);
list<string[]>([]);
const dictionary = <T extends { [key: string]: {} }>(v: T): T => v;
dictionary({ a: 1 });
dictionary<{ [key: string]: string }>({});
const callback = <T extends (x: string) => void>(f: T): T => f;
callback<(x: {}) => void>((x: {}) => undefined);

// Constraints that depend on each other
const second = <U, T extends U>(u: U, t: T): T => t;
second({}, "x");
second<{}, string>({}, "x");

// Type parameters
const a1 = <T extends string>(v: T): {} => forget(v);
const a2 = <T extends string | { x: 1 }>(v: T): {} => forget(v);
const a3 = <T>(v: T): {} => forget(v);
const a4 = <T>(v: T & {}): {} => forget<T & {}>(v);
const a5 = <T>(v: T[]): {} => forget(v);
const a6 = <T extends { a: string }>(v: T): {} => forget<T["a"]>(v.a);
const a7 = <T, K extends keyof T>(k: K): {} => forget(k);
const a8 = <T, U extends T>(v: U): {} => forget(v);

// Type arguments of types, and default ones
type Box<T extends {}> = { v: T };
type B1 = Box<string>;
type B2 = Box<{ a: 1 }[]>;
type B3<T extends string> = Box<T>;
type B4<T> = T extends {} ? Box<T> : 0;
const inBox = <T extends {}>(v: Box<T>): {} => v.v;
inBox({ v: "x" });
type D1<T extends {} = string> = { v: T };
type D2<T extends double = 3> = { v: T };
const byDefault = <T extends {} = string>(v?: T): bigint => 1;

// Values of such a type parameter
const c1 = <T extends {}>(v: T): string => match(v, (s: string) => "text", rest => "record");
const c2 = <T extends {} | string>(v: T) => ({ ...v });
const c3 = <T>(v: T | undefined) => v !== undefined ? { ...v } : {};

// After `??`, a `T` can still be a text.
const orEmpty = <T>(v: T | undefined) => v ?? {};
const d1: {} = orEmpty("x");
const d2 = <T>(v: T | undefined): {} => v ?? {};
d2("x");
const d3 = <T extends string | undefined>(v: T) => v ?? {};
const d4: {} = d3("x");

export {};

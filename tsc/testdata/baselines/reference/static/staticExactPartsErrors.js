//// [tests/cases/static/staticExactPartsErrors.ts] ////

//// [staticExactPartsErrors.ts]
// A type argument can have smaller properties than the constraint, and lack the optional ones. So nothing converts to `T["a"]` but
// values that already have this type, and to `keyof T` only the keys that the constraint requires.


export {};

type Size = { width: double; height: double };
type Text = { a: string };

// New values
const a1 = <T extends Text>(t: T): T["a"] => "y";
const a2 = <T extends Text, K extends "a">(t: T, k: K): T[K] => "y";
const a3 = <T extends string[]>(t: T): T[0] => "y";
const a4 = <T extends string[]>(t: T): T[bigint] => "y";
const a5 = <T extends { p: { q: Size } }>(t: T): T["p"]["q"] => ({ width: 1, height: 1 });
const a6 = <T extends { size: Size }>(t: T): T["size"] => ({ ...t.size, width: 1 });
const a7 = <T, U extends { [P in keyof T]: bigint }, K extends keyof T>(u: U, k: K): U[K] => 1;

// Values that are read
const b1 = <T extends { size: Size }>(product: T): T["size"] => product.size;
const b2 = <T extends { size: Size }>(product: T): T["size"] => { return product["size"]; };
const b3 = <T extends { size: Size }>({ size }: T): T["size"] => size;
const b4 = <T extends { parts: { first: Size } }>(t: T): T["parts"]["first"] => { const { parts: { first: x } } = t; return x; };
const b5 = <T extends { parts: { first: Size } }>(t: T): T["parts"]["first"] => t.parts.first;
const b6 = <T extends Size[]>(t: T): T[bigint] | undefined => t[0];
const b7 = <T extends [string, bigint]>(t: T): T[0] => t[0];
const b8 = <T extends { list: Size[] }>(t: T): T["list"][bigint] | undefined => t.list[0];
const b9 = <T extends { nick?: string }>(t: T): T["nick"] => t.nick;
const b10 = <T extends { "first-name": string }>(t: T): T["first-name"] => { const name = t["first-name"]; return name; };
const b11 = <T extends string[]>(t: T): T["length"] => t.length;
const b12 = <T extends string[]>(t: T): T[bigint][] => t.map(text => text);

// In other places
const c1 = <T extends Text>(t: T): string => { const text: T["a"] = t.a; return text; };
const c2 = <T extends Text>(t: T, f: (v: T["a"]) => string): string => f(t.a);
const c3 = <T extends Text>(t: T): { v: T["a"] } => ({ v: t.a });
const c4 = <T extends Text>(t: T): T["a"] => match(t.a, (s: string) => s);
const c5 = <T extends Text>(t: T): T["a"] => match(t, (x: T) => "y");
const c6 = <T extends Text>(t: T): T["a"][] => [t.a];
const c7 = <T extends Text>(t: T, f: (v: string) => string): ((v: string) => T["a"]) => f;
const c8 = <T extends Text>(f: (v: T["a"]) => string): ((v: string) => string) => f;
const c9 = <T extends Text>(t: T): Optional<T>["a"] => "y";
type Optional<T> = { [P in keyof T]?: T[P] };

// Keys
const d1 = <T extends { a?: bigint; b?: bigint }>(): keyof T => "b";
const d2 = <T extends { a?: bigint; b: bigint } & { c?: bigint }>(): (keyof T)[] => ["a", "b", "c"];
const d3 = <T extends { a: 1 } | { a?: 1; b: 2 }>(): keyof T => "a";
const d4 = <U, T extends U>(k: keyof U): keyof T => k;
const d5 = <U, T extends { [P in keyof U]?: bigint }>(k: keyof U): keyof T => k;
const d6 = <U, T extends { [P in keyof U]: bigint }>(k: keyof U): keyof T => k;
const d7 = <T extends { p: { a?: bigint; b: bigint } }>(): keyof T["p"] => "a";
const get = <T, K extends keyof T>(t: T, k: K): T[K] => t[k];
const d8 = <T extends { a?: bigint; b: bigint }>(t: T) => get(t, "a");
const d9 = <T extends { a?: bigint; b: bigint }>(t: T) => get<T, "a">(t, "a");
const d10 = <T extends { a?: bigint; b: bigint }>(): { [P in keyof T]?: bigint } => ({ a: 1 });

// The type argument for `B` may not declare `a`, and then `B["a"]` can be anything.
const e1 = <A extends { a?: string; c: bigint }, B extends A>(v: B["a"]): A["a"] => v;
type Keys<T> = { key: keyof T };
const e2: Keys<{ c: 1 }> = ((k: Keys<{ a?: 1; c: 1 }>): Keys<{ a?: 1; c: 1 }> => k)({ key: "a" });


//// [staticExactPartsErrors.js]
// A type argument can have smaller properties than the constraint, and lack the optional ones. So nothing converts to `T["a"]` but
// values that already have this type, and to `keyof T` only the keys that the constraint requires.
// New values
const a1 = (t) => "y";
const a2 = (t, k) => "y";
const a3 = (t) => "y";
const a4 = (t) => "y";
const a5 = (t) => ({ width: 1n, height: 1n });
const a6 = (t) => ({ ...__convert_1(t.size), width: 1n });
const a7 = (u, k) => 1n;
// Values that are read
const b1 = (product) => product.size;
const b2 = (product) => { return product["size"]; };
const b3 = ({ size }) => size;
const b4 = (t) => { const { parts: { first: x } } = t; return x; };
const b5 = (t) => t.parts.first;
const b6 = (t) => t[0];
const b7 = (t) => t[0];
const b8 = (t) => t.list[0];
const b9 = (t) => t.nick;
const b10 = (t) => { const name = t["first-name"]; return name; };
const b11 = (t) => BigInt(t.length);
const b12 = () => { };
// In other places
const c1 = (t) => { const text = t.a; return text; };
const c2 = (t, f) => f(t.a);
const c3 = (t) => ({ v: t.a });
const c4 = (t) => (v_1 => ((s) => s)(v_1))(t.a);
const c5 = (t) => ((x) => "y")(t);
const c6 = (t) => [t.a];
const c7 = (t, f) => f;
const c8 = (f) => f;
const c9 = (t) => "y";
// Keys
const d1 = () => "b";
const d2 = () => ["a", "b", "c"];
const d3 = () => "a";
const d4 = (k) => k;
const d5 = (k) => k;
const d6 = (k) => k;
const d7 = () => "a";
const get = (t, k) => __get_1(t, k);
const d8 = () => { };
const d9 = (t) => get(t, "a");
const d10 = () => ({ a: 1n });
// The type argument for `B` may not declare `a`, and then `B["a"]` can be anything.
const e1 = (v) => v;
const e2 = ((k) => k)({ key: "a" });
function __convert_1(v) {
    return { width: v.width, height: v.height };
}
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
export {};

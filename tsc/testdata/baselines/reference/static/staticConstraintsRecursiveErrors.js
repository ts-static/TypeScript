//// [tests/cases/static/staticConstraintsRecursiveErrors.ts] ////

//// [staticConstraintsRecursiveErrors.ts]
// Types that contain themselves and don't satisfy a constraint. See staticConstraintsRecursive.ts.

// The difference is on a deep level of ever larger types
type N<T> = { v: T; n?: N<T[]> };
type M<T> = { v: T extends string[][][][][] ? bigint : T; n?: M<T[]> };
const a1 = <T extends M<string>>(t: T): bigint | undefined => t.n?.n?.n?.n?.n?.v;
const deep: N<string> = { v: "a" };
a1<N<string>>(deep);
a1(deep);

// Only the nested type depends on the parameter in this way
type P<T> = { a: T; n?: P<(x: T) => string> };
const b1 = <T extends P<string>>(t: T): string => { const n = t.n; return n === undefined ? "none" : n.a("y"); };
const p: P<"x"> = { a: "x", n: { a: (x: "x"): string => x } };
b1<P<"x">>(p);
b1(p);

// The parameters are swapped
type Swap<A, B> = { a: A; n?: Swap<B, A> };
const c1 = <T extends Swap<"a", bigint>>(t: T): bigint | undefined => t.n?.a;
c1<Swap<"a", string>>({ a: "a", n: { a: "b" } });

// Two types use each other
type A1<T> = { b?: B1<T>; f: (x: T) => string };
type B1<T> = { a?: A1<T> };
const d1 = <T extends B1<string>>(t: T): string => t.a?.f("y") ?? "none";
d1<B1<"x">>({ a: { f: (x: "x"): string => x } });

// The types end, but have more than three levels
type Each<T> = T extends [infer H, ...infer R] ? { v: H; n: Each<R> } : null;
const e1 = <T extends Each<[1, 2, 3, 4, 5, bigint]>>(t: T): bigint => t.n.n.n.n.n.v;
e1<Each<[1, 2, 3, 4, 5, string]>>({ v: 1, n: { v: 2, n: { v: 3, n: { v: 4, n: { v: 5, n: { v: "a", n: null } } } } } });

// Nothing is wrong on the first levels, and the declarations don't show that this is so on all levels
type Q<T> = { v: T extends { never: "ever" } ? bigint : string; n?: Q<T[]> };
type R<T> = { v: string; n?: R<T[]> };
const f1 = <T extends R<string>>(t: T): string => t.v;
f1<Q<string>>({ v: "a" });

// Other places with a constraint
type OfP<T extends P<string>> = T["a"];
const g1: OfP<P<"x">> = "x";
type Default<T extends P<string> = P<"x">> = T["a"];
type Inferred<T> = T extends infer U extends P<string> ? U["a"] : "no";
const g2: Inferred<P<"x">> = "no";
const g3: Inferred<P<"x">> = "x";
const g4: <U extends P<"x">>(u: U) => string = <U extends P<string>>(u: U): string => "";

// Conversions
const h1 = (v: P<"x">): P<string> => v;
const h2 = (v: N<"a">): N<string> => v;


//// [staticConstraintsRecursiveErrors.js]
// Types that contain themselves and don't satisfy a constraint. See staticConstraintsRecursive.ts.
const a1 = (t) => t.n?.n?.n?.n?.n?.v;
const deep = { v: "a" };
a1(deep);
a1(deep);
const b1 = (t) => { const n = t.n; return n === undefined ? "none" : n.a("y"); };
const p = { a: "x", n: { a: (x) => x } };
b1(p);
b1(p);
const c1 = (t) => t.n?.a;
c1({ a: "a", n: { a: "b" } });
const d1 = (t) => t.a?.f("y") ?? "none";
d1({ a: { f: (x) => x } });
const e1 = (t) => t.n.n.n.n.n.v;
e1({ v: 1n, n: { v: 2n, n: { v: 3n, n: { v: 4n, n: { v: 5n, n: { v: "a", n: null } } } } } });
const f1 = (t) => t.v;
f1({ v: "a" });
const g1 = "x";
const g2 = "no";
const g3 = "x";
const g4 = (u) => "";
// Conversions
const h1 = (v) => v;
const h2 = (v) => v;
export {};

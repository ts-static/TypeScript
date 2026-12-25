// Functions in object literals that are dictionaries have the labels of the entries
type S = () => string;
type B = () => bigint;
type D<T> = { [key: string]: T };
const show = (v: S | B | undefined): string => match(v, (f: S) => "S " + f(), (f: B) => `B ${f()}`, (u: undefined) => "none");
const key = (k: string): string => k;
const s: S = () => "s";
const b: B = () => 3;

// Properties, shorthand properties and computed keys
const o = { [key("b")]: b, [key("a")]: s };
console.log(show(o["b"]), show(o["a"])); // B 3 S s
const p = { b, [key("a")]: s, c: s };
console.log(show(p.b), show(p["a"]), show(p.c), show(p[key("b")]), show(p[key("c")])); // B 3 S s S s B 3 S s

// A computed key can replace a known one
const q = (k: string) => ({ b, c: s, [k]: s, d: b });
console.log(show(q("b").b), show(q("a").b), show(q("b")["c"]), show(q("a")[key("a")]), show(q("a").d), show(q("d")[key("d")])); // S s B 3 S s S s B 3 B 3

// Spreads
const f1 = (d: D<S>) => ({ ...d, a: b });
console.log(show(f1({ b: s, a: s }).a), show(f1({ b: s }).b), show(f1({ b: s })["c"])); // B 3 S s none
const f2 = (d: D<S>) => ({ a: b, ...d });
console.log(show(f2({ b: s, a: s }).a), show(f2({ b: s }).a), show(f2({ b: s }).b)); // S s B 3 S s
const f4 = (d: D<S>, e: D<B>) => ({ ...d, ...e });
console.log(show(f4({ a: s }, { b }).a), show(f4({ a: s }, { b }).b)); // S s B 3
const f5 = (d: D<{ f: S }>, k: string) => ({ ...d, [k]: { f: b } });
console.log(show(f5({ a: { f: s } }, "b").a?.f), show(f5({ a: { f: s } }, "b").b?.f)); // S s B 3
const declared: D<S | B> = { ...f1({ b: s }), z: s };
console.log(show(declared.a), show(declared.b), show(declared.z)); // B 3 S s S s

// Known keys, and reads that may find one
type Known = { a: B; [key: string]: S | B };
const known: Known = { a: b, b: s, c: b };
const read = (v: Known, k: string): string => show(v[k]);
console.log(show(known.a), show(known.b), read(known, "a"), read(known, "b"), read(known, "c")); // B 3 S s B 3 S s B 3
const checked = (d: D<S | B>): string => d.a !== undefined ? show(d.a) + show(({ ...d, x: s }).a) : "none";
console.log(checked(known), checked({ b: s })); // B 3B 3 none

// In versions of generic functions
const g1 = <T>(k: string, v: T, w: S) => ({ [k]: v, b: w });
const G1 = g1<B>("a", b, s), G2 = g1<S>("a", s, s);
console.log(show(G1["a"]), show(G1.b), show(G2["a"])); // B 3 S s S s
const g2 = <T>(d: D<T>, w: S) => ({ ...d, c: w });
const G3 = g2<B>({ a: b }, s);
console.log(show(G3["a"]), show(G3.c)); // B 3 S s
type C = () => boolean;
const c: C = () => true;
const show3 = (v: S | B | C | undefined): string => match(v, (f: S) => "S " + f(), (f: B) => `B ${f()}`, (f: C) => `C ${f()}`, (u: undefined) => "none");

// A computed key or an entry can land on a known key, whose own type has another order of labels
const l1 = (k: string) => ({ x: b, y: s, [k]: b });
console.log(show3(l1("y").y), show3(l1("z").y), show3(l1("y")[key("y")]), show3(l1("x").x)); // B 3 S s B 3 B 3
const l2 = (k: string) => ({ x: c, y: s, [k]: b });
console.log(show3(l2("y").y), show3(l2("z").y), show3(l2("y")[key("y")]), show3(l2("y").x), show3(l2("x").x)); // B S B C B
const l3 = <T>(k: string, v: T) => ({ x: c, y: s, [k]: v, z: b });
const L3 = l3<B>("y", b);
console.log(show3(L3.y), show3(L3.x), show3(L3.z), show3(L3[key("y")])); // B C B B
const l4 = (d: D<B>) => ({ x: c, y: s, ...d });
console.log(show3(l4({ y: b }).y), show3(l4({}).y), show3(l4({ z: b })["z"]), show3(l4({})[key("x")])); // B S B C
const l5 = (d: D<B>, o: { y?: C }) => ({ x: c, y: s, ...d, ...o });
console.log(show3(l5({ y: b }, {}).y), show3(l5({ y: b }, { y: c }).y), show3(l5({}, {}).y)); // B C S

// Labels after a key becomes known, also in a union with fewer members
type U3 = { k: 1; v: D<S> } | { k: 2; v: D<C> } | { k: 3; v: D<B> };
const n1 = (u: U3): string => u.k !== 2 && u.v.a !== undefined ? show3(u.v.a) : "no";
console.log(n1({ k: 3, v: { a: b } }), n1({ k: 1, v: { a: s } }), n1({ k: 2, v: { a: c } }));
type A3 = { v: D<S> } | { v: D<C> } | { v: D<B>; w?: true };
const n2 = (u: A3): string => { if (u.v.a === undefined) return "no"; const w = u; return show3(w.v.a) + show3(u.v.a); };
console.log(n2({ v: { a: b }, w: true }), n2({ v: { a: s } }), n2({ v: { a: c } }));
const n3 = (d: D<S> | D<B>): { a: S } | { a: B } | null => d.a !== undefined ? d : null;
const n4 = (d: D<S> | D<B>): string => match(n3(d), (r: { a: S }) => "S " + r.a(), (r: { a: B }) => `B ${r.a()}`, rest => "null");
console.log(n4({ a: s }), n4({ a: b }), n4({}));

// A key that becomes known in generic code
const k1 = <T>(d: D<T>, o: T): T => { if (d.a === undefined) return o; const e = d; return e.a; };
console.log(show3(k1<S | B>({ a: b }, s)), show3(k1<B>({ a: b }, b)), k1({}, 1));
const k2 = <T>(v: { d: D<T>; n: T }) => v.d.a !== undefined ? v : null;
const K2 = k2<B>({ d: { a: b, c: b }, n: b });
console.log(show3(K2?.d.a), show3(K2?.d["c"]), show3(K2?.n));
const k3 = <T>(d: D<T>, w: S) => d.a !== undefined ? { ...d, w } : null;
console.log(show3(k3<B>({ a: b, x: b }, s)?.a), show3(k3<B>({ a: b, x: b }, s)?.w), show3(k3<B>({ a: b, x: b }, s)?.["x"]));

// Properties without functions, and records with functions and numbers
const w1 = { [key("a")]: b, [key("b")]: s, n: 1 };
const w2 = { n: { f: b, x: 1 }, [key("a")]: { f: s, x: 2 }, m: { f: b, x: 3 } };
const w3: D<S | B | double> = { n: 1, [key("a")]: b, [key("b")]: s };
console.log(w1.n, show(w2.n.f), show(w2["a"]?.f), show(w2.m.f), w2.m.x, w3.n === 1.0); // 1n B 3 S s B 3 3n true

// Methods
const m1 = { m(): string { return "m"; }, [key("z")]: s, n: { p: 1 } };
console.log(match(m1.m, (f: S) => f(), rest => "rest"), match(m1["z"], (f: S) => f(), rest => "rest")); // m s
const m2 = { m(): bigint { return 1; }, [key("a")]: (): bigint => 2, n: 1 };
console.log(match(m2.m, (f: B) => f(), rest => "rest"), m2.n); // 1n 1n
export {};

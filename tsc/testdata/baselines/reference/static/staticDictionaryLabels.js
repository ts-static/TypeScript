//// [tests/cases/static/staticDictionaryLabels.ts] ////

//// [staticDictionaryLabels.ts]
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


//// [staticDictionaryLabels.js]
import { console as __console } from "./ts-static-runtime.mjs";
const show = (v) => typeof v === "function" && v.label === 0 ? ((f) => "S " + f())(v) : typeof v === "function" ? ((f) => `B ${f()}`)(v) : ((u) => "none")(v);
const key = (k) => k;
const s = () => "s";
const b = () => 3n;
// Properties, shorthand properties and computed keys
const o = { [key("b")]: __label_1(b, 0), [key("a")]: __label_1(s, 1) };
__console.log(show(__convert_1(o["b"])), show(__convert_1(o["a"]))); // B 3 S s
const p = { b: __label_1(b, 0), [key("a")]: __label_1(s, 1), c: s };
__console.log(show(__convert_2(p.b)), show(__convert_1(p["a"])), show(__label_1(p.c, 0)), show(__convert_1(__get_1(__convert_3(p), key("b")))), show(__convert_1(__get_1(__convert_4(p), key("c"))))); // B 3 S s S s B 3 S s
// A computed key can replace a known one
const q = (k) => ({ b: __label_1(b, 0), c: s, [k]: __label_1(s, 1), d: b });
__console.log(show(__convert_2(q("b").b)), show(__convert_2(q("a").b)), show(__label_1(q("b")["c"], 0)), show(__convert_1(__get_1(__convert_5(q("a")), key("a")))), show(__label_1(q("a").d, 1)), show(__convert_1(__get_1(__convert_6(q("d")), key("d"))))); // S s B 3 S s S s B 3 B 3
// Spreads
const f1 = (d) => ({ ...__convert_7(d), a: b });
__console.log(show(__label_1(f1({ b: s, a: s }).a, 1)), show(f1({ b: s }).b), show(f1({ b: s })["c"])); // B 3 S s none
const f2 = (d) => ({ a: __label_1(b, 1), ...__convert_8(d) });
__console.log(show(f2({ b: s, a: s }).a), show(f2({ b: s }).a), show(f2({ b: s }).b)); // S s B 3 S s
const f4 = (d, e) => ({ ...__convert_9(d), ...__convert_10(e) });
__console.log(show(f4({ a: s }, { b }).a), show(f4({ a: s }, { b }).b)); // S s B 3
const f5 = (d, k) => ({ ...__convert_11(d), [k]: __convert_13({ f: b }) });
__console.log(show(f5({ a: { f: s } }, "b").a?.f), show(f5({ a: { f: s } }, "b").b?.f)); // S s B 3
const declared = __convert_14({ ...f1({ b: s }), z: s });
__console.log(show(declared.a), show(declared.b), show(declared.z)); // B 3 S s S s
const known = __convert_15({ a: b, b: s, c: b });
const read = (v, k) => show(__convert_18(__get_1(__convert_16(v), k)));
__console.log(show(__label_1(known.a, 1)), show(known.b), read(known, "a"), read(known, "b"), read(known, "c")); // B 3 S s B 3 S s B 3
const checked = (d) => d.a !== undefined ? show(d.a) + show(({ ...d, x: s }).a) : "none";
__console.log(checked(__convert_19(known)), checked(__convert_20({ b: s }))); // B 3B 3 none
// In versions of generic functions
const g1 = (k, v, w) => __convert_21(({ [k]: v, b: w }));
const g1_1 = (k, v, w) => ({ [k]: __label_1(v, 0), b: w });
const G1 = g1_1("a", b, s), G2 = g1("a", s, s);
__console.log(show(__convert_1(G1["a"])), show(__label_1(G1.b, 0)), show(__convert_22(G2["a"]))); // B 3 S s S s
const g2 = (d, w) => __convert_24(({ ...__convert_23(d), c: w }));
const g2_1 = (d, w) => ({ ...__convert_25(d), c: w });
const G3 = g2_1({ a: b }, s);
__console.log(show(__convert_1(G3["a"])), show(__label_1(G3.c, 0))); // B 3 S s
const c = () => true;
const show3 = (v) => typeof v === "function" && v.label === 0 ? ((f) => "S " + f())(v) : typeof v === "function" && v.label === 1 ? ((f) => `B ${f()}`)(v) : typeof v === "function" ? ((f) => `C ${f()}`)(v) : ((u) => "none")(v);
// A computed key or an entry can land on a known key, whose own type has another order of labels
const l1 = (k) => ({ x: b, y: __label_1(s, 1), [k]: __label_1(b, 0) });
__console.log(show3(__convert_26(l1("y").y)), show3(__convert_26(l1("z").y)), show3(__convert_28(__get_1(__convert_27(l1("y")), key("y")))), show3(__label_1(l1("x").x, 1))); // B 3 S s B 3 B 3
const l2 = (k) => ({ x: __label_1(c, 0), y: __label_1(s, 1), [k]: __label_1(b, 2) });
__console.log(show3(__convert_29(l2("y").y)), show3(__convert_29(l2("z").y)), show3(__convert_30(__get_1(l2("y"), key("y")))), show3(__convert_29(l2("y").x)), show3(__convert_29(l2("x").x))); // B S B C B
const l3 = (k, v) => __convert_31(({ x: __label_1(c, 0), y: __label_1(s, 1), [k]: v, z: b }));
const l3_1 = (k, v) => ({ x: __label_1(c, 0), y: __label_1(s, 1), [k]: __label_1(v, 2), z: b });
const L3 = l3_1("y", b);
__console.log(show3(__convert_29(L3.y)), show3(__convert_29(L3.x)), show3(__label_1(L3.z, 1)), show3(__convert_30(__get_1(__convert_32(L3), key("y"))))); // B C B B
const l4 = (d) => ({ x: __label_1(c, 1), y: __label_1(s, 2), ...__convert_33(d) });
__console.log(show3(__convert_34(l4({ y: b }).y)), show3(__convert_34(l4({}).y)), show3(__convert_35(l4({ z: b })["z"])), show3(__convert_35(__get_1(l4({}), key("x"))))); // B S B C
const l5 = (d, o) => ({ x: __label_1(c, 1), y: __label_1(s, 2), ...__convert_36(d), ...__convert_37(o) });
__console.log(show3(__convert_34(l5({ y: b }, {}).y)), show3(__convert_34(l5({ y: b }, { y: c }).y)), show3(__convert_34(l5({}, {}).y))); // B C S
const n1 = (u) => u.k !== 2n && __convert_38(u).v.a !== undefined ? show3(__convert_43(u).v.a) : "no";
__console.log(n1({ k: 3n, v: { a: b } }), n1({ k: 1n, v: { a: s } }), n1({ k: 2n, v: { a: c } }));
const n2 = (u) => { if (u.v.a === undefined)
    return "no"; const w = u; return show3(__convert_48(w.v.a)) + show3(__convert_48(u.v.a)); };
__console.log(n2(__convert_49({ v: { a: b }, w: true })), n2(__convert_51({ v: { a: s } })), n2(__convert_53({ v: { a: c } })));
const n3 = (d) => __convert_55(d.a !== undefined ? d : null);
const n4 = (d) => (v_1 => v_1 !== null && v_1.a?.label === 0 ? ((r) => "S " + r.a())(v_1) : v_1 !== null ? ((r) => `B ${r.a()}`)(v_1) : (rest => "null")(v_1))(n3(d));
__console.log(n4(__convert_57({ a: s })), n4(__convert_58({ a: b })), n4({}));
// A key that becomes known in generic code
const k1 = (d, o) => { if (d.a === undefined)
    return o; const e = d; return e.a; };
__console.log(show3(k1(__convert_59({ a: b }), __label_1(s, 0))), show3(__label_1(k1({ a: b }, b), 1)), k1({}, 1n));
const k2 = (v) => v.d.a !== undefined ? v : null;
const K2 = k2({ d: { a: b, c: b }, n: b });
__console.log(show3(__convert_60(K2?.d.a)), show3(__convert_60(K2?.d["c"])), show3(__convert_60(K2?.n)));
const k3 = (d, w) => __convert_63(d.a !== undefined ? __convert_62({ ...__convert_61(d), w }) : null);
const k3_1 = (d, w) => d.a !== undefined ? { ...__convert_66(__convert_65(d)), w } : null;
__console.log(show3(__convert_60(k3_1({ a: b, x: b }, s)?.a)), show3(__convert_67(k3_1({ a: b, x: b }, s)?.w)), show3(__convert_68(k3_1({ a: b, x: b }, s)?.["x"])));
// Properties without functions, and records with functions and numbers
const w1 = { [key("a")]: __label_1(b, 0), [key("b")]: __label_1(s, 1), n: 1n };
const w2 = { n: __convert_69({ f: b, x: 1n }), [key("a")]: __convert_70({ f: s, x: 2n }), m: { f: b, x: 3n } };
const w3 = __convert_71({ n: 1n, [key("a")]: __label_1(b, 0), [key("b")]: __label_1(s, 1) });
console.log(w1.n, show(__convert_2(w2.n.f)), show(__convert_73(w2["a"]?.f)), show(__label_1(w2.m.f, 1)), w2.m.x, w3.n === 1.0); // 1n B 3 S s B 3 3n true
// Methods
const m1 = { m() { return "m"; }, [key("z")]: s, n: { p: 1n } };
__console.log((v_2 => typeof v_2 === "function" ? ((f) => f())(v_2) : (rest => "rest")(v_2))(m1.m), (v_3 => typeof v_3 === "function" ? ((f) => f())(v_3) : (rest => "rest")(v_3))(m1["z"])); // m s
const m2 = { m() { return 1n; }, [key("a")]: () => 2n, n: 1n };
console.log((v_4 => typeof v_4 === "function" ? ((f) => f())(v_4) : (rest => "rest")(v_4))(m2.m), m2.n); // 1n 1n
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_1(v) {
    return v === void 0 ? v : v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
function __convert_2(v) {
    return v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
function __convert_3(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "c" ? __label_1(e, 1) : e]));
}
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
function __convert_4(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "c" ? __label_1(e, 1) : e]));
}
function __convert_5(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "c" ? __label_1(e, 1) : k === "d" ? __label_1(e, 0) : e]));
}
function __convert_6(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "c" ? __label_1(e, 1) : k === "d" ? __label_1(e, 0) : e]));
}
function __convert_7(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, __label_1(e, 0)]));
}
function __convert_8(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, __label_1(e, 0)]));
}
function __convert_9(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, __label_1(e, 0)]));
}
function __convert_10(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, __label_1(e, 1)]));
}
function __convert_11(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, __convert_12(e)]));
}
function __convert_12(v) {
    return { f: __label_1(v.f, 0) };
}
function __convert_13(v) {
    return { f: __label_1(v.f, 1) };
}
function __convert_14(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? __label_1(e, 1) : k === "z" ? __label_1(e, 0) : e]));
}
function __convert_15(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "b" ? __label_1(e, 0) : k === "c" ? __label_1(e, 1) : e]));
}
function __convert_16(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? __label_1(e, 0) : __convert_17(e)]));
}
function __convert_17(v) {
    return v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
function __convert_18(v) {
    return v === void 0 ? v : v.label === 1 ? __label_1(v, 0) : __label_1(v, 1);
}
function __convert_19(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? __label_1(e, 1) : e]));
}
function __convert_20(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "b" ? __label_1(e, 0) : e]));
}
function __convert_21(v) {
    return Object.fromEntries(Object.entries(v).filter(([k, e]) => e !== void 0).map(([k, e]) => [k, e]));
}
function __convert_22(v) {
    return typeof v === "function" ? __label_1(v, 0) : v;
}
function __convert_23(v) {
    return Object.fromEntries(Object.entries(v).filter(([k, e]) => e !== void 0).map(([k, e]) => [k, e]));
}
function __convert_24(v) {
    return Object.fromEntries(Object.entries(v).filter(([k, e]) => e !== void 0).map(([k, e]) => [k, e]));
}
function __convert_25(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, __label_1(e, 0)]));
}
function __convert_26(v) {
    return v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
function __convert_27(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "x" ? __label_1(e, 0) : e]));
}
function __convert_28(v) {
    return v === void 0 ? v : v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
function __convert_29(v) {
    return v.label === 0 ? __label_1(v, 2) : v.label === 1 ? __label_1(v, 0) : __label_1(v, 1);
}
function __convert_30(v) {
    return v === void 0 ? v : v.label === 0 ? __label_1(v, 2) : v.label === 1 ? __label_1(v, 0) : __label_1(v, 1);
}
function __convert_31(v) {
    return Object.fromEntries(Object.entries(v).filter(([k, e]) => e !== void 0).map(([k, e]) => [k, e]));
}
function __convert_32(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "z" ? __label_1(e, 2) : e]));
}
function __convert_33(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, __label_1(e, 0)]));
}
function __convert_34(v) {
    return v.label === 0 ? __label_1(v, 1) : v.label === 1 ? __label_1(v, 2) : __label_1(v, 0);
}
function __convert_35(v) {
    return v === void 0 ? v : v.label === 0 ? __label_1(v, 1) : v.label === 1 ? __label_1(v, 2) : __label_1(v, 0);
}
function __convert_36(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, __label_1(e, 0)]));
}
function __convert_37(v) {
    return { ...(Object.hasOwn(v, "y") && { y: __label_1(v.y, 1) }) };
}
function __convert_38(v) {
    return v.k === 1n ? __convert_41(v) : __convert_39(v);
}
function __convert_39(v) {
    return { v: __convert_40(v.v) };
}
function __convert_40(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, __label_1(e, 1)]));
}
function __convert_41(v) {
    return { v: __convert_42(v.v) };
}
function __convert_42(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, __label_1(e, 0)]));
}
function __convert_43(v) {
    return v.k === 1n ? __convert_46(v) : __convert_44(v);
}
function __convert_44(v) {
    return { v: __convert_45(v.v) };
}
function __convert_45(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, __label_1(e, 1)]));
}
function __convert_46(v) {
    return { v: __convert_47(v.v) };
}
function __convert_47(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, __label_1(e, 0)]));
}
function __convert_48(v) {
    return v.label === 0 ? v : v.label === 1 ? __label_1(v, 2) : __label_1(v, 1);
}
function __convert_49(v) {
    return { v: __convert_50(v.v), w: v.w };
}
function __convert_50(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? __label_1(e, 2) : e]));
}
function __convert_51(v) {
    return { v: __convert_52(v.v) };
}
function __convert_52(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? __label_1(e, 0) : e]));
}
function __convert_53(v) {
    return { v: __convert_54(v.v) };
}
function __convert_54(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? __label_1(e, 1) : e]));
}
function __convert_55(v) {
    return v !== null ? __convert_56(v) : v;
}
function __convert_56(v) {
    return { a: v.a };
}
function __convert_57(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? __label_1(e, 0) : e]));
}
function __convert_58(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? __label_1(e, 1) : e]));
}
function __convert_59(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? __label_1(e, 1) : e]));
}
function __convert_60(v) {
    return typeof v === "function" ? __label_1(v, 1) : v;
}
function __convert_61(v) {
    return Object.fromEntries(Object.entries(v).filter(([k, e]) => e !== void 0).map(([k, e]) => [k, e]));
}
function __convert_62(v) {
    return Object.fromEntries(Object.entries(v).filter(([k, e]) => e !== void 0).map(([k, e]) => [k, e]));
}
function __convert_63(v) {
    return v !== null ? __convert_64(v) : v;
}
function __convert_64(v) {
    return Object.fromEntries(Object.entries(v).filter(([k, e]) => e !== void 0).map(([k, e]) => [k, e]));
}
function __convert_65(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? e : __label_1(e, 0)]));
}
function __convert_66(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? e : __label_1(e, 0)]));
}
function __convert_67(v) {
    return typeof v === "function" ? __label_1(v, 0) : v;
}
function __convert_68(v) {
    return v === void 0 ? v : v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
function __convert_69(v) {
    return { f: __label_1(v.f, 0), x: v.x };
}
function __convert_70(v) {
    return { f: __label_1(v.f, 1), x: v.x };
}
function __convert_71(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, __convert_72(e)]));
}
function __convert_72(v) {
    return typeof v === "bigint" ? Number(v) : v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
function __convert_73(v) {
    return v === void 0 ? v : v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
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

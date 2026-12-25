//// [tests/cases/static/staticJoinedLabels.ts] ////

//// [staticJoinedLabels.ts]
// Each way in which the parts of a value join in a union, mostly in generic code. The functions need labels there, so that `match`
// calls them in the right way. A wrong label prints F for a G or the other way round.
type F = () => string;
type G = () => bigint;
const f: F = () => "text";
const g: G = () => 1;
const show = (v: F | G | undefined): string => match(v, (x: F) => "F:" + x(), (x: G) => `G:${x()}`, (u: undefined) => "none");
const print = (...texts: string[]): void => console.log(texts);
const id = <T>(x: T): T => x;

// Array literals and spreads
{
    const fs: F[] = [f];
    const gs: G[] = [g];
    const r = [...fs, ...gs];
    print(show(r[0]), show(r[1]));
}
{
    const j = <X, Y>(x: X[], y: Y[]) => [...x, ...y];
    const fs: F[] = [f];
    const gs: G[] = [g];
    const r = j(fs, gs);
    print(show(r[0]), show(r[1]));
}
{
    const j = <X, Y>(x: X[], y: Y[]): (X | Y)[] => [...x, ...y];
    const fs: F[] = [f];
    const gs: G[] = [g];
    const r = j(fs, gs);
    print(show(r[0]), show(r[1]));
}
{
    const c = <X, Y>(t: [X, Y]) => [...t, ...t];
    const r = c<F, G>([f, g]);
    print(show(r[0]), show(r[1]));
}
{
    const c = <T extends (F|G)[]>(t: T) => [...t];
    const t: [F, G] = [f, g];
    const r = c(t);
    print(show(r[0]), show(r[1]));
}
{
    const c = <T extends (F|G)[]>(t: T): T[bigint][] => [...t];
    const t: [F, G] = [f, g];
    const r = c(t);
    print(show(r[0]), show(r[1]));
}
{
    const j = <X, Y>(x: X, y: Y) => [x, y];
    const r = j(f, g);
    print(show(r[0]), show(r[1]));
}
{
    const c = <X, Y>(x: X, y: Y) => [0, 1].map(n => n === 0 ? x : y);
    const d = c(f, g);
    print(show(d[0]), show(d[1]));
}

// Joined tuples
{
    const j = <X extends (F|G)[], Y extends (F|G)[]>(x: X, y: Y): [...X, ...Y] => [...x, ...y];
    const fs: F[] = [f];
    const gs: G[] = [g];
    const r = j(fs, gs);
    print(show(r[0]), show(r[1]));
}
{
    const j = <X extends (F|G)[], Y extends (F|G)[]>(x: X, y: Y): [...X, ...Y] => [...x, ...y];
    const fs: [F] = [f];
    const gs: [G] = [g];
    for (const v of j(fs, gs)) print(show(v));
}
{
    const j = <X extends { h: F|G }[], Y extends { h: F|G }[]>(x: X, y: Y): [...X, ...Y] => [...x, ...y];
    const fs: { h: F }[] = [{ h: f }];
    const gs: { h: G }[] = [{ h: g }];
    const r = j(fs, gs);
    print(show(r[0]?.h), show(r[1]?.h));
}
{
    const j = <X extends (F|G|undefined)[], Y extends (F|G|undefined)[]>(x: X, y: Y): [...X, ...Y] => [...x, ...y];
    const fs: [F?] = [];
    const gs: [G?] = [g];
    const r = j(fs, gs);
    print(show(r[0]));
}
{
    const j = <X, Y>(x: X, y: Y): [X, Y] => [x, y];
    const r = j(f, g);
    const i: bigint = id<bigint>(1);
    print(show(r[i]));
}
{
    const j = <X extends (F|G)[]>(x: X): [...X, G] => [...x, g];
    const fs: F[] = [f];
    const r = j(fs);
    print(show(r[0]), show(r[1]));
}
{
    const j = <X extends (F|G)[], Y extends (F|G)[]>(x: X, y: Y): [...X, ...Y] => [...x, ...y];
    const a: (F|G)[] = [f];
    const b: (G|F)[] = [g];
    const r = j(a, b);
    print(show(r[0]), show(r[1]));
}
{
    const j = <X extends (F|G)[], Y extends (F|G)[]>(x: X, y: Y): [...X, ...Y] => [...x, ...y];
    const k = <X extends (F|G)[]>(x: X): [...X, ...G[]] => j(x, [g] satisfies G[]);
    const fs: F[] = [f];
    const r = k(fs);
    print(show(r[0]), show(r[1]));
}

// Object literals and dictionaries
{
    const c = <X, Y>(k: string, l: string, x: X, y: Y) => ({ [k]: x, [l]: y });
    const d = c("a", "b", f, g);
    print(show(d["a"]), show(d["b"]));
}
{
    const c = <X, Y>(x: X, y: { [key: string]: Y }) => ({ a: x, ...y });
    const d = c<F, G>(f, { b: g });
    print(show(d["a"]), show(d["b"]));
}
{
    const c = <X, Y>(x: { [key: string]: X }, y: { [key: string]: Y }) => ({ ...x, ...y });
    const d = c<F, G>({ a: f }, { b: g });
    print(show(d["a"]), show(d["b"]));
}
{
    const c = <X, Y>(x: X, y: Y) => ({ a: x, b: y });
    const m = c(f, g);
    print(show(m[id<"a"|"b">("b")]));
}
{
    const c = <T extends { a: F; b: G }>(t: T): { [P in keyof T]: T[P] } => ({ ...t });
    const m = c<{a:F;b:G}>({ a: f, b: g });
    print(show(m[id<"a"|"b">("b")]));
}

// `?:`, `??` and `match`
{
    const c = <X, Y>(b: boolean, x: X, y: Y) => b ? x : y;
    print(show(c(id<boolean>(true), f, g)), show(c(id<boolean>(false), f, g)));
}
{
    const c = <X, Y>(b: boolean, x: X, y: Y): Y | X => b ? x : y;
    print(show(c(id<boolean>(true), f, g)), show(c(id<boolean>(false), f, g)));
}
{
    const c = <X, Y>(x: X | undefined, y: Y) => x ?? y;
    print(show(c<F, G>(f, g)), show(c<F, G>(undefined, g)));
}
{
    const c = <X, Y>(b: bigint | string, x: X, y: Y) => match(b, (n: bigint) => x, (s: string) => y);
    print(show(c(1, f, g)), show(c("a", f, g)));
}

// Reads with a key, and rest parameters
{
    const get = <T extends {}, K extends keyof T>(t: T, k: K): T[K] => t[k];
    const o = { a: f, b: g };
    print(show(get<{a: F; b: G}, "a"|"b">(o, "b")));
}
{
    type O = { a: F; b: G };
    const get = <K extends keyof O>(t: O, k: K): O[K] => t[k];
    const o: O = { a: f, b: g };
    print(show(get<"a"|"b">(o, "b")));
}
{
    const o: { a: F; b: G } = { a: f, b: g };
    const k = id<"a"|"b">("b");
    print(show(o[k]));
}
{
    const all = <T extends (F|G)[]>(...v: T): T => v;
    const r = all(f, g);
    const i = id<bigint>(1);
    print(show(r[0]), show(r[i]));
}

// Values that already have labels, or get them from a conversion
{
    const c = <T extends (F|G)[]>(t: T) => { for (const v of t) print(show(v)); };
    c(([g] satisfies G[]));
}
{
    const c = <T extends (F|G)[]>(t: T) => { for (const v of t) print(show(v)); };
    const t: [G, F] = [g, f];
    c(t);
}
{
    const c = <T extends (F|G)[]>(t: T): string => show(t[0]);
    const t: [G] = [g];
    print(c(t));
}
{
    const c = <T extends { v: F|G }>(t: T) => show(t.v);
    print(c<{ v: G }>({ v: g }));
}
{
    const c = <T extends F|G>(t: T) => show(t);
    print(c(g), c(f));
}
{
    const c = <X, Y>(t: [X, Y]): (X|Y)[] => t;
    const r = c<F, G>([f, g]);
    print(show(r[0]), show(r[1]));
}
{
    const c = <T extends (F|G)[]>(t: T): (F|G)[] => t;
    const t: [G, F] = [g, f];
    const r = c(t);
    print(show(r[0]), show(r[1]));
}
{
    const t: [F, G] = [f, g];
    const r: (F|G)[] = t;
    print(show(r[0]), show(r[1]));
}
{
    type R<T> = { v: T };
    const c = <X, Y>(y: R<Y>): R<X>[] | R<Y>[] => [y];
    const r = c<F, G>({ v: g });
    print(show(r[0]?.v));
}


//// [staticJoinedLabels.js]
const f = () => "text";
const g = () => 1n;
const show = (v) => typeof v === "function" && v.label === 0 ? ((x) => "F:" + x())(v) : typeof v === "function" ? ((x) => `G:${x()}`)(v) : ((u) => "none")(v);
const print = (...texts) => console.log(texts);
const id = (x) => x;
// Array literals and spreads
{
    const fs = [f];
    const gs = [g];
    const r = [...__convert_1(fs), ...__convert_3(gs)];
    print(show(r[0]), show(r[1]));
}
{
    const j = (x, y) => [...x, ...y];
    const j_1 = (x, y) => [...__convert_5(x), ...__convert_7(y)];
    const fs = [f];
    const gs = [g];
    const r = j_1(fs, gs);
    print(show(r[0]), show(r[1]));
}
{
    const j = (x, y) => [...x, ...y];
    const j_2 = (x, y) => [...__convert_9(x), ...__convert_11(y)];
    const fs = [f];
    const gs = [g];
    const r = j_2(fs, gs);
    print(show(r[0]), show(r[1]));
}
{
    const c = (t) => [...t, ...t];
    const c_1 = (t) => [...__convert_13(t), ...__convert_13(t)];
    const r = c_1([f, g]);
    print(show(r[0]), show(r[1]));
}
{
    const c = (t) => [...__convert_14(t)];
    const t = [f, g];
    const r = c(t);
    print(show(r[0]), show(r[1]));
}
{
    const c = (t) => [...__convert_14(t)];
    const t = [f, g];
    const r = c(t);
    print(show(r[0]), show(r[1]));
}
{
    const j = (x, y) => [x, y];
    const j_3 = (x, y) => [__label_1(x, 0), __label_1(y, 1)];
    const r = j_3(f, g);
    print(show(r[0]), show(r[1]));
}
{
    const c = (x, y) => [0n, 1n].map(n => n === 0n ? x : y);
    const c_2 = (x, y) => [0n, 1n].map(n => n === 0n ? __label_1(x, 0) : __label_1(y, 1));
    const d = c_2(f, g);
    print(show(d[0]), show(d[1]));
}
// Joined tuples
{
    const j = (x, y) => [...__convert_15(x), ...__convert_17(y)];
    const fs = [f];
    const gs = [g];
    const r = j(fs, gs);
    print(show(r[0]), show(r[1]));
}
{
    const j = (x, y) => [...x, ...y];
    const fs = [f];
    const gs = [g];
    for (const v of __convert_19(j(fs, gs)))
        print(show(v));
}
{
    const j = (x, y) => [...__convert_20(x), ...__convert_22(y)];
    const fs = [{ h: f }];
    const gs = [{ h: g }];
    const r = j(fs, gs);
    print(show(r[0]?.h), show(r[1]?.h));
}
{
    const j = (x, y) => [...__convert_24(x), ...__convert_25(y)];
    const fs = [];
    const gs = [g];
    const r = j(fs, gs);
    print(show(r[0]));
}
{
    const j = (x, y) => [x, y];
    const r = j(f, g);
    const i = id(1n);
    print(show(__convert_26(r)[Number(i)]));
}
{
    const j = (x) => [...__convert_27(x), __label_1(g, 1)];
    const fs = [f];
    const r = j(fs);
    print(show(r[0]), show(r[1]));
}
{
    const j = (x, y) => [...x, ...__convert_29(y)];
    const a = __convert_31([f]);
    const b = __convert_33([g]);
    const r = j(a, b);
    print(show(r[0]), show(r[1]));
}
{
    const j = (x, y) => [...__convert_35(x), ...__convert_37(y)];
    const k = (x) => j(x, [g]);
    const fs = [f];
    const r = k(fs);
    print(show(r[0]), show(r[1]));
}
// Object literals and dictionaries
{
    const c = (k, l, x, y) => __convert_39(({ [k]: x, [l]: y }));
    const c_3 = (k, l, x, y) => ({ [k]: __label_1(x, 0), [l]: __label_1(y, 1) });
    const d = c_3("a", "b", f, g);
    print(show(d["a"]), show(d["b"]));
}
{
    const c = (x, y) => __convert_41(({ a: x, ...__convert_40(y) }));
    const c_4 = (x, y) => ({ a: __label_1(x, 1), ...__convert_42(y) });
    const d = c_4(f, { b: g });
    print(show(__convert_43(d["a"])), show(__convert_44(d["b"])));
}
{
    const c = (x, y) => __convert_47(({ ...__convert_45(x), ...__convert_46(y) }));
    const c_5 = (x, y) => ({ ...__convert_48(x), ...__convert_49(y) });
    const d = c_5({ a: f }, { b: g });
    print(show(d["a"]), show(d["b"]));
}
{
    const c = (x, y) => ({ a: x, b: y });
    const m = c(f, g);
    print(show(__convert_50(m)[id("b")]));
}
{
    const c = (t) => ({ ...t });
    const m = c({ a: f, b: g });
    print(show(__convert_51(m)[id("b")]));
}
// `?:`, `??` and `match`
{
    const c = (b, x, y) => b ? x : y;
    const c_6 = (b, x, y) => b ? __label_1(x, 0) : __label_1(y, 1);
    print(show(c_6(id(true), f, g)), show(c_6(id(false), f, g)));
}
{
    const c = (b, x, y) => b ? x : y;
    const c_7 = (b, x, y) => __convert_52(b ? __label_1(x, 0) : __label_1(y, 1));
    print(show(__convert_43(c_7(id(true), f, g))), show(__convert_43(c_7(id(false), f, g))));
}
{
    const c = (x, y) => x ?? y;
    const c_8 = (x, y) => __convert_53(x) ?? __label_1(y, 1);
    print(show(c_8(f, g)), show(c_8(undefined, g)));
}
{
    const c = (b, x, y) => typeof b === "bigint" ? ((n) => x)(b) : ((s) => y)(b);
    const c_9 = (b, x, y) => typeof b === "bigint" ? __label_1(((n) => x)(b), 0) : __label_1(((s) => y)(b), 1);
    print(show(c_9(1n, f, g)), show(c_9("a", f, g)));
}
// Reads with a key, and rest parameters
{
    const get = (t, k) => __get_1(__convert_54(t), k);
    const o = { a: f, b: g };
    print(show(get(o, "b")));
}
{
    const get = (t, k) => __convert_55(t)[k];
    const o = { a: f, b: g };
    print(show(get(o, "b")));
}
{
    const o = { a: f, b: g };
    const k = id("b");
    print(show(__convert_56(o)[k]));
}
{
    const all = (...v) => v;
    const r = all(f, g);
    const i = id(1n);
    print(show(__label_1(r[0], 0)), show(__convert_57(r)[Number(i)]));
}
// Values that already have labels, or get them from a conversion
{
    const c = (t) => { for (const v of __convert_3(t))
        print(show(v)); };
    c([g]);
}
{
    const c = (t) => { for (const v of __convert_58(t))
        print(show(v)); };
    const t = [g, f];
    c(t);
}
{
    const c = (t) => show(__convert_59(t[0]));
    const t = [g];
    print(c(t));
}
{
    const c = (t) => show(__label_1(t.v, 1));
    print(c({ v: g }));
}
{
    const c = (t) => show(__label_1(t, 1));
    const c_10 = (t) => show(__label_1(t, 0));
    print(c(g), c_10(f));
}
{
    const c = (t) => t;
    const c_11 = (t) => __convert_60(t);
    const r = c_11([f, g]);
    print(show(r[0]), show(r[1]));
}
{
    const c = (t) => __convert_58(t);
    const t = [g, f];
    const r = c(t);
    print(show(r[0]), show(r[1]));
}
{
    const t = [f, g];
    const r = __convert_14(t);
    print(show(r[0]), show(r[1]));
}
{
    const c = (y) => [y];
    const c_12 = (y) => __convert_61([y]);
    const r = c_12({ v: g });
    print(show(r[0]?.v));
}
function __convert_1(v) {
    return v.map(__convert_2);
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_2(f) {
    return __label_1(f, 0);
}
function __convert_3(v) {
    return v.map(__convert_4);
}
function __convert_4(f) {
    return __label_1(f, 1);
}
function __convert_5(v) {
    return v.map(__convert_6);
}
function __convert_6(f) {
    return __label_1(f, 0);
}
function __convert_7(v) {
    return v.map(__convert_8);
}
function __convert_8(f) {
    return __label_1(f, 1);
}
function __convert_9(v) {
    return v.map(__convert_10);
}
function __convert_10(f) {
    return __label_1(f, 0);
}
function __convert_11(v) {
    return v.map(__convert_12);
}
function __convert_12(f) {
    return __label_1(f, 1);
}
function __convert_13(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 0) : i === 1 ? __label_1(e, 1) : e);
}
function __convert_14(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 0) : i === 1 ? __label_1(e, 1) : e);
}
function __convert_15(v) {
    return v.map(__convert_16);
}
function __convert_16(f) {
    return __label_1(f, 0);
}
function __convert_17(v) {
    return v.map(__convert_18);
}
function __convert_18(f) {
    return __label_1(f, 1);
}
function __convert_19(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 0) : i === 1 ? __label_1(e, 1) : e);
}
function __convert_20(v) {
    return v.map(__convert_21);
}
function __convert_21(v) {
    return { h: __label_1(v.h, 0) };
}
function __convert_22(v) {
    return v.map(__convert_23);
}
function __convert_23(v) {
    return { h: __label_1(v.h, 1) };
}
function __convert_24(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 0) : e);
}
function __convert_25(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 1) : e);
}
function __convert_26(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 0) : i === 1 ? __label_1(e, 1) : e);
}
function __convert_27(v) {
    return v.map(__convert_28);
}
function __convert_28(f) {
    return __label_1(f, 0);
}
function __convert_29(v) {
    return v.map(__convert_30);
}
function __convert_30(v) {
    return v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
function __convert_31(v) {
    return v.map(__convert_32);
}
function __convert_32(f) {
    return __label_1(f, 0);
}
function __convert_33(v) {
    return v.map(__convert_34);
}
function __convert_34(f) {
    return __label_1(f, 0);
}
function __convert_35(v) {
    return v.map(__convert_36);
}
function __convert_36(f) {
    return __label_1(f, 0);
}
function __convert_37(v) {
    return v.map(__convert_38);
}
function __convert_38(f) {
    return __label_1(f, 1);
}
function __convert_39(v) {
    return Object.fromEntries(Object.entries(v).filter(([k, e]) => e !== void 0).map(([k, e]) => [k, e]));
}
function __convert_40(v) {
    return Object.fromEntries(Object.entries(v).filter(([k, e]) => e !== void 0).map(([k, e]) => [k, e]));
}
function __convert_41(v) {
    return Object.fromEntries(Object.entries(v).filter(([k, e]) => e !== void 0).map(([k, e]) => [k, e]));
}
function __convert_42(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, __label_1(e, 0)]));
}
function __convert_43(v) {
    return v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
function __convert_44(v) {
    return v === void 0 ? v : v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
function __convert_45(v) {
    return Object.fromEntries(Object.entries(v).filter(([k, e]) => e !== void 0).map(([k, e]) => [k, e]));
}
function __convert_46(v) {
    return Object.fromEntries(Object.entries(v).filter(([k, e]) => e !== void 0).map(([k, e]) => [k, e]));
}
function __convert_47(v) {
    return Object.fromEntries(Object.entries(v).filter(([k, e]) => e !== void 0).map(([k, e]) => [k, e]));
}
function __convert_48(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, __label_1(e, 0)]));
}
function __convert_49(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, __label_1(e, 1)]));
}
function __convert_50(v) {
    return { a: __label_1(v.a, 0), b: __label_1(v.b, 1) };
}
function __convert_51(v) {
    return { a: __label_1(v.a, 0), b: __label_1(v.b, 1) };
}
function __convert_52(v) {
    return v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
function __convert_53(v) {
    return typeof v === "function" ? __label_1(v, 0) : v;
}
function __convert_54(v) {
    return { a: __label_1(v.a, 0), b: __label_1(v.b, 1) };
}
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
function __convert_55(v) {
    return { a: __label_1(v.a, 0), b: __label_1(v.b, 1) };
}
function __convert_56(v) {
    return { a: __label_1(v.a, 0), b: __label_1(v.b, 1) };
}
function __convert_57(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 0) : i === 1 ? __label_1(e, 1) : e);
}
function __convert_58(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 1) : i === 1 ? __label_1(e, 0) : e);
}
function __convert_59(v) {
    return typeof v === "function" ? __label_1(v, 1) : v;
}
function __convert_60(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 0) : i === 1 ? __label_1(e, 1) : e);
}
function __convert_61(v) {
    return v.map(__convert_62);
}
function __convert_62(v) {
    return { v: __label_1(v.v, 1) };
}
export {};

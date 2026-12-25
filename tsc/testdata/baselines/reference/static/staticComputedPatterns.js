//// [tests/cases/static/staticComputedPatterns.ts] ////

//// [staticComputedPatterns.ts]
// A pattern with a computed key reads the same value as `v[k]`: one with the type of the entries, also if it finds a known key.
type One = { a: 1; [key: string]: double };
const one: One = { a: 1, b: 2 };
const key: string = "a";

// Default values, nested patterns and all places of a pattern
const byDefault = (v: One, k: string): double => { const { [k]: x = 0.5 } = v; return x; };
console.log(byDefault(one, "a"), byDefault(one, "b"), byDefault(one, "z")); // 1 2 0.5
const nested = (v: { v: One }[], k: string): double | undefined => { const [{ v: { [k]: x } } = { v: one }] = v; return x; };
console.log(nested([{ v: { a: 1 } }], "a"), nested([], "b")); // 1 2
const optional = (v: { v?: One }, k: string): double | undefined => { const { v: { [k]: x } = one } = v; return x; };
console.log(optional({ v: { a: 1 } }, "a"), optional({}, "a")); // 1 1
const parameter = ({ [key]: x }: One): double | undefined => x;
const handler = (v: One | null, k: string): double => match(v, (n: null) => 0.0, ({ [k]: x = 0.0 }: One) => x);
console.log(parameter(one), handler(one, "a")); // 1 1
for (const { [key]: x } of [one]) console.log(x); // 1
const two = (v: One, k: string, l: string) => { const { [k]: x, [l]: y = 0.25 } = v; return [x, y]; };
console.log(two(one, "a", "a"), two(one, "z", "z")); // [ 1, 1 ] [ undefined, 0.25 ]
const fewNames = (v: { a: 1; b: double; c: double }, k: "a" | "b") => { const { [k]: x, c } = v; return [`${x}`, `${c}`]; };
console.log(fewNames({ a: 1, b: 2, c: 3 }, "a")); // [ '1', '3' ]
class C { d: One; constructor(d: One) { this.d = d; } }
const inClass = (c: C, k: string) => { const { d: { [k]: x } } = c; return x; };
console.log(inClass(new C(one), "a")); // 1

// Records in the entries lose the properties that their type doesn't declare.
type Small = { a: { x: 1; y: bigint }; [key: string]: { x: double } };
const small: Small = { a: { x: 1, y: 2 }, b: { x: 3 } };
const whole = (v: Small, k: string): { x: double } | undefined => { const { [k]: r } = v; return r; };
const inner = (v: Small, k: string): double => { const { [k]: { x } = { x: 0.5 } } = v; return x; };
const innerRest = (v: Small, k: string) => { const { [k]: { ...r } = { x: 0.5 } } = v; return r; };
console.log(whole(small, "a"), whole(small, "b"), inner(small, "a"), inner(small, "b"), inner(small, "z"), innerRest(small, "a"));

// Unions, `decimal`, and keys that a template describes
const union = (v: One | { b: string; [key: string]: string }, k: string) => { const { [k]: x } = v; return x; };
console.log(union({ a: 1 }, "a"), union({ b: "x" }, "b")); // 1 x
const exact = (v: { a: 1; b: 2.5; [key: string]: decimal }, k: string) => { const { [k]: x } = v; return x; };
console.log(exact({ a: 1, b: 2.5 }, "a") === 1, exact({ a: 1, b: 2.5 }, "b") === 2.5, exact({ a: 1, b: 2.5 }, "z")); // true true undefined
const template = (v: { a1: 1; b: "s"; [key: `a${string}`]: double }, k: `a${string}`) => { const { [k]: x } = v; return x; };
console.log(template({ a1: 1, b: "s" }, "a1")); // 1

// Generic code, where reads with `[]` convert a known key too
const g1 = <T extends { v: One }>(v: T, k: string) => { const { v: { [k]: x } } = v; return [x, v.v[k]]; };
const g2 = <T extends One>(v: T, k: string) => { const { [k]: x } = v; return [x, v[k]]; };
const g3 = <T extends Small>(v: T, k: string) => { const { [k]: x } = v; return [x, v[k]]; };
const g4 = <T extends { v: Small }>(v: T, k: string) => { const { v: { [k]: { x } = { x: 0.5 } } } = v; return x; };
console.log(g1({ v: one }, "a"), g2(one, "a"), g2(one, "b"), g3(small, "a"), g3(small, "b"), g4({ v: small }, "a"), g4({ v: small }, "z"));
const g5 = <T extends { x: bigint }>(v: { a: T; [key: string]: { x: bigint } }, k: string) => { const { [k]: x } = v; return [x, v[k]]; };
const g6 = <T>(v: { a: 1; [key: string]: T | double }, k: string) => { const { [k]: x } = v; return x; };
console.log(g5({ a: { x: 1, y: 2 } }, "a"), g6<string>({ a: 1, b: "b" }, "a"), g6<string>({ a: 1, b: "b" }, "b")); // … 1 b

// Functions get the labels that their variable needs.
type S = () => string;
type B = () => bigint;
const show = (f: S | B | undefined): string => match(f, (g: S) => "S " + g(), (g: B) => `B ${g()}`, (u: undefined) => "none");
type Functions = { b: B; [key: string]: S | B };
const functions: Functions = { b: () => 1, s: () => "s", c: () => 2 };
const label = (v: Functions, k: string) => { const { [k]: f } = v; return show(f); };
const labelByDefault = (v: Functions, k: string) => { const { [k]: f = (): string => "default" } = v; return show(f); };
for (const k of ["b", "s", "c", "z"]) console.log(label(functions, k), labelByDefault(functions, k), show(functions[k]));
type InRecord = { b: { f: B; x: 1 }; [key: string]: { f: S | B } };
const inRecord: InRecord = { b: { f: () => 1, x: 1 }, s: { f: () => "s" } };
const labelInside = (v: InRecord, k: string) => { const { [k]: r } = v; return show(r?.f); };
const labelNested = (v: InRecord, k: string) => { const { [k]: { f } = { f: (): string => "default" } } = v; return show(f); };
for (const k of ["b", "s", "z"]) console.log(labelInside(inRecord, k), labelNested(inRecord, k));
// `t` tells the members apart, so their functions have no labels until a variable needs them.
type Tagged = { t: "a"; [key: string]: "a" | B } | { t: "b"; [key: string]: "b" | S };
const tagged = (v: Tagged, k: string): string => { const { [k]: f } = v; return match(f, (g: B) => "bigint", (g: S) => "string", o => "other"); };
console.log(tagged({ t: "a", f: () => 1 }, "f"), tagged({ t: "b", f: () => "s" }, "f"), tagged({ t: "b" }, "t")); // bigint string other
const ofRecord = (v: { a: B; b: S; c: bigint }, k: "a" | "b") => { const { [k]: x, c } = v; return show(x); };
console.log(ofRecord({ a: () => 1, b: () => "b", c: 1 }, "a"), ofRecord({ a: () => 1, b: () => "b", c: 1 }, "b")); // B 1 S b
const inVersion = <T>(v: { t: { v: T }; [key: string]: { v: T | S } }, k: string, d: { v: T | S }): T | S => { const { [k]: x = d } = v; return x.v; };
const forVersion: { t: { v: B }; [key: string]: { v: B | S } } = { t: { v: () => 5 }, s: { v: () => "s" } };
for (const k of ["t", "s", "z"]) console.log(show(inVersion<B>(forVersion, k, { v: () => 6 }))); // B 5, S s, B 6


//// [staticComputedPatterns.js]
import { console as __console, equal as __equal, toDecimal as __toDecimal } from "./ts-static-runtime.mjs";
import { C as __C } from "./staticComputedPatterns.classes.mjs";
const one = { a: 1n, b: 2 };
const key = "a";
// Default values, nested patterns and all places of a pattern
const byDefault = (v, k) => { const { [k]: x = 0.5 } = __convert_1(v); return x; };
console.log(byDefault(one, "a"), byDefault(one, "b"), byDefault(one, "z")); // 1 2 0.5
const nested = (v, k) => { const [{ v: { [k]: x } } = __convert_2({ v: one })] = __convert_4(v); return x; };
console.log(nested([{ v: { a: 1n } }], "a"), nested([], "b")); // 1 2
const optional = (v, k) => { const { v: { [k]: x } = __convert_7(one) } = __convert_8(v); return x; };
console.log(optional({ v: { a: 1n } }, "a"), optional({}, "a")); // 1 1
const parameter = (p_1) => {
    const { [key]: x } = __convert_10(p_1);
    return x;
};
const handler = (v, k) => v === null ? ((n) => 0.0)(v) : ((p_2) => {
    const { [k]: x = 0.0 } = __convert_11(p_2);
    return x;
})(v);
console.log(parameter(one), handler(one, "a")); // 1 1
for (const { [key]: x } of __convert_12([one]))
    console.log(x); // 1
const two = (v, k, l) => { const { [k]: x, [l]: y = 0.25 } = __convert_14(v); return [x, y]; };
console.log(two(one, "a", "a"), two(one, "z", "z")); // [ 1, 1 ] [ undefined, 0.25 ]
const fewNames = (v, k) => { const { [k]: x, c } = v; return [`${x}`, `${c}`]; };
console.log(fewNames({ a: 1n, b: 2, c: 3 }, "a")); // [ '1', '3' ]
class C extends __C {
    d;
    constructor(d) { super(); this.d = d; }
}
const inClass = (c, k) => { const { d: { [k]: x } } = __convert_15(c); return x; };
console.log(inClass(new C(one), "a")); // 1
const small = { a: { x: 1n, y: 2n }, b: { x: 3 } };
const whole = (v, k) => { const { [k]: r } = __convert_17(v); return r; };
const inner = (v, k) => { const { [k]: { x } = { x: 0.5 } } = __convert_19(v); return x; };
const innerRest = (v, k) => { const { [k]: { ...r } = { x: 0.5 } } = __convert_20(v); return r; };
console.log(whole(small, "a"), whole(small, "b"), inner(small, "a"), inner(small, "b"), inner(small, "z"), innerRest(small, "a"));
// Unions, `decimal`, and keys that a template describes
const union = (v, k) => { const { [k]: x } = __convert_21(v); return x; };
__console.log(union({ a: 1n }, "a"), union({ b: "x" }, "b")); // 1 x
const exact = (v, k) => { const { [k]: x } = __convert_24(v); return x; };
console.log(__equal(exact({ a: 1n, b: 2.5 }, "a"), __toDecimal(1n)), __equal(exact({ a: 1n, b: 2.5 }, "b"), __toDecimal(2.5)), exact({ a: 1n, b: 2.5 }, "z")); // true true undefined
const template = (v, k) => { const { [k]: x } = __convert_25(v); return x; };
console.log(template({ a1: 1n, b: "s" }, "a1")); // 1
// Generic code, where reads with `[]` convert a known key too
const g1 = (v, k) => { const { v: { [k]: x } } = __convert_26(v); return [x, __convert_28(__get_1(v.v, k))]; };
const g2 = (v, k) => { const { [k]: x } = __convert_29(v); return [x, __convert_28(__get_1(v, k))]; };
const g3 = (v, k) => { const { [k]: x } = __convert_30(v); return [__convert_32(x), __convert_34(__get_1(v, k))]; };
const g4 = (v, k) => { const { v: { [k]: { x } = { x: 0.5 } } } = __convert_35(v); return x; };
console.log(g1({ v: one }, "a"), g2(one, "a"), g2(one, "b"), g3(small, "a"), g3(small, "b"), g4({ v: small }, "a"), g4({ v: small }, "z"));
const g5 = (v, k) => { const { [k]: x } = __convert_37(v); return [x, __convert_39(__get_1(v, k))]; };
const g6 = (v, k) => { const { [k]: x } = __convert_41(v); return x; };
console.log(g5({ a: { x: 1n, y: 2n } }, "a"), g6({ a: 1n, b: "b" }, "a"), g6({ a: 1n, b: "b" }, "b")); // … 1 b
const show = (f) => typeof f === "function" && f.label === 0 ? ((g) => "S " + g())(f) : typeof f === "function" ? ((g) => `B ${g()}`)(f) : ((u) => "none")(f);
const functions = __convert_42({ b: () => 1n, s: () => "s", c: () => 2n });
const label = (v, k) => { const { [k]: f } = __convert_43(v); return show(f); };
const labelByDefault = (v, k) => { const { [k]: f = __label_1(() => "default", 0) } = __convert_44(v); return show(f); };
for (const k of ["b", "s", "c", "z"])
    __console.log(label(functions, k), labelByDefault(functions, k), show(__convert_47(__get_1(__convert_45(functions), k))));
const inRecord = __convert_48({ b: { f: () => 1n, x: 1n }, s: { f: () => "s" } });
const labelInside = (v, k) => { const { [k]: r } = __convert_50(v); return show(r?.f); };
const labelNested = (v, k) => { const { [k]: { f } = __convert_52({ f: () => "default" }) } = __convert_53(v); return show(f); };
for (const k of ["b", "s", "z"])
    __console.log(labelInside(inRecord, k), labelNested(inRecord, k));
const tagged = (v, k) => { const { [k]: f } = __convert_54(v); return typeof f === "function" && f.label === 0 ? ((g) => "bigint")(f) : typeof f === "function" ? ((g) => "string")(f) : (o => "other")(f); };
__console.log(tagged({ t: "a", f: () => 1n }, "f"), tagged({ t: "b", f: () => "s" }, "f"), tagged({ t: "b" }, "t")); // bigint string other
const ofRecord = (v, k) => { const { [k]: x, c } = __convert_59(v); return show(__convert_60(x)); };
__console.log(ofRecord({ a: () => 1n, b: () => "b", c: 1n }, "a"), ofRecord({ a: () => 1n, b: () => "b", c: 1n }, "b")); // B 1 S b
const inVersion = (v, k, d) => { const { [k]: x = d } = __convert_61(v); return x.v; };
const inVersion_1 = (v, k, d) => { const { [k]: x = d } = __convert_62(v); return x.v; };
const forVersion = __convert_64({ t: { v: () => 5n }, s: { v: () => "s" } });
for (const k of ["t", "s", "z"])
    console.log(show(__convert_60(inVersion_1(forVersion, k, __convert_66({ v: () => 6n }))))); // B 5, S s, B 6
function __convert_1(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? Number(e) : e])) };
}
function __convert_2(v) {
    return { v: __convert_3(v.v) };
}
function __convert_3(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? Number(e) : e])) };
}
function __convert_4(v) {
    return v.map((e, i) => i === 0 ? __convert_5(e) : e);
}
function __convert_5(v) {
    return { v: __convert_6(v.v) };
}
function __convert_6(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? Number(e) : e])) };
}
function __convert_7(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? Number(e) : e])) };
}
function __convert_8(v) {
    return { ...(Object.hasOwn(v, "v") && { v: __convert_9(v.v) }) };
}
function __convert_9(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? Number(e) : e])) };
}
function __convert_10(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? Number(e) : e])) };
}
function __convert_11(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? Number(e) : e])) };
}
function __convert_12(v) {
    return v.map(__convert_13);
}
function __convert_13(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? Number(e) : e])) };
}
function __convert_14(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? Number(e) : e])) };
}
function __convert_15(v) {
    return { ...v, d: __convert_16(v.d) };
}
function __convert_16(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? Number(e) : e])) };
}
function __convert_17(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? __convert_18(e) : e])) };
}
function __convert_18(v) {
    return { x: Number(v.x) };
}
function __convert_19(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? __convert_18(e) : e])) };
}
function __convert_20(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? __convert_18(e) : e])) };
}
function __convert_21(v) {
    return (!Object.hasOwn(v, "b") || typeof v.b === "number") && Object.hasOwn(v, "a") && typeof v.a === "bigint" && Object.entries(v).every(([k, e]) => k === "b" || k === "a" || typeof e === "number") ? __convert_23(v) : __convert_22(v);
}
function __convert_22(v) {
    return { __proto__: null, ...v };
}
function __convert_23(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? Number(e) : e])) };
}
function __convert_24(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? __toDecimal(e) : k === "b" ? __toDecimal(e) : e])) };
}
function __convert_25(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a1" ? Number(e) : e])) };
}
function __convert_26(v) {
    return { v: __convert_27(v.v) };
}
function __convert_27(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? Number(e) : e])) };
}
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
function __convert_28(v) {
    return typeof v === "bigint" || typeof v === "number" ? Number(v) : v;
}
function __convert_29(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? Number(e) : e])) };
}
function __convert_30(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? __convert_31(e) : e])) };
}
function __convert_31(v) {
    return { x: Number(v.x) };
}
function __convert_32(v) {
    return typeof v === "object" ? __convert_33(v) : v;
}
function __convert_33(v) {
    return { x: v.x };
}
function __convert_34(v) {
    return typeof v === "object" ? __convert_31(v) : v;
}
function __convert_35(v) {
    return { v: __convert_36(v.v) };
}
function __convert_36(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? __convert_31(e) : e])) };
}
function __convert_37(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? __convert_38(e) : e])) };
}
function __convert_38(v) {
    return { x: v.x };
}
function __convert_39(v) {
    return typeof v === "object" ? __convert_40(v) : v;
}
function __convert_40(v) {
    return { x: v.x };
}
function __convert_41(v) {
    return { __proto__: null, ...v };
}
function __convert_42(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "s" ? __label_1(e, 0) : k === "c" ? __label_1(e, 1) : e]));
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_43(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "b" ? __label_1(e, 1) : e])) };
}
function __convert_44(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "b" ? __label_1(e, 1) : e])) };
}
function __convert_45(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "b" ? __label_1(e, 0) : __convert_46(e)]));
}
function __convert_46(v) {
    return v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
function __convert_47(v) {
    return v === void 0 ? v : v.label === 1 ? __label_1(v, 0) : __label_1(v, 1);
}
function __convert_48(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "s" ? __convert_49(e) : e]));
}
function __convert_49(v) {
    return { f: __label_1(v.f, 0) };
}
function __convert_50(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "b" ? __convert_51(e) : e])) };
}
function __convert_51(v) {
    return { f: __label_1(v.f, 1) };
}
function __convert_52(v) {
    return { f: __label_1(v.f, 0) };
}
function __convert_53(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "b" ? __convert_51(e) : e])) };
}
function __convert_54(v) {
    return v.t === "a" ? __convert_57(v) : __convert_55(v);
}
function __convert_55(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "t" ? e : __convert_56(e)])) };
}
function __convert_56(v) {
    return typeof v === "function" ? __label_1(v, 1) : v;
}
function __convert_57(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "t" ? e : __convert_58(e)])) };
}
function __convert_58(v) {
    return typeof v === "function" ? __label_1(v, 0) : v;
}
function __convert_59(v) {
    return { a: __label_1(v.a, 0), b: __label_1(v.b, 1), c: v.c };
}
function __convert_60(v) {
    return v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
function __convert_61(v) {
    return { __proto__: null, ...v };
}
function __convert_62(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "t" ? __convert_63(e) : e])) };
}
function __convert_63(v) {
    return { v: __label_1(v.v, 0) };
}
function __convert_64(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "s" ? __convert_65(e) : e]));
}
function __convert_65(v) {
    return { v: __label_1(v.v, 1) };
}
function __convert_66(v) {
    return { v: __label_1(v.v, 0) };
}
//// [staticComputedPatterns.classes.mjs]
import { Class as __Class } from "./ts-static-runtime.mjs";
export class C extends __Class {}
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

//// [tests/cases/static/staticUnionOverlaps.ts] ////

//// [staticUnionOverlaps.ts]
// A value that belongs to several members of the source belongs to the first one. Tuples and dictionaries are told
// apart like records, by their contents.

type D<T> = { [key: string]: T };
type X = { n: double };
type XY = { n: 1 };
type XZ = { n: 2; z: string };
const xy: XY = { n: 1 }; // Shows as `1` if it becomes an X, and as `1n` otherwise
const xz: XZ = { n: 2, z: "s" };

// Tuples of different lengths.
const longer = (v: ["a"] | ["a", XY]): ["a"] | ["a", X] => v;
const optional = (v: [XY, (string | undefined)?] | [XY, double]): [X, double] | [XY, (string | undefined)?] => v;
const optionalLast = (v: [1.0, XY] | [1.0, (XY | undefined)?, XY?]): [1.0, X] | [1.0, (XY | undefined)?, XY?] => v;
const rest = (v: [XY, ...XY[]] | []): [X, ...X[]] | [] => v;
const restOrNot = (v: [XY, XY] | [XY, ...XY[]]): [X, X] | [XY, ...XY[]] => v;
console.log(longer(["a"]), longer(["a", xy]));
console.log(optional([xy]), optional([xy, "s"]), optional([xy, undefined]), optional([xy, 1.0]));
console.log(optionalLast([1.0]), optionalLast([1.0, xy]), optionalLast([1.0, undefined, xy]), optionalLast([1.0, xy, xy]));
console.log(rest([]), rest([xy]), rest([xy, xy]));
console.log(restOrNot([xy]), restOrNot([xy, xy]), restOrNot([xy, xy, xy]));

// Elements that differ only for some values.
type Left = { x: double };
type Both = { x: double; y: string };
type Maybe = { x: double; y?: string };
const both: Both = { x: 1.0, y: "s" };
const left: Left = { x: 1.0 };
const elements = (v: [Maybe, 1.0] | [{ y: string; x?: double }, double]): [Left, 1.0] | [{ y: string }, double] => v;
console.log(elements([both, 1.0]), elements([both, 2.0]), elements([left, 1.0]), elements([{ y: "s" }, 1.0]));
const restElements = (v: [1.0, ...Maybe[]] | [double, ...{ y: string; x?: double }[]]): [1.0, ...Left[]] | [double, ...{ y: string }[]] => v;
console.log(restElements([1.0]), restElements([1.0, both, left]), restElements([1.0, both, { y: "s" }]), restElements([2.0, both]));

// Tuples and arrays.
const tupleFirst = (v: [XY, XY] | XY[]): [X, X] | XY[] => v;
const arrayFirst = (v: Maybe[] | [{ y: string }, Both]): Left[] | [{ y: string }, Both] => v;
console.log(tupleFirst([xy]), tupleFirst([xy, xy]), arrayFirst([]), arrayFirst([both, left]), arrayFirst([{ y: "s" }, both]));
const shorter = (v: (1.0 | Both)[] | [1.0, XZ]): (1.0 | { y: string })[] | [1.0, XZ] => v;
console.log(shorter([both]), shorter([1.0, both]), shorter([1.0, xz]));
// The first member takes every value of the second one.
const never = (v: D<string | undefined>[] | [{ q?: string; r?: string }?]): [{ q?: string }?] | D<string | undefined>[] => v;
const neverInside = (v: (D<string | undefined>[] | [{ q?: string; r?: string }?])[]): ([{ q?: string }?] | D<string | undefined>[])[] => v;
console.log(never([{ q: "s", r: "s" }]), neverInside([[{ q: "s", r: "s" }]]));

// The parts of a tuple with a union of literals.
const parts = (v: ["a" | "b", XY]): ["a", X] | ["b", XY] => v;
const nestedParts = (v: { p: ["a" | "b", XY]; n: 1.0 }): { p: ["a", X] | ["b", XY] } => v;
console.log(parts(["a", xy]), parts(["b", xy]), nestedParts({ p: ["b", xy], n: 1.0 }));

// Dictionaries.
const values = (v: D<Maybe> | D<{ y: string; x?: double }>): D<Left> | D<{ y: string }> => v;
console.log(values({}), values({ a: both, b: left }), values({ a: both, b: { y: "s" } }));

// Dictionaries and records.
const dictionaryFirst = (v: D<XY> | { a: XY | XZ; b?: 1.0 }): D<X> | { a: XY | XZ; b?: 1.0 } => v;
const recordFirst = (v: { a: XY; b?: XY } | D<XY>): { a: X; b?: X } | D<XY> => v;
const optionalFirst = (v: { a: 1.0; b?: XY } | D<XY | 1.0>): { a: 1.0; b?: X } | D<XY | 1.0> => v;
console.log(dictionaryFirst({ a: xy }), dictionaryFirst({ a: xz }), dictionaryFirst({ a: xy, b: 1.0 }), dictionaryFirst({ c: xy }));
const more: D<XY> = { a: xy, c: xy };
const moreValues: D<XY | 1.0> = { a: 1.0, b: xy, c: 1.0 };
console.log(recordFirst({ a: xy }), recordFirst({ a: xy, b: xy }), recordFirst(more), recordFirst({ b: xy }));
console.log(optionalFirst({ a: 1.0 }), optionalFirst({ a: 1.0, b: xy }), optionalFirst({ a: 1.0, b: 1.0 }), optionalFirst({ b: xy }), optionalFirst(moreValues));

// Dictionaries that also declare properties.
type With<K, T> = { kind: K; [key: string]: K | T };
const declared = (v: With<"a", XY> | With<"a" | "b", XY | XZ>): With<"a", X | "a"> | With<"a" | "b", XY | XZ> => v;
const declaredFirst = (v: { kind: "a"; p: XY } | With<"a", XY>): { kind: "a"; p: X } | With<"a", XY> => v;
console.log(declared({ kind: "a", p: xy }), declared({ kind: "b", p: xy }), declared({ kind: "a", p: xz }));
const moreDeclared: With<"a", XY> = { kind: "a", p: xy, q: xy };
console.log(declaredFirst({ kind: "a", p: xy }), declaredFirst(moreDeclared), declaredFirst({ kind: "a" }));

// Inside other values, where a member can lack the tested property.
const inside = (v: { p: D<XY> } | { p: D<XY | 1.0>; n: 1.0 } | { n: 1.0; q: [XY] } | { n: 1.0; q: [XY, XY] }): { p: D<X> } | { n: 1.0; q: [X] } | { n: 1.0 } => v;
console.log(inside({ p: { a: xy } }), inside({ p: { a: 1.0 }, n: 1.0 }), inside({ n: 1.0, q: [xy] }), inside({ n: 1.0, q: [xy, xy] }));

export {};


//// [staticUnionOverlaps.js]
// A value that belongs to several members of the source belongs to the first one. Tuples and dictionaries are told
// apart like records, by their contents.
const xy = { n: 1n }; // Shows as `1` if it becomes an X, and as `1n` otherwise
const xz = { n: 2n, z: "s" };
// Tuples of different lengths.
const longer = (v) => __convert_1(v);
const optional = (v) => __convert_4(v);
const optionalLast = (v) => __convert_6(v);
const rest = (v) => __convert_8(v);
const restOrNot = (v) => __convert_10(v);
console.log(longer(["a"]), longer(["a", xy]));
console.log(optional([xy]), optional([xy, "s"]), optional([xy, undefined]), optional([xy, 1.0]));
console.log(optionalLast([1.0]), optionalLast([1.0, xy]), optionalLast([1.0, undefined, xy]), optionalLast([1.0, xy, xy]));
console.log(rest([]), rest([xy]), rest([xy, xy]));
console.log(restOrNot([xy]), restOrNot([xy, xy]), restOrNot([xy, xy, xy]));
const both = { x: 1.0, y: "s" };
const left = { x: 1.0 };
const elements = (v) => __convert_12(v);
console.log(elements([both, 1.0]), elements([both, 2.0]), elements([left, 1.0]), elements([{ y: "s" }, 1.0]));
const restElements = (v) => __convert_17(v);
console.log(restElements([1.0]), restElements([1.0, both, left]), restElements([1.0, both, { y: "s" }]), restElements([2.0, both]));
// Tuples and arrays.
const tupleFirst = (v) => __convert_21(v);
const arrayFirst = (v) => __convert_22(v);
console.log(tupleFirst([xy]), tupleFirst([xy, xy]), arrayFirst([]), arrayFirst([both, left]), arrayFirst([{ y: "s" }, both]));
const shorter = (v) => __convert_24(v);
console.log(shorter([both]), shorter([1.0, both]), shorter([1.0, xz]));
// The first member takes every value of the second one.
const never = (v) => v;
const neverInside = (v) => v;
console.log(never([{ q: "s", r: "s" }]), neverInside([[{ q: "s", r: "s" }]]));
// The parts of a tuple with a union of literals.
const parts = (v) => __convert_28(v);
const nestedParts = (v) => __convert_30(v);
console.log(parts(["a", xy]), parts(["b", xy]), nestedParts({ p: ["b", xy], n: 1.0 }));
// Dictionaries.
const values = (v) => __convert_31(v);
console.log(values({}), values({ a: both, b: left }), values({ a: both, b: { y: "s" } }));
// Dictionaries and records.
const dictionaryFirst = (v) => __convert_35(v);
const recordFirst = (v) => __convert_37(v);
const optionalFirst = (v) => __convert_39(v);
console.log(dictionaryFirst({ a: xy }), dictionaryFirst({ a: xz }), dictionaryFirst({ a: xy, b: 1.0 }), dictionaryFirst({ c: xy }));
const more = { a: xy, c: xy };
const moreValues = { a: 1.0, b: xy, c: 1.0 };
console.log(recordFirst({ a: xy }), recordFirst({ a: xy, b: xy }), recordFirst(more), recordFirst({ b: xy }));
console.log(optionalFirst({ a: 1.0 }), optionalFirst({ a: 1.0, b: xy }), optionalFirst({ a: 1.0, b: 1.0 }), optionalFirst({ b: xy }), optionalFirst(moreValues));
const declared = (v) => __convert_41(v);
const declaredFirst = (v) => __convert_44(v);
console.log(declared({ kind: "a", p: xy }), declared({ kind: "b", p: xy }), declared({ kind: "a", p: xz }));
const moreDeclared = { kind: "a", p: xy, q: xy };
console.log(declaredFirst({ kind: "a", p: xy }), declaredFirst(moreDeclared), declaredFirst({ kind: "a" }));
// Inside other values, where a member can lack the tested property.
const inside = (v) => __convert_46(v);
console.log(inside({ p: { a: xy } }), inside({ p: { a: 1.0 }, n: 1.0 }), inside({ n: 1.0, q: [xy] }), inside({ n: 1.0, q: [xy, xy] }));
function __convert_1(v) {
    return v.length > 1 ? __convert_2(v) : v;
}
function __convert_2(v) {
    return v.map((e, i) => i === 1 ? __convert_3(e) : e);
}
function __convert_3(v) {
    return { n: Number(v.n) };
}
function __convert_4(v) {
    return v.length <= 1 || (v["1"] === void 0 || typeof v["1"] === "string") ? v : __convert_5(v);
}
function __convert_5(v) {
    return v.map((e, i) => i === 0 ? __convert_3(e) : e);
}
function __convert_6(v) {
    return v.length > 1 && v.length <= 2 && typeof v["1"] === "object" ? __convert_7(v) : v;
}
function __convert_7(v) {
    return v.map((e, i) => i === 1 ? __convert_3(e) : e);
}
function __convert_8(v) {
    return v.length > 0 ? __convert_9(v) : v;
}
function __convert_9(v) {
    return v.map(__convert_3);
}
function __convert_10(v) {
    return v.length > 1 && v.length <= 2 ? __convert_11(v) : v;
}
function __convert_11(v) {
    return v.map((e, i) => i === 0 ? __convert_3(e) : i === 1 ? __convert_3(e) : e);
}
function __convert_12(v) {
    return Object.hasOwn(v["0"] ?? {}, "x") && v["1"] === 1 ? __convert_15(v) : __convert_13(v);
}
function __convert_13(v) {
    return v.map((e, i) => i === 0 ? __convert_14(e) : e);
}
function __convert_14(v) {
    return { y: v.y };
}
function __convert_15(v) {
    return v.map((e, i) => i === 0 ? __convert_16(e) : e);
}
function __convert_16(v) {
    return { x: v.x };
}
function __convert_17(v) {
    return v["0"] === 1 && v.slice(1).every(e => Object.hasOwn(e ?? {}, "x")) ? __convert_20(v) : __convert_18(v);
}
function __convert_18(v) {
    return v.map((e, i) => i === 0 ? e : __convert_19(e));
}
function __convert_19(v) {
    return { y: v.y };
}
function __convert_20(v) {
    return v.map((e, i) => i === 0 ? e : __convert_16(e));
}
function __convert_21(v) {
    return v.length > 1 && v.length <= 2 ? __convert_11(v) : v;
}
function __convert_22(v) {
    return v.length <= 0 || Object.hasOwn(v["0"] ?? {}, "x") ? __convert_23(v) : v;
}
function __convert_23(v) {
    return v.map(__convert_16);
}
function __convert_24(v) {
    return v.length <= 1 || (typeof v["1"] === "number" || Object.hasOwn(v["1"] ?? {}, "x")) ? __convert_25(v) : v;
}
function __convert_25(v) {
    return v.map(__convert_26);
}
function __convert_26(v) {
    return typeof v === "object" ? __convert_27(v) : v;
}
function __convert_27(v) {
    return { y: v.y };
}
function __convert_28(v) {
    return v["0"] === "a" ? __convert_29(v) : v;
}
function __convert_29(v) {
    return v.map((e, i) => i === 1 ? __convert_3(e) : e);
}
function __convert_30(v) {
    return { p: __convert_28(v.p) };
}
function __convert_31(v) {
    return Object.entries(v).every(([k, e]) => Object.hasOwn(e ?? {}, "x")) ? __convert_34(v) : __convert_32(v);
}
function __convert_32(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, __convert_33(e)]));
}
function __convert_33(v) {
    return { y: v.y };
}
function __convert_34(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, __convert_16(e)]));
}
function __convert_35(v) {
    return (!Object.hasOwn(v, "a") || v.a?.n === 1n) && (!Object.hasOwn(v, "b") || typeof v.b === "object") ? __convert_36(v) : v;
}
function __convert_36(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, __convert_3(e)]));
}
function __convert_37(v) {
    return Object.hasOwn(v, "a") && Object.keys(v).every(k => k === "a" || k === "b") ? __convert_38(v) : v;
}
function __convert_38(v) {
    return { a: __convert_3(v.a), ...(Object.hasOwn(v, "b") && { b: __convert_3(v.b) }) };
}
function __convert_39(v) {
    return Object.hasOwn(v, "a") && typeof v.a === "number" && (!Object.hasOwn(v, "b") || typeof v.b === "object") && Object.keys(v).every(k => k === "a" || k === "b") ? __convert_40(v) : v;
}
function __convert_40(v) {
    return { a: v.a, ...(Object.hasOwn(v, "b") && { b: __convert_3(v.b) }) };
}
function __convert_41(v) {
    return v.kind === "a" && Object.entries(v).every(([k, e]) => k === "kind" || ((e === "a" || typeof e === "object") && (typeof e === "string" || e?.n === 1n))) ? __convert_42(v) : v;
}
function __convert_42(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "kind" ? e : __convert_43(e)]));
}
function __convert_43(v) {
    return typeof v === "object" ? __convert_3(v) : v;
}
function __convert_44(v) {
    return Object.hasOwn(v, "p") && typeof v.p === "object" && Object.keys(v).every(k => k === "kind" || k === "p") ? __convert_45(v) : v;
}
function __convert_45(v) {
    return { kind: v.kind, p: __convert_3(v.p) };
}
function __convert_46(v) {
    return !Object.hasOwn(v, "n") && Object.hasOwn(v, "p") ? __convert_50(v) : Object.hasOwn(v, "p") || v.q?.length > 1 ? __convert_49(v) : __convert_47(v);
}
function __convert_47(v) {
    return { n: v.n, q: __convert_48(v.q) };
}
function __convert_48(v) {
    return v.map((e, i) => i === 0 ? __convert_3(e) : e);
}
function __convert_49(v) {
    return { n: v.n };
}
function __convert_50(v) {
    return { p: __convert_36(v.p) };
}
export {};

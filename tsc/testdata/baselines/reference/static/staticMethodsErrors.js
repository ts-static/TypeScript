//// [tests/cases/static/staticMethodsErrors.ts] ////

//// [staticMethodsErrors.ts]
// Patterns that need a value both as it is and for its methods, and other reads that aren't supported.


export {};

const r = { name: "abc" };
const { name, name: { toUpperCase } } = r;
const { "0": { toUpperCase: ofCharacter } = "none" } = "abc";
const { toUpperCase: ofString, ...rest } = "abc";

const length = (key: "length" | "toUpperCase") => "abc"[key];
const generic = <K extends "length" | "toUpperCase">(key: K) => "abc"[key];

const labels = <T extends string | { toUpperCase: () => bigint; }>(v: T): (() => string) | (() => bigint) => v.toUpperCase;


//// [staticMethodsErrors.js]
// Patterns that need a value both as it is and for its methods, and other reads that aren't supported.
const r = { name: "abc" };
const { name, name: { toUpperCase } } = r;
const { "0": { toUpperCase: ofCharacter } = __convert_1("none") } = "abc";
const { toUpperCase: ofString, ...rest } = __convert_2("abc");
const length = (key) => __bind_1("abc", key);
const generic = (key) => __bind_1("abc", key);
const labels = (v) => __label_1(v.toUpperCase, 1);
function __convert_1(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __bind_1(v, name) {
    const f = v?.[name];
    return f === void 0 || Object.hasOwn(v, name) ? f : f.bind(v);
}
function __convert_2(v) {
    return { ...v, toUpperCase: __bind_1(v, "toUpperCase") };
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
export {};

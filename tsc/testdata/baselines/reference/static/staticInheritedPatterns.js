//// [tests/cases/static/staticInheritedPatterns.ts] ////

//// [staticInheritedPatterns.ts]
// A pattern gives `undefined` or the default value for a property that is missing, also if JavaScript objects inherit one.

type Dictionary = { [key: string]: string; };

const d: Dictionary = { a: "1" };
const { constructor, a, ["toString"]: s } = d;
console.log(constructor, a, s);
const { constructor: c1, ...others } = d;
console.log(c1, others, others["toString"]);
const { valueOf: v1 = "default" } = d;
console.log(v1);

const k = (name: string): string => name;
const { [k("constructor")]: c2 = "default", [k("a")]: a2 } = d;
console.log(c2, a2);
const dictionaries: { [key: string]: Dictionary; } = { a: { b: "b" } };
const none: Dictionary = {};
const { [k("a")]: { constructor: c5 = "default" } = none, [k("b")]: { toString: s5 } = none } = dictionaries;
console.log(c5, s5);
const { [k("a")]: { toUpperCase } = "none" } = { ...d, a: "abc" };
console.log(toUpperCase());

type Optional = { name: string; toString?: () => string; in?: { constructor?: string; }; };
const r: Optional = { name: "r" };
const { toString: t1, name } = r;
console.log(t1, name);
const { in: { constructor: c3 = "inner" } = {}, ...rest } = r;
console.log(c3, rest);

// Parameters
const parameter = ({ constructor = "default" }: { constructor?: string; }): string => constructor;
console.log(parameter({}), parameter({ constructor: "c" }));
const withDefault = ({ constructor = "default" }: { constructor?: string; } = {}): string => constructor;
console.log(withDefault(), withDefault({ constructor: "c" }));

// Within arrays, records and dictionaries
const xs: Optional[] = [r, { name: "s", toString: () => "s" }];
for (const { toString: f, name: n } of xs) console.log(f?.(), n);
const [{ toString: t2 } = r, ...[{ toString: t3 } = r]] = xs;
console.log(t2, t3?.());
const outer: { [key: string]: Optional; } = { r };
const { r: { toString: t4 } = r, constructor: { name: n2 } = r } = outer;
console.log(t4, n2);

// Unions
const union = (v: { kind: "a"; constructor: string; } | { kind: "b"; constructor?: string; other: string; }): string | undefined => {
    const { kind, constructor } = v;
    return constructor;
};
console.log(union({ kind: "a", constructor: "c" }), union({ kind: "b", other: "o" }));

// Patterns that can't miss a property stay as they are.
const { constructor: c4 } = { constructor: "c" };
const { other } = d;
console.log(c4, other);

// Functions in the value get the labels of the variable, too.
type Function1 = (() => string) | (() => bigint);
const functions: { toString?: () => string; valueOf: () => bigint; } = { valueOf: () => 1 };
const { toString: f1, valueOf: f2 }: { toString?: Function1; valueOf?: Function1; } = functions;
console.log(f1, f2?.());

export {};


//// [staticInheritedPatterns.js]
// A pattern gives `undefined` or the default value for a property that is missing, also if JavaScript objects inherit one.
const d = { a: "1" };
const { constructor, a, ["toString"]: s } = __convert_1(d);
console.log(constructor, a, s);
const { constructor: c1, ...others } = __convert_2(d);
console.log(c1, others, __get_1(others, "toString"));
const { valueOf: v1 = "default" } = __convert_3(d);
console.log(v1);
const k = (name) => name;
const { [k("constructor")]: c2 = "default", [k("a")]: a2 } = __convert_4(d);
console.log(c2, a2);
const dictionaries = { a: { b: "b" } };
const none = {};
const { [k("a")]: { constructor: c5 = "default" } = __convert_5(none), [k("b")]: { toString: s5 } = __convert_6(none) } = __convert_7(dictionaries);
console.log(c5, s5);
const { [k("a")]: { toUpperCase } = __convert_9("none") } = __convert_10({ ...d, a: "abc" });
console.log(toUpperCase());
const r = { name: "r" };
const { toString: t1, name } = __convert_12(r);
console.log(t1, name);
const { in: { constructor: c3 = "inner" } = __convert_13({}), ...rest } = __convert_14(r);
console.log(c3, rest);
// Parameters
const parameter = (p_1) => {
    const { constructor = "default" } = __convert_16(p_1);
    return constructor;
};
console.log(parameter({}), parameter({ constructor: "c" }));
const withDefault = (p_2) => {
    const { constructor = "default" } = __convert_17(p_2 === void 0 ? {} : p_2);
    return constructor;
};
console.log(withDefault(), withDefault({ constructor: "c" }));
// Within arrays, records and dictionaries
const xs = [r, { name: "s", toString: () => "s" }];
for (const { toString: f, name: n } of __convert_18(xs))
    console.log(f?.(), n);
const [{ toString: t2 } = __convert_20(r), ...[{ toString: t3 } = __convert_21(r)]] = __convert_22(xs);
console.log(t2, t3?.());
const outer = { r };
const { r: { toString: t4 } = __convert_25(r), constructor: { name: n2 } = r } = __convert_26(outer);
console.log(t4, n2);
// Unions
const union = (v) => {
    const { kind, constructor } = __convert_28(v);
    return constructor;
};
console.log(union({ kind: "a", constructor: "c" }), union({ kind: "b", other: "o" }));
// Patterns that can't miss a property stay as they are.
const { constructor: c4 } = { constructor: "c" };
const { other } = d;
console.log(c4, other);
const functions = { valueOf: () => 1n };
const { toString: f1, valueOf: f2 } = __convert_31(__convert_30(functions));
console.log(f1, f2?.());
function __convert_1(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "constructor") && { constructor: v.constructor }), ...(Object.hasOwn(v, "a") && { a: v.a }), ...(Object.hasOwn(v, "toString") && { toString: v.toString }) };
}
function __convert_2(v) {
    return { __proto__: null, ...v };
}
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
function __convert_3(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "valueOf") && { valueOf: v.valueOf }) };
}
function __convert_4(v) {
    return { __proto__: null, ...v };
}
function __convert_5(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "constructor") && { constructor: v.constructor }) };
}
function __convert_6(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "toString") && { toString: v.toString }) };
}
function __convert_7(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, __convert_8(e)])) };
}
function __convert_8(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "constructor") && { constructor: v.constructor }), ...(Object.hasOwn(v, "toString") && { toString: v.toString }) };
}
function __convert_9(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __bind_1(v, name) {
    const f = v?.[name];
    return f === void 0 || Object.hasOwn(v, name) ? f : f.bind(v);
}
function __convert_10(v) {
    return { __proto__: null, a: __convert_11(v.a) };
}
function __convert_11(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_12(v) {
    return { __proto__: null, name: v.name, ...(Object.hasOwn(v, "toString") && { toString: v.toString }) };
}
function __convert_13(v) {
    return { __proto__: null };
}
function __convert_14(v) {
    return { name: v.name, ...(Object.hasOwn(v, "toString") && { toString: v.toString }), ...(Object.hasOwn(v, "in") && { in: __convert_15(v.in) }) };
}
function __convert_15(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "constructor") && { constructor: v.constructor }) };
}
function __convert_16(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "constructor") && { constructor: v.constructor }) };
}
function __convert_17(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "constructor") && { constructor: v.constructor }) };
}
function __convert_18(v) {
    return v.map(__convert_19);
}
function __convert_19(v) {
    return { __proto__: null, name: v.name, ...(Object.hasOwn(v, "toString") && { toString: v.toString }) };
}
function __convert_20(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "toString") && { toString: v.toString }) };
}
function __convert_21(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "toString") && { toString: v.toString }) };
}
function __convert_22(v) {
    return v.map((e, i) => i === 0 ? __convert_24(e) : i === 1 ? __convert_23(e) : e);
}
function __convert_23(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "toString") && { toString: v.toString }) };
}
function __convert_24(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "toString") && { toString: v.toString }) };
}
function __convert_25(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "toString") && { toString: v.toString }) };
}
function __convert_26(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "r") && { r: __convert_27(v.r) }), ...(Object.hasOwn(v, "constructor") && { constructor: v.constructor }) };
}
function __convert_27(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "toString") && { toString: v.toString }) };
}
function __convert_28(v) {
    return v.kind === "b" ? __convert_29(v) : v;
}
function __convert_29(v) {
    return { __proto__: null, kind: v.kind, ...(Object.hasOwn(v, "constructor") && { constructor: v.constructor }) };
}
function __convert_30(v) {
    return { ...(Object.hasOwn(v, "toString") && { toString: __label_1(v.toString, 0) }), valueOf: __label_1(__get_1(v, "valueOf"), 1) };
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_31(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "toString") && { toString: v.toString }), ...(Object.hasOwn(v, "valueOf") && { valueOf: v.valueOf }) };
}
export {};

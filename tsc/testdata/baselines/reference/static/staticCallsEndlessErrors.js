//// [tests/cases/static/staticCallsEndlessErrors.ts] ////

//// [staticCallsEndlessErrors.ts]
// The parts of these types never end, and their declarations don't show that no function in them needs a label. A function that
// is used by its name can have a version for the type arguments, but a value can't.

type Perfect<T> = { kind: "leaf"; leaf: T } | { kind: "node"; node: Perfect<[T, T]> };
const kind = <T>(t: Perfect<T>): string => t.kind;
const values = { kind };
console.log(values.kind<bigint>({ kind: "leaf", leaf: 1 }));
console.log(values.kind<() => string>({ kind: "leaf", leaf: () => "f" }));

// The error is at the call that gives the type argument.
const inGeneric = <T>(t: Perfect<T>): string => values.kind(t);
console.log(inGeneric<bigint>({ kind: "leaf", leaf: 1 }));
console.log(inGeneric<() => string>({ kind: "leaf", leaf: () => "f" }));

// Here the labels do change, far inside of the type.
type Late<A, B, C> = { a: A | (() => string); next: Late<B, C, C[]> | null };
const late = <T>(v: Late<string, string, T>): boolean => v.next === null;
const lateValues = { late };
console.log(lateValues.late<() => double>({ a: "", next: null }));
console.log(late<() => double>({ a: "", next: null }));

// Every call would need a version of its own.
const leaves = <T>(t: Perfect<T>): bigint => match(t, (leaf: { kind: "leaf" }) => 1, node => 2 * leaves(node.node));
console.log(leaves<() => string>({ kind: "leaf", leaf: () => "f" }));

export {};


//// [staticCallsEndlessErrors.js]
// The parts of these types never end, and their declarations don't show that no function in them needs a label. A function that
// is used by its name can have a version for the type arguments, but a value can't.
const kind = (t) => t.kind;
const values = { kind };
console.log(values.kind({ kind: "leaf", leaf: 1n }));
console.log(values.kind({ kind: "leaf", leaf: () => "f" }));
// The error is at the call that gives the type argument.
const inGeneric = (t) => values.kind(t);
const inGeneric_1 = (t) => values.kind(t);
console.log(inGeneric({ kind: "leaf", leaf: 1n }));
console.log(inGeneric_1({ kind: "leaf", leaf: () => "f" }));
const late = (v) => v.next === null;
const lateValues = { late };
console.log(lateValues.late({ a: "", next: null }));
console.log(late({ a: "", next: null }));
// Every call would need a version of its own.
const leaves = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_1(t)) : (node => 2n * leaves(node.node))(t);
const leaves_1 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_2(t)) : (node => 2n * leaves_2(node.node))(t);
const leaves_2 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_3(t)) : (node => 2n * leaves_3(node.node))(t);
const leaves_3 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_4(t)) : (node => 2n * leaves_4(node.node))(t);
const leaves_4 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_5(t)) : (node => 2n * leaves_5(node.node))(t);
const leaves_5 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_6(t)) : (node => 2n * leaves_6(node.node))(t);
const leaves_6 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_7(t)) : (node => 2n * leaves_7(node.node))(t);
const leaves_7 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_8(t)) : (node => 2n * leaves_8(node.node))(t);
const leaves_8 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_9(t)) : (node => 2n * leaves_9(node.node))(t);
const leaves_9 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_10(t)) : (node => 2n * leaves_10(node.node))(t);
const leaves_10 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_11(t)) : (node => 2n * leaves_11(node.node))(t);
const leaves_11 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_12(t)) : (node => 2n * leaves_12(node.node))(t);
const leaves_12 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_13(t)) : (node => 2n * leaves_13(node.node))(t);
const leaves_13 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_14(t)) : (node => 2n * leaves_14(node.node))(t);
const leaves_14 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_15(t)) : (node => 2n * leaves_15(node.node))(t);
const leaves_15 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_16(t)) : (node => 2n * leaves_16(node.node))(t);
const leaves_16 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_17(t)) : (node => 2n * leaves_17(node.node))(t);
const leaves_17 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_18(t)) : (node => 2n * leaves_18(node.node))(t);
const leaves_18 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_19(t)) : (node => 2n * leaves_19(node.node))(t);
const leaves_19 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_20(t)) : (node => 2n * leaves_20(node.node))(t);
const leaves_20 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_21(t)) : (node => 2n * leaves_21(node.node))(t);
const leaves_21 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_22(t)) : (node => 2n * leaves_22(node.node))(t);
const leaves_22 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_23(t)) : (node => 2n * leaves_23(node.node))(t);
const leaves_23 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_24(t)) : (node => 2n * leaves_24(node.node))(t);
const leaves_24 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_25(t)) : (node => 2n * leaves_25(node.node))(t);
const leaves_25 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_26(t)) : (node => 2n * leaves_26(node.node))(t);
const leaves_26 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_27(t)) : (node => 2n * leaves_27(node.node))(t);
const leaves_27 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_28(t)) : (node => 2n * leaves_28(node.node))(t);
const leaves_28 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_29(t)) : (node => 2n * leaves_29(node.node))(t);
const leaves_29 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_30(t)) : (node => 2n * leaves_30(node.node))(t);
const leaves_30 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_31(t)) : (node => 2n * leaves_31(node.node))(t);
const leaves_31 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_32(t)) : (node => 2n * leaves_32(node.node))(t);
const leaves_32 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_33(t)) : (node => 2n * leaves_33(node.node))(t);
const leaves_33 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_34(t)) : (node => 2n * leaves_34(node.node))(t);
const leaves_34 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_35(t)) : (node => 2n * leaves_35(node.node))(t);
const leaves_35 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_36(t)) : (node => 2n * leaves_36(node.node))(t);
const leaves_36 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_37(t)) : (node => 2n * leaves_37(node.node))(t);
const leaves_37 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_38(t)) : (node => 2n * leaves_38(node.node))(t);
const leaves_38 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_39(t)) : (node => 2n * leaves_39(node.node))(t);
const leaves_39 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_40(t)) : (node => 2n * leaves_40(node.node))(t);
const leaves_40 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_41(t)) : (node => 2n * leaves_41(node.node))(t);
const leaves_41 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_42(t)) : (node => 2n * leaves_42(node.node))(t);
const leaves_42 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_43(t)) : (node => 2n * leaves_43(node.node))(t);
const leaves_43 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_44(t)) : (node => 2n * leaves_44(node.node))(t);
const leaves_44 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_45(t)) : (node => 2n * leaves_45(node.node))(t);
const leaves_45 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_46(t)) : (node => 2n * leaves_46(node.node))(t);
const leaves_46 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_47(t)) : (node => 2n * leaves_47(node.node))(t);
const leaves_47 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_48(t)) : (node => 2n * leaves_48(node.node))(t);
const leaves_48 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_49(t)) : (node => 2n * leaves_49(node.node))(t);
const leaves_49 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_50(t)) : (node => 2n * leaves_50(node.node))(t);
const leaves_50 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_51(t)) : (node => 2n * leaves_51(node.node))(t);
const leaves_51 = (t) => t.kind === "leaf" ? ((leaf) => 1n)(__convert_52(t)) : (node => 2n * leaves(node.node))(t);
console.log(leaves_1({ kind: "leaf", leaf: () => "f" }));
function __convert_1(v) {
    return { kind: v.kind };
}
function __convert_2(v) {
    return { kind: v.kind };
}
function __convert_3(v) {
    return { kind: v.kind };
}
function __convert_4(v) {
    return { kind: v.kind };
}
function __convert_5(v) {
    return { kind: v.kind };
}
function __convert_6(v) {
    return { kind: v.kind };
}
function __convert_7(v) {
    return { kind: v.kind };
}
function __convert_8(v) {
    return { kind: v.kind };
}
function __convert_9(v) {
    return { kind: v.kind };
}
function __convert_10(v) {
    return { kind: v.kind };
}
function __convert_11(v) {
    return { kind: v.kind };
}
function __convert_12(v) {
    return { kind: v.kind };
}
function __convert_13(v) {
    return { kind: v.kind };
}
function __convert_14(v) {
    return { kind: v.kind };
}
function __convert_15(v) {
    return { kind: v.kind };
}
function __convert_16(v) {
    return { kind: v.kind };
}
function __convert_17(v) {
    return { kind: v.kind };
}
function __convert_18(v) {
    return { kind: v.kind };
}
function __convert_19(v) {
    return { kind: v.kind };
}
function __convert_20(v) {
    return { kind: v.kind };
}
function __convert_21(v) {
    return { kind: v.kind };
}
function __convert_22(v) {
    return { kind: v.kind };
}
function __convert_23(v) {
    return { kind: v.kind };
}
function __convert_24(v) {
    return { kind: v.kind };
}
function __convert_25(v) {
    return { kind: v.kind };
}
function __convert_26(v) {
    return { kind: v.kind };
}
function __convert_27(v) {
    return { kind: v.kind };
}
function __convert_28(v) {
    return { kind: v.kind };
}
function __convert_29(v) {
    return { kind: v.kind };
}
function __convert_30(v) {
    return { kind: v.kind };
}
function __convert_31(v) {
    return { kind: v.kind };
}
function __convert_32(v) {
    return { kind: v.kind };
}
function __convert_33(v) {
    return { kind: v.kind };
}
function __convert_34(v) {
    return { kind: v.kind };
}
function __convert_35(v) {
    return { kind: v.kind };
}
function __convert_36(v) {
    return { kind: v.kind };
}
function __convert_37(v) {
    return { kind: v.kind };
}
function __convert_38(v) {
    return { kind: v.kind };
}
function __convert_39(v) {
    return { kind: v.kind };
}
function __convert_40(v) {
    return { kind: v.kind };
}
function __convert_41(v) {
    return { kind: v.kind };
}
function __convert_42(v) {
    return { kind: v.kind };
}
function __convert_43(v) {
    return { kind: v.kind };
}
function __convert_44(v) {
    return { kind: v.kind };
}
function __convert_45(v) {
    return { kind: v.kind };
}
function __convert_46(v) {
    return { kind: v.kind };
}
function __convert_47(v) {
    return { kind: v.kind };
}
function __convert_48(v) {
    return { kind: v.kind };
}
function __convert_49(v) {
    return { kind: v.kind };
}
function __convert_50(v) {
    return { kind: v.kind };
}
function __convert_51(v) {
    return { kind: v.kind };
}
function __convert_52(v) {
    return { kind: v.kind };
}
export {};

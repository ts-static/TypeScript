//// [tests/cases/static/staticUnionOrder.ts] ////

//// [staticUnionOrder.ts]
// The members of a union keep the order in which they are written, and a value becomes the first member that its
// type converts to: see docs/ts-static/type-theory.md.

interface X { x: double; }
interface Y { y: string; }
interface Dog { name: string; bark: string; }
interface Animal { name: string; }
const o = { x: 1.0, y: "s" };

// The written order decides.
const xy: { x: double } | { y: string } = o;
const yx: { y: string } | { x: double } = o;
const keepsMore: { x: double } | { y: string; x?: double } = o;
const inArray = (v: { x: double; y: string }[]): X[] | Y[] => v;
const inArrayReversed = (v: { x: double; y: string }[]): Y[] | X[] => v;
console.log(xy, yx, keepsMore, inArray([o]), inArrayReversed([o]));

// Names make no difference.
interface A1 { x: double; }
interface Z1 { y: string; }
interface Z2 { x: double; }
interface A2 { y: string; }
const named: A1 | Z1 = o;
const renamed: Z2 | A2 = o;
console.log(named, renamed);

// Aliases.
type XY = X | Y;
type YX = Y | X;
type W = { w: 1 };
type AliasFirst = XY | W;
type AliasLast = W | YX | undefined;
type Overlapping = Y | XY;
type Nested = AliasLast | string;
const aliasFirst: AliasFirst = o;
const aliasLast: AliasLast = o;
const overlapping: Overlapping = o;
const nested: Nested = o;
console.log(aliasFirst, aliasLast, overlapping, nested);

// Type arguments.
type Or<T, U> = T | U;
type Box<T> = { value: T };
const or: Or<X, Y> = o;
const orReversed: Or<Y, X> = o;
const box: Box<X | Y> = { value: o };
const boxReversed: Box<Y | X> = { value: o };
const arrays: [(X | Y)[], (Y | X)[]] = [[o], [o]];
console.log(or, orReversed, box, boxReversed, arrays);

// Conditional, mapped and indexed types.
type Exclude<T, U> = T extends U ? never : T;
type Partial<T> = { [K in keyof T]?: T[K] };
const excluded: Exclude<W | Y | X, W> = o;
const excludedReversed: Exclude<X | W | Y, W> = o;
type Choose<K> = K extends "x" ? X : Y;
const chosen: Choose<"y" | "x"> = o;
const chosenReversed: Choose<"x" | "y"> = o;
interface Both { b: X; a: Y; }
const indexed: Both["b" | "a"] = o;
const indexedReversed: Both["a" | "b"] = o;
const values: Both[keyof Both] = o;
const partial: Partial<{ v: Y | X }> = { v: o };
console.log(excluded, excludedReversed, chosen, chosenReversed, indexed, indexedReversed, values, partial);

// Narrowing keeps the declared order, also where branches meet.
const narrowed = (v: { k: 1 } | { k: 2; y: string } | { k: 3; x: double } | null) => {
    if (v === null || v.k === 1) {
        return undefined;
    }
    const before = v;
    if (v.k === 3) {
        console.log("x");
    } else {
        console.log("y");
    }
    const after = v;
    const inside = v.k === 3 || v.k === 2 ? v : v;
    return [before, after, inside];
};
console.log(narrowed({ k: 2, y: "s" }));

// An inferred union has the order in which its parts appear.
const which = (b: boolean, x: X, y: Y) => {
    const xFirst = b ? x : y;
    const yFirst = b ? y : x;
    const list = [y, x];
    const property = (v: { k: 1; p: Y } | { k: 2; p: X }) => v.p;
    const pick = (b: boolean) => {
        if (b) {
            return y;
        }
        return x;
    };
    return [xFirst, yFirst, list, property({ k: 1, p: y }), pick(b)];
};
console.log(which(true, { x: 1.0 }, { y: "s" }));

// The same members in another order need no copy.
const swap = (v: X | Y): Y | X => v;
const swapInside = (v: { a: X | Y; b: (X | Y)[]; c: () => X | Y }): { a: Y | X; b: (Y | X)[]; c: () => Y | X } => v;
const swapLonger = (v: X | Y): undefined | Y | X => v;
console.log(swap({ x: 1.0 }), swapInside({ a: { x: 1.0 }, b: [{ y: "s" }], c: () => ({ x: 1.0 }) }).c(), swapLonger({ y: "s" }));

// A value that belongs to several members of the source: the first one decides.
type Maybe = { x: double; y?: string } | { y: string; x?: double };
const first = (v: Maybe): X | Y => v;
const second = (v: { y: string; x?: double } | { x: double; y?: string }): X | Y => v;
const byContents = (v: { a: 1.0; b: { x: double; y: string } } | { a: double; b: { x: double; y: string } }): { a: 1.0; b: X } | { a: double; b: Y } => v;
const byAbsence = (v: { x: double } | { x: double | undefined; y?: double }): { x: double } | { y?: double } => v;
console.log(first(o), first({ x: 1.0 }), first({ y: "s" }));
console.log(second(o), second({ x: 1.0 }), second({ y: "s" }));
const inElements = (v: Maybe[]): (X | Y)[] => v;
const ofArrays = (v: { x: double; y?: string }[] | { y: string; x?: double }[]): X[] | Y[] => v;
const optionalValue = (v: { p?: X } | { p?: X | Y; q?: 1.0 } | { r: 1.0 }): { p?: X } | { q?: 1.0 } | { r: 1.0 } => v;
console.log(byContents({ a: 1.0, b: o }), byContents({ a: 2.0, b: o }), inElements([o, { y: "s" }]));
console.log(ofArrays([o, { x: 1.0 }]), ofArrays([o, { y: "s" }]), ofArrays([o]), ofArrays([]));
console.log(optionalValue({}), optionalValue({ p: { x: 1.0 } }), optionalValue({ p: { y: "s" }, q: 1.0 }), optionalValue({ q: 1.0 }), optionalValue({ r: 1.0 }));
console.log(byAbsence({ x: 1.0 }), byAbsence({ x: undefined }), byAbsence({ x: 1.0, y: 1.0 }));

// A test of a nested property doesn't fail for the members without it.
const nested1 = (v: { p: X; n: 1.0 } | { p: Y; n: 1.0 } | { r: 1.0; n: 1.0 }): { p: X } | { n: 1.0 } => v;
type Inner<T> = { s: { t: 1.0 }; p: { q: T }; n: 1.0 };
const nested2 = (v: Inner<X> | Inner<Y> | { s: { t: 2.0 }; n: 1.0 }): { p: { q: X } } | { n: 1.0 } => v;
console.log(nested1({ p: { x: 1.0 }, n: 1.0 }), nested1({ p: { y: "s" }, n: 1.0 }), nested1({ r: 1.0, n: 1.0 }));
console.log(nested2({ s: { t: 1.0 }, p: { q: { x: 1.0 } }, n: 1.0 }), nested2({ s: { t: 2.0 }, n: 1.0 }));

// The parts of a record with a union of literals.
const whole = (v: { kind: "a"; x: double }): { kind: "a" } | { kind: "a" | "b"; x: double } => v;
const parts = (kind: "a" | "b" | "c"): { kind: "a" | "b"; x: double } | { kind: "b" | "c"; y: string } => ({ kind, ...o });
console.log(whole({ kind: "a", x: 1.0 }), parts("a"), parts("b"), parts("c"));

// A conversion looks only at the types that are known where it is written.
type OrDog<T> = T | Dog;
const rex: Dog = { name: "Rex", bark: "woof" };
const older = { name: "Rex", bark: "woof", age: 3.0 };
const direct: OrDog<Animal> = rex;
const generic = <T>(v: T, b: boolean): OrDog<T> => b ? rex : v;
const constrained = <T extends Animal>(v: T, b: boolean): OrDog<T> => {
    if (b) {
        return older;
    }
    return v;
};
const firstOf = <T extends Dog>(v: T): Or<Animal, T> => v;
const kept: OrDog<Animal> = generic<Animal>({ name: "a" }, true);
console.log(direct, kept, constrained<Animal>({ name: "a" }, true), firstOf<Dog>(rex));

export {};


//// [staticUnionOrder.js]
// The members of a union keep the order in which they are written, and a value becomes the first member that its
// type converts to: see docs/ts-static/type-theory.md.
const o = { x: 1.0, y: "s" };
// The written order decides.
const xy = __convert_1(o);
const yx = __convert_2(o);
const keepsMore = __convert_3(o);
const inArray = (v) => __convert_4(v);
const inArrayReversed = (v) => __convert_6(v);
console.log(xy, yx, keepsMore, inArray([o]), inArrayReversed([o]));
const named = __convert_8(o);
const renamed = __convert_9(o);
console.log(named, renamed);
const aliasFirst = __convert_10(o);
const aliasLast = __convert_11(o);
const overlapping = __convert_11(o);
const nested = __convert_11(o);
console.log(aliasFirst, aliasLast, overlapping, nested);
const or = __convert_10(o);
const orReversed = __convert_11(o);
const box = __convert_12({ value: o });
const boxReversed = __convert_13({ value: o });
const arrays = __convert_14([[o], [o]]);
console.log(or, orReversed, box, boxReversed, arrays);
const excluded = __convert_11(o);
const excludedReversed = __convert_10(o);
const chosen = __convert_11(o);
const chosenReversed = __convert_10(o);
const indexed = __convert_10(o);
const indexedReversed = __convert_11(o);
const values = __convert_10(o);
const partial = __convert_17({ v: o });
console.log(excluded, excludedReversed, chosen, chosenReversed, indexed, indexedReversed, values, partial);
// Narrowing keeps the declared order, also where branches meet.
const narrowed = (v) => {
    if (v === null || v.k === 1n) {
        return undefined;
    }
    const before = v;
    if (v.k === 3n) {
        console.log("x");
    }
    else {
        console.log("y");
    }
    const after = v;
    const inside = v.k === 3n || v.k === 2n ? v : v;
    return [before, after, inside];
};
console.log(narrowed({ k: 2n, y: "s" }));
// An inferred union has the order in which its parts appear.
const which = (b, x, y) => {
    const xFirst = b ? x : y;
    const yFirst = b ? y : x;
    const list = [y, x];
    const property = (v) => v.p;
    const pick = (b) => {
        if (b) {
            return y;
        }
        return x;
    };
    return [xFirst, yFirst, list, property({ k: 1n, p: y }), pick(b)];
};
console.log(which(true, { x: 1.0 }, { y: "s" }));
// The same members in another order need no copy.
const swap = (v) => v;
const swapInside = (v) => v;
const swapLonger = (v) => v;
console.log(swap({ x: 1.0 }), swapInside({ a: { x: 1.0 }, b: [{ y: "s" }], c: () => ({ x: 1.0 }) }).c(), swapLonger({ y: "s" }));
const first = (v) => __convert_18(v);
const second = (v) => __convert_21(v);
const byContents = (v) => __convert_24(v);
const byAbsence = (v) => __convert_29(v);
console.log(first(o), first({ x: 1.0 }), first({ y: "s" }));
console.log(second(o), second({ x: 1.0 }), second({ y: "s" }));
const inElements = (v) => __convert_31(v);
const ofArrays = (v) => __convert_32(v);
const optionalValue = (v) => __convert_37(v);
console.log(byContents({ a: 1.0, b: o }), byContents({ a: 2.0, b: o }), inElements([o, { y: "s" }]));
console.log(ofArrays([o, { x: 1.0 }]), ofArrays([o, { y: "s" }]), ofArrays([o]), ofArrays([]));
console.log(optionalValue({}), optionalValue({ p: { x: 1.0 } }), optionalValue({ p: { y: "s" }, q: 1.0 }), optionalValue({ q: 1.0 }), optionalValue({ r: 1.0 }));
console.log(byAbsence({ x: 1.0 }), byAbsence({ x: undefined }), byAbsence(__convert_39({ x: 1.0, y: 1.0 })));
// A test of a nested property doesn't fail for the members without it.
const nested1 = (v) => __convert_40(v);
const nested2 = (v) => __convert_43(v);
console.log(nested1({ p: { x: 1.0 }, n: 1.0 }), nested1({ p: { y: "s" }, n: 1.0 }), nested1({ r: 1.0, n: 1.0 }));
console.log(nested2({ s: { t: 1.0 }, p: { q: { x: 1.0 } }, n: 1.0 }), nested2({ s: { t: 2.0 }, n: 1.0 }));
// The parts of a record with a union of literals.
const whole = (v) => __convert_46(v);
const parts = (kind) => __convert_47(({ kind, ...o }));
console.log(whole({ kind: "a", x: 1.0 }), parts("a"), parts("b"), parts("c"));
const rex = { name: "Rex", bark: "woof" };
const older = { name: "Rex", bark: "woof", age: 3.0 };
const direct = __convert_50(rex);
const generic = (v, b) => b ? rex : v;
const constrained = (v, b) => {
    if (b) {
        return __convert_51(older);
    }
    return v;
};
const firstOf = (v) => __convert_52(v);
const kept = generic({ name: "a" }, true);
console.log(direct, kept, constrained({ name: "a" }, true), firstOf(rex));
function __convert_1(v) {
    return { x: v.x };
}
function __convert_2(v) {
    return { y: v.y };
}
function __convert_3(v) {
    return { x: v.x };
}
function __convert_4(v) {
    return v.map(__convert_5);
}
function __convert_5(v) {
    return { x: v.x };
}
function __convert_6(v) {
    return v.map(__convert_7);
}
function __convert_7(v) {
    return { y: v.y };
}
function __convert_8(v) {
    return { x: v.x };
}
function __convert_9(v) {
    return { x: v.x };
}
function __convert_10(v) {
    return { x: v.x };
}
function __convert_11(v) {
    return { y: v.y };
}
function __convert_12(v) {
    return { value: __convert_10(v.value) };
}
function __convert_13(v) {
    return { value: __convert_11(v.value) };
}
function __convert_14(v) {
    return v.map((e, i) => i === 0 ? __convert_16(e) : i === 1 ? __convert_15(e) : e);
}
function __convert_15(v) {
    return v.map(__convert_11);
}
function __convert_16(v) {
    return v.map(__convert_10);
}
function __convert_17(v) {
    return { v: __convert_11(v.v) };
}
function __convert_18(v) {
    return Object.hasOwn(v, "x") ? __convert_20(v) : __convert_19(v);
}
function __convert_19(v) {
    return { y: v.y };
}
function __convert_20(v) {
    return { x: v.x };
}
function __convert_21(v) {
    return Object.hasOwn(v, "y") ? __convert_23(v) : __convert_22(v);
}
function __convert_22(v) {
    return { x: v.x };
}
function __convert_23(v) {
    return { y: v.y };
}
function __convert_24(v) {
    return v.a === 1 ? __convert_27(v) : __convert_25(v);
}
function __convert_25(v) {
    return { a: v.a, b: __convert_26(v.b) };
}
function __convert_26(v) {
    return { y: v.y };
}
function __convert_27(v) {
    return { a: v.a, b: __convert_28(v.b) };
}
function __convert_28(v) {
    return { x: v.x };
}
function __convert_29(v) {
    return typeof v.x === "number" && !Object.hasOwn(v, "y") ? v : __convert_30(v);
}
function __convert_30(v) {
    return { ...(Object.hasOwn(v, "y") && { y: v.y }) };
}
function __convert_31(v) {
    return v.map(__convert_18);
}
function __convert_32(v) {
    return v.every(e => Object.hasOwn(e ?? {}, "x")) ? __convert_35(v) : __convert_33(v);
}
function __convert_33(v) {
    return v.map(__convert_34);
}
function __convert_34(v) {
    return { y: v.y };
}
function __convert_35(v) {
    return v.map(__convert_36);
}
function __convert_36(v) {
    return { x: v.x };
}
function __convert_37(v) {
    return ((!Object.hasOwn(v, "p") || Object.hasOwn(v.p ?? {}, "x")) && !Object.hasOwn(v, "q")) && !Object.hasOwn(v, "r") ? v : !Object.hasOwn(v, "r") ? __convert_38(v) : v;
}
function __convert_38(v) {
    return { ...(Object.hasOwn(v, "q") && { q: v.q }) };
}
function __convert_39(v) {
    return { x: v.x };
}
function __convert_40(v) {
    return Object.hasOwn(v.p ?? {}, "x") && Object.hasOwn(v, "p") ? __convert_42(v) : __convert_41(v);
}
function __convert_41(v) {
    return { n: v.n };
}
function __convert_42(v) {
    return { p: v.p };
}
function __convert_43(v) {
    return Object.hasOwn(v.p?.q ?? {}, "x") && v.s?.t === 1 ? __convert_45(v) : __convert_44(v);
}
function __convert_44(v) {
    return { n: v.n };
}
function __convert_45(v) {
    return { p: v.p };
}
function __convert_46(v) {
    return { kind: v.kind };
}
function __convert_47(v) {
    return v.kind === "a" || v.kind === "b" ? __convert_49(v) : __convert_48(v);
}
function __convert_48(v) {
    return { y: v.y, kind: v.kind };
}
function __convert_49(v) {
    return { x: v.x, kind: v.kind };
}
function __convert_50(v) {
    return { name: v.name };
}
function __convert_51(v) {
    return { name: v.name, bark: v.bark };
}
function __convert_52(v) {
    return { name: v.name };
}
export {};

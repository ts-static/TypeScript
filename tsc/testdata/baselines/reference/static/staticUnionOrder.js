//// [tests/cases/static/staticUnionOrder.ts] ////

//// [staticUnionOrder.ts]
// The members of a union keep the order in which they are written. A value whose type is no member becomes the first
// one that its type converts to: see docs/ts-static/type-theory.md.

type X = { n: double };
type Y = { n: bigint };
type Dog = { name: string; bark: string };
type Animal = { name: string };
const o: { n: 1 } = { n: 1 }; // Belongs to both, and shows as `1` or `1n` which one it became

// The written order decides.
const xy: { n: double } | { n: bigint } = o;
const yx: { n: bigint } | { n: double } = o;
const inArray = (v: { n: 1 }[]): X[] | Y[] => v;
const inArrayReversed = (v: { n: 1 }[]): Y[] | X[] => v;
console.log(xy, yx, inArray([o]), inArrayReversed([o]));

// Names make no difference.
type A1 = { n: double };
type Z1 = { n: bigint };
type Z2 = { n: double };
type A2 = { n: bigint };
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
type Both = { b: X; a: Y };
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
console.log(which(true, { n: 1.0 }, { n: 2 }));

// The same members in another order need no copy.
const swap = (v: X | Y): Y | X => v;
const swapInside = (v: { a: X | Y; b: (X | Y)[]; c: () => X | Y }): { a: Y | X; b: (Y | X)[]; c: () => Y | X } => v;
const swapLonger = (v: X | Y): undefined | Y | X => v;
console.log(swap({ n: 1.0 }), swapInside({ a: { n: 1.0 }, b: [{ n: 2 }], c: () => ({ n: 1.0 }) }).c(), swapLonger({ n: 2 }));

// A value that belongs to several members of the source: the first one decides.
type Left = { x: double };
type Right = { y: string };
const both = { x: 1.0, y: "s" };
type Maybe = { x: double; y?: string } | { y: string; x?: double };
const first = (v: Maybe): Left | Right => v;
const second = (v: { y: string; x?: double } | { x: double; y?: string }): Left | Right => v;
const byContents = (v: { a: 1.0; b: { n: 1 } } | { a: double; b: { n: 1 } }): { a: 1.0; b: X } | { a: double; b: Y } => v;
const byAbsence = (v: { x: double } | { x?: undefined; y?: double }): { x: double } | { y?: double } => v;
console.log(first(both), first({ x: 1.0 }), first({ y: "s" }));
console.log(second(both), second({ x: 1.0 }), second({ y: "s" }));
const inElements = (v: Maybe[]): (Left | Right)[] => v;
const ofArrays = (v: { x: double; y?: string }[] | { y: string; x?: double }[]): Left[] | Right[] => v;
const optionalValue = (v: { p?: Left } | { p?: Left | Right; q?: 1.0 } | { r: 1.0 }): { p?: Left } | { q?: 1.0 } | { r: 1.0 } => v;
console.log(byContents({ a: 1.0, b: o }), byContents({ a: 2.0, b: o }), inElements([both, { y: "s" }]));
console.log(ofArrays([both, { x: 1.0 }]), ofArrays([both, { y: "s" }]), ofArrays([both]), ofArrays([]));
console.log(optionalValue({}), optionalValue({ p: { x: 1.0 } }), optionalValue({ p: { y: "s" }, q: 1.0 }), optionalValue({ q: 1.0 }), optionalValue({ r: 1.0 }));
console.log(byAbsence({ x: 1.0 }), byAbsence({ x: undefined }), byAbsence({ y: 1.0 }));

// A test of a nested property doesn't fail for the members without it.
const nested1 = (v: { p: X; n: 1.0 } | { p: Y; n: 1.0 } | { r: 1.0; n: 1.0 }): { p: X; n: 1.0 } | { n: 1.0 } => v;
type Inner<T> = { s: { t: 1.0 }; p: { q: T }; n: 1.0 };
const nested2 = (v: Inner<X> | Inner<Y> | { s: { t: 2.0 }; n: 1.0 }): { p: { q: X }; n: 1.0 } | { n: 1.0 } => v;
console.log(nested1({ p: { n: 1.0 }, n: 1.0 }), nested1({ p: { n: 2 }, n: 1.0 }), nested1({ r: 1.0, n: 1.0 }));
console.log(nested2({ s: { t: 1.0 }, p: { q: { n: 1.0 } }, n: 1.0 }), nested2({ s: { t: 2.0 }, n: 1.0 }));

// The parts of a record with a union of literals.
const whole = (v: { kind: "a"; n: 1 }): { kind: "a"; n: double } | { kind: "a" | "b"; n: bigint } => v;
const parts = (kind: "a" | "b" | "c"): { kind: "a" | "b"; n: double } | { kind: "b" | "c"; n: bigint } => ({ kind, ...o });
console.log(whole({ kind: "a", n: 1 }), parts("a"), parts("b"), parts("c"));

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
// The members of a union keep the order in which they are written. A value whose type is no member becomes the first
// one that its type converts to: see docs/ts-static/type-theory.md.
const o = { n: 1n }; // Belongs to both, and shows as `1` or `1n` which one it became
// The written order decides.
const xy = __convert_1(o);
const yx = o;
const inArray = (v) => __convert_2(v);
const inArrayReversed = (v) => v;
console.log(xy, yx, inArray([o]), inArrayReversed([o]));
const named = __convert_4(o);
const renamed = __convert_5(o);
console.log(named, renamed);
const aliasFirst = __convert_6(o);
const aliasLast = o;
const overlapping = o;
const nested = o;
console.log(aliasFirst, aliasLast, overlapping, nested);
const or = __convert_6(o);
const orReversed = o;
const box = { value: __convert_6(o) };
const boxReversed = { value: o };
const arrays = [[__convert_6(o)], [o]];
console.log(or, orReversed, box, boxReversed, arrays);
const excluded = o;
const excludedReversed = __convert_6(o);
const chosen = o;
const chosenReversed = __convert_6(o);
const indexed = __convert_6(o);
const indexedReversed = o;
const values = __convert_6(o);
const partial = { v: o };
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
console.log(which(true, { n: 1.0 }, { n: 2n }));
// The same members in another order need no copy.
const swap = (v) => v;
const swapInside = (v) => v;
const swapLonger = (v) => v;
console.log(swap({ n: 1.0 }), swapInside({ a: { n: 1.0 }, b: [{ n: 2 }], c: () => ({ n: 1.0 }) }).c(), swapLonger({ n: 2 }));
const both = { x: 1.0, y: "s" };
const first = (v) => __convert_7(v);
const second = (v) => __convert_10(v);
const byContents = (v) => __convert_13(v);
const byAbsence = (v) => __convert_16(v);
console.log(first(both), first({ x: 1.0 }), first({ y: "s" }));
console.log(second(both), second({ x: 1.0 }), second({ y: "s" }));
const inElements = (v) => __convert_18(v);
const ofArrays = (v) => __convert_19(v);
const optionalValue = (v) => __convert_24(v);
console.log(byContents({ a: 1.0, b: o }), byContents({ a: 2.0, b: o }), inElements([both, { y: "s" }]));
console.log(ofArrays([both, { x: 1.0 }]), ofArrays([both, { y: "s" }]), ofArrays([both]), ofArrays([]));
console.log(optionalValue({}), optionalValue({ p: { x: 1.0 } }), optionalValue({ p: { y: "s" }, q: 1.0 }), optionalValue({ q: 1.0 }), optionalValue({ r: 1.0 }));
console.log(byAbsence({ x: 1.0 }), byAbsence(__convert_26({ x: undefined })), byAbsence({ y: 1.0 }));
// A test of a nested property doesn't fail for the members without it.
const nested1 = (v) => __convert_27(v);
const nested2 = (v) => __convert_29(v);
console.log(nested1({ p: { n: 1.0 }, n: 1.0 }), nested1({ p: { n: 2 }, n: 1.0 }), nested1({ r: 1.0, n: 1.0 }));
console.log(nested2({ s: { t: 1.0 }, p: { q: { n: 1.0 } }, n: 1.0 }), nested2({ s: { t: 2.0 }, n: 1.0 }));
// The parts of a record with a union of literals.
const whole = (v) => __convert_32(v);
const parts = (kind) => (__convert_33({ kind, ...o }));
console.log(whole({ kind: "a", n: 1n }), parts("a"), parts("b"), parts("c"));
const rex = { name: "Rex", bark: "woof" };
const older = { name: "Rex", bark: "woof", age: 3.0 };
const direct = rex;
const generic = (v, b) => b ? rex : v;
const constrained = (v, b) => {
    if (b) {
        return __convert_35(older);
    }
    return v;
};
const firstOf = (v) => v;
const kept = generic({ name: "a" }, true);
console.log(direct, kept, constrained({ name: "a" }, true), firstOf(rex));
function __convert_1(v) {
    return { n: Number(v.n) };
}
function __convert_2(v) {
    return v.map(__convert_3);
}
function __convert_3(v) {
    return { n: Number(v.n) };
}
function __convert_4(v) {
    return { n: Number(v.n) };
}
function __convert_5(v) {
    return { n: Number(v.n) };
}
function __convert_6(v) {
    return { n: Number(v.n) };
}
function __convert_7(v) {
    return Object.hasOwn(v, "x") ? __convert_9(v) : __convert_8(v);
}
function __convert_8(v) {
    return { y: v.y };
}
function __convert_9(v) {
    return { x: v.x };
}
function __convert_10(v) {
    return Object.hasOwn(v, "y") ? __convert_12(v) : __convert_11(v);
}
function __convert_11(v) {
    return { x: v.x };
}
function __convert_12(v) {
    return { y: v.y };
}
function __convert_13(v) {
    return v.a === 1 ? __convert_14(v) : v;
}
function __convert_14(v) {
    return { a: v.a, b: __convert_15(v.b) };
}
function __convert_15(v) {
    return { n: Number(v.n) };
}
function __convert_16(v) {
    return Object.hasOwn(v, "x") ? v : __convert_17(v);
}
function __convert_17(v) {
    return { ...(Object.hasOwn(v, "y") && { y: v.y }) };
}
function __convert_18(v) {
    return v.map(__convert_7);
}
function __convert_19(v) {
    return v.every(e => Object.hasOwn(e ?? {}, "x")) ? __convert_22(v) : __convert_20(v);
}
function __convert_20(v) {
    return v.map(__convert_21);
}
function __convert_21(v) {
    return { y: v.y };
}
function __convert_22(v) {
    return v.map(__convert_23);
}
function __convert_23(v) {
    return { x: v.x };
}
function __convert_24(v) {
    return ((!Object.hasOwn(v, "p") || Object.hasOwn(v.p ?? {}, "x")) && !Object.hasOwn(v, "q")) && !Object.hasOwn(v, "r") ? v : !Object.hasOwn(v, "r") ? __convert_25(v) : v;
}
function __convert_25(v) {
    return { ...(Object.hasOwn(v, "q") && { q: v.q }) };
}
function __convert_26(v) {
    return {};
}
function __convert_27(v) {
    return typeof v.p?.n === "bigint" || Object.hasOwn(v, "r") ? __convert_28(v) : v;
}
function __convert_28(v) {
    return { n: v.n };
}
function __convert_29(v) {
    return typeof v.p?.q?.n === "number" && v.s?.t === 1 ? __convert_31(v) : __convert_30(v);
}
function __convert_30(v) {
    return { n: v.n };
}
function __convert_31(v) {
    return { p: v.p, n: v.n };
}
function __convert_32(v) {
    return { kind: v.kind, n: Number(v.n) };
}
function __convert_33(v) {
    return typeof v.n === "number" ? __convert_34(v) : v;
}
function __convert_34(v) {
    return { n: Number(v.n), kind: v.kind };
}
function __convert_35(v) {
    return { name: v.name, bark: v.bark };
}
export {};

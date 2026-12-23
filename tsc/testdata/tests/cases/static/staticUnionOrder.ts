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

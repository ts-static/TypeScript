//// [tests/cases/static/staticConversionUnions.ts] ////

//// [staticConversionUnions.ts]
// Members that exclude each other are told apart by a difference that JavaScript can observe.

interface X { x: double; }
type Shape = { kind: "circle"; radius: double; id: double } | { kind: "square"; side: double; id: double } | { kind: "point" };
type Plain = { kind: "circle"; radius: double } | { kind: "square"; side: double } | { kind: "point" };

const shapes: Shape[] = [{ kind: "circle", radius: 1.0, id: 1.0 }, { kind: "square", side: 2.0, id: 2.0 }, { kind: "point" }];
const plain: Plain[] = shapes;
console.log(plain);

type Value = { x: double; y: string } | { x: double; y: string }[] | (() => { x: double; y: string }) | string | null | undefined;
type Less = X | X[] | (() => X) | string | null | undefined;
const o = { x: 1.0, y: "s" };
const convert = (v: Value): Less => v;
const f = convert(() => o);
console.log(convert(o), convert([o]), match(f, (f: () => X) => f(), rest => rest), convert("text"), convert(null), convert(undefined));

// Discriminated by the kind of a property, and by nested properties.
type Result = { ok: true; value: { x: double; y: string } } | { ok: false; error: string; code: double };
type Short = { ok: true; value: X } | { ok: false; error: string };
const shorten = (v: Result): Short => v;
console.log(shorten({ ok: true, value: o }), shorten({ ok: false, error: "e", code: 1.0 }));
const shortenSome = (v: Result | undefined | null): Short | undefined | null => v;
console.log(shortenSome(undefined), shortenSome(null), shortenSome({ ok: true, value: o }));
type Deep = { at: { k: 1 }; a: X; z: double } | { at: { k: -1 }; b: X; z: double };
const deep = (v: Deep): { at: { k: 1 }; a: X } | { at: { k: -1 }; b: X } => v;
console.log(deep({ at: { k: 1 }, a: p(), z: 1.0 }), deep({ at: { k: -1 }, b: p(), z: 1.0 }));
function p(): X { return o; }

// A union of literals decides which member the value matches.
const either = (kind: "a" | "b") => {
    const source = { kind, x: 1.0, y: "s" };
    const target: { kind: "a"; x: double } | { kind: "b"; y: string } = source;
    console.log(target);
};
either("a");
either("b");

// All members convert in the same way, or one member keeps everything.
interface Dog { name: string; bark: string; }
interface Cat { name: string; purr: string; }
interface Animal { name: string; }
const toAnimal = (v: Dog | Cat): Animal => v;
const rex: Dog = { name: "Rex", bark: "woof" };
const kept: Dog | Animal = rex;
console.log(toAnimal(rex), kept);

// A copy that is right for one member leaves the other as it is.
const widen = (v: Dog | Animal): Animal => v;
const nested = (v: { pet: Dog | undefined; age: double } | { pet: Animal | undefined }): { pet: Animal | undefined } => v;
const optional = (v: { name?: string; id: double } | Dog): { name?: string } => v;
console.log(widen(rex), widen({ name: "a" }), nested({ pet: rex, age: 1.0 }), nested({ pet: { name: "a" } }), optional({ id: 1.0 }), optional(rex));

// Of several members that a value converts to, one that converts to the others comes before them.
const older = { name: "Rex", bark: "woof", age: 3.0 };
const dog: Dog | Animal = older;
const dogs: (Dog | Animal)[] | undefined = [older];
const three: { x: double; y: string; z: double } | { x: double; y: string } | X = { ...o, w: 1.0 };
const itself = (v: { x: double; y: string; z: double }): { x: double; z: double } | X => v;
const callable: (() => X) | ((v: string) => X) = () => o;
console.log(dog, dogs, three, itself({ ...o, z: 1.0 }), callable("s"));

// Several members give the same result.
const same: { x: double; z?: string } | { x: double; z?: double } = o;
console.log(same);

// The parts of a record with a union of literals.
const parts = (kind: "a" | "b"): { kind: "a"; x: double; y: string } | { kind: "a"; x: double } | { kind: "b" } => {
    const source = { kind, x: 1.0, y: "s", z: 1.0 };
    return source;
};
const whole = (v: { kind: "a" | "b"; x: double; y: string }): { kind: "a" } | { kind: "a" | "b"; x: double } => v;
console.log(parts("a"), parts("b"), whole({ kind: "a", x: 1.0, y: "s" }));

// Members of the source that differ only in the properties they declare.
type Declared = { x: double; a: string } | { y: string; b: string };
const declared = (v: Declared): X | { y: string } => v;
const declaredOrNot = (v: Declared | string | null | undefined): X | { y: string } | string | null | undefined => v;
const optionalOther = (v: { x: double; toString: string } | { y: string; b?: string }): X | { y: string } => v;
const inside = (v: { in: Declared; n: double }): { in: X | { y: string } } => v;
type Without = { f: { x: double; y: string } };
type With = { f: { x: double; y: string }; g: string };
const onlyOne = (v: With | Without): With | { f: X } => v;
console.log(declared({ x: 1.0, a: "a" }), declared({ y: "y", b: "b" }), declaredOrNot(null), declaredOrNot("s"), declaredOrNot({ y: "y", b: "b" }));
console.log(optionalOther({ x: 1.0, toString: "s" }), optionalOther({ y: "y", b: "b" }), inside({ in: { x: 1.0, a: "a" }, n: 1.0 }));
console.log(onlyOne({ f: o }), onlyOne({ f: o, g: "g" }));

export {};


//// [staticConversionUnions.js]
// Members that exclude each other are told apart by a difference that JavaScript can observe.
const shapes = [{ kind: "circle", radius: 1.0, id: 1.0 }, { kind: "square", side: 2.0, id: 2.0 }, { kind: "point" }];
const plain = __convert_1(shapes);
console.log(plain);
const o = { x: 1.0, y: "s" };
const convert = (v) => __convert_5(v);
const f = convert(() => o);
console.log(convert(o), convert([o]), typeof f === "function" ? ((f) => f())(f) : (rest => rest)(f), convert("text"), convert(null), convert(undefined));
const shorten = (v) => __convert_11(v);
console.log(shorten({ ok: true, value: o }), shorten({ ok: false, error: "e", code: 1.0 }));
const shortenSome = (v) => __convert_15(v);
console.log(shortenSome(undefined), shortenSome(null), shortenSome({ ok: true, value: o }));
const deep = (v) => __convert_16(v);
console.log(deep({ at: { k: 1n }, a: p(), z: 1.0 }), deep({ at: { k: -1n }, b: p(), z: 1.0 }));
function p() { return __convert_19(o); }
// A union of literals decides which member the value matches.
const either = (kind) => {
    const source = { kind, x: 1.0, y: "s" };
    const target = __convert_20(source);
    console.log(target);
};
either("a");
either("b");
const toAnimal = (v) => __convert_23(v);
const rex = { name: "Rex", bark: "woof" };
const kept = rex;
console.log(toAnimal(rex), kept);
// A copy that is right for one member leaves the other as it is.
const widen = (v) => __convert_23(v);
const nested = (v) => __convert_24(v);
const optional = (v) => __convert_26(v);
console.log(widen(rex), widen({ name: "a" }), nested({ pet: rex, age: 1.0 }), nested({ pet: { name: "a" } }), optional({ id: 1.0 }), optional(rex));
// Of several members that a value converts to, one that converts to the others comes before them.
const older = { name: "Rex", bark: "woof", age: 3.0 };
const dog = __convert_27(older);
const dogs = __convert_28([older]);
const three = __convert_29({ ...o, w: 1.0 });
const itself = (v) => __convert_30(v);
const callable = __convert_31(() => o);
console.log(dog, dogs, three, itself({ ...o, z: 1.0 }), callable("s"));
// Several members give the same result.
const same = __convert_32(o);
console.log(same);
// The parts of a record with a union of literals.
const parts = (kind) => {
    const source = { kind, x: 1.0, y: "s", z: 1.0 };
    return __convert_33(source);
};
const whole = (v) => __convert_36(v);
console.log(parts("a"), parts("b"), whole({ kind: "a", x: 1.0, y: "s" }));
const declared = (v) => __convert_37(v);
const declaredOrNot = (v) => __convert_40(v);
const optionalOther = (v) => __convert_42(v);
const inside = (v) => __convert_45(v);
const onlyOne = (v) => __convert_48(v);
console.log(declared({ x: 1.0, a: "a" }), declared({ y: "y", b: "b" }), declaredOrNot(null), declaredOrNot("s"), declaredOrNot({ y: "y", b: "b" }));
console.log(optionalOther({ x: 1.0, toString: "s" }), optionalOther({ y: "y", b: "b" }), inside({ in: { x: 1.0, a: "a" }, n: 1.0 }));
console.log(onlyOne({ f: o }), onlyOne({ f: o, g: "g" }));
function __convert_1(v) {
    return v.map(__convert_2);
}
function __convert_2(v) {
    return v.kind === "circle" ? __convert_4(v) : v.kind === "square" ? __convert_3(v) : v;
}
function __convert_3(v) {
    return { kind: v.kind, side: v.side };
}
function __convert_4(v) {
    return { kind: v.kind, radius: v.radius };
}
function __convert_5(v) {
    return !Array.isArray(v) && typeof v === "object" && v !== null ? __convert_10(v) : Array.isArray(v) ? __convert_8(v) : typeof v === "function" ? __convert_6(v) : v;
}
function __convert_6(f) {
    return () => __convert_7(f());
}
function __convert_7(v) {
    return { x: v.x };
}
function __convert_8(v) {
    return v.map(__convert_9);
}
function __convert_9(v) {
    return { x: v.x };
}
function __convert_10(v) {
    return { x: v.x };
}
function __convert_11(v) {
    return v.ok === true ? __convert_13(v) : __convert_12(v);
}
function __convert_12(v) {
    return { ok: v.ok, error: v.error };
}
function __convert_13(v) {
    return { ok: v.ok, value: __convert_14(v.value) };
}
function __convert_14(v) {
    return { x: v.x };
}
function __convert_15(v) {
    return typeof v === "object" && v !== null && v.ok === true ? __convert_13(v) : typeof v === "object" && v !== null ? __convert_12(v) : v;
}
function __convert_16(v) {
    return v.at?.k === 1n ? __convert_18(v) : __convert_17(v);
}
function __convert_17(v) {
    return { at: v.at, b: v.b };
}
function __convert_18(v) {
    return { at: v.at, a: v.a };
}
function __convert_19(v) {
    return { x: v.x };
}
function __convert_20(v) {
    return v.kind === "a" ? __convert_22(v) : __convert_21(v);
}
function __convert_21(v) {
    return { kind: v.kind, y: v.y };
}
function __convert_22(v) {
    return { kind: v.kind, x: v.x };
}
function __convert_23(v) {
    return { name: v.name };
}
function __convert_24(v) {
    return { pet: __convert_25(v.pet) };
}
function __convert_25(v) {
    return typeof v === "object" ? __convert_23(v) : v;
}
function __convert_26(v) {
    return { ...(Object.hasOwn(v, "name") && { name: v.name }) };
}
function __convert_27(v) {
    return { name: v.name, bark: v.bark };
}
function __convert_28(v) {
    return v.map(__convert_27);
}
function __convert_29(v) {
    return { x: v.x, y: v.y };
}
function __convert_30(v) {
    return { x: v.x, z: v.z };
}
function __convert_31(f) {
    return Object.defineProperty(() => __convert_19(f()), "label", { value: 0 });
}
function __convert_32(v) {
    return { x: v.x };
}
function __convert_33(v) {
    return v.kind === "a" ? __convert_35(v) : __convert_34(v);
}
function __convert_34(v) {
    return { kind: v.kind };
}
function __convert_35(v) {
    return { kind: v.kind, x: v.x, y: v.y };
}
function __convert_36(v) {
    return { kind: v.kind, x: v.x };
}
function __convert_37(v) {
    return Object.hasOwn(v, "x") ? __convert_39(v) : __convert_38(v);
}
function __convert_38(v) {
    return { y: v.y };
}
function __convert_39(v) {
    return { x: v.x };
}
function __convert_40(v) {
    return typeof v === "object" && v !== null && Object.hasOwn(v, "x") ? __convert_39(v) : typeof v === "object" && v !== null ? __convert_41(v) : v;
}
function __convert_41(v) {
    return { y: v.y };
}
function __convert_42(v) {
    return Object.hasOwn(v, "x") ? __convert_44(v) : __convert_43(v);
}
function __convert_43(v) {
    return { y: v.y };
}
function __convert_44(v) {
    return { x: v.x };
}
function __convert_45(v) {
    return { in: __convert_46(v.in) };
}
function __convert_46(v) {
    return Object.hasOwn(v, "x") ? __convert_39(v) : __convert_47(v);
}
function __convert_47(v) {
    return { y: v.y };
}
function __convert_48(v) {
    return !Object.hasOwn(v, "g") ? __convert_49(v) : v;
}
function __convert_49(v) {
    return { f: __convert_50(v.f) };
}
function __convert_50(v) {
    return { x: v.x };
}
export {};

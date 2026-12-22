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
console.log(convert(o), convert([o]), typeof f === "function" ? f() : f, convert("text"), convert(null), convert(undefined));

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

export {};


//// [staticConversionUnions.js]
// Members that exclude each other are told apart by a difference that JavaScript can observe.
const shapes = [{ kind: "circle", radius: 1.0, id: 1.0 }, { kind: "square", side: 2.0, id: 2.0 }, { kind: "point" }];
const plain = __convert_1(shapes);
console.log(plain);
const o = { x: 1.0, y: "s" };
const convert = (v) => __convert_5(v);
const f = convert(() => o);
console.log(convert(o), convert([o]), typeof f === "function" ? f() : f, convert("text"), convert(null), convert(undefined));
const shorten = (v) => __convert_11(v);
console.log(shorten({ ok: true, value: o }), shorten({ ok: false, error: "e", code: 1.0 }));
const shortenSome = (v) => __convert_15(v);
console.log(shortenSome(undefined), shortenSome(null), shortenSome({ ok: true, value: o }));
const deep = (v) => __convert_16(v);
console.log(deep({ at: { k: 1 }, a: p(), z: 1.0 }), deep({ at: { k: -1 }, b: p(), z: 1.0 }));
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
const widen = (v) => __convert_24(v);
const nested = (v) => __convert_25(v);
const optional = (v) => __convert_27(v);
console.log(widen(rex), widen({ name: "a" }), nested({ pet: rex, age: 1.0 }), nested({ pet: { name: "a" } }), optional({ id: 1.0 }), optional(rex));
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
    return Array.isArray(v) ? __convert_9(v) : typeof v === "object" && v !== null ? __convert_8(v) : typeof v === "function" ? __convert_6(v) : v;
}
function __convert_6(f) {
    return () => __convert_7(f());
}
function __convert_7(v) {
    return { x: v.x };
}
function __convert_8(v) {
    return { x: v.x };
}
function __convert_9(v) {
    return v.map(__convert_10);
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
    return v.at.k === 1 ? __convert_18(v) : __convert_17(v);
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
    return { name: v.name };
}
function __convert_25(v) {
    return { pet: __convert_26(v.pet) };
}
function __convert_26(v) {
    return typeof v === "object" ? __convert_24(v) : v;
}
function __convert_27(v) {
    return { ...(Object.hasOwn(v, "name") && { name: v.name }) };
}
export {};

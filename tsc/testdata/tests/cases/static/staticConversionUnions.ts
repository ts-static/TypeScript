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

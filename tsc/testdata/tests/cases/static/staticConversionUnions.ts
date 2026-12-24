// Members that exclude each other are told apart by a difference that JavaScript can observe.

type X = { x: double };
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
const called = (v: Less) => match(v, (f: () => X) => f(), rest => rest);
console.log(called(convert(o)), called(convert([o])), called(f), called(convert("text")), called(convert(null)), called(convert(undefined)));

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
type Dog = { name: string; bark: string };
type Cat = { name: string; purr: string };
type Animal = { name: string };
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

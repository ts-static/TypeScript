// A value that belongs to several members of the source belongs to the first one. Tuples and dictionaries are told
// apart like records, by their contents.

type D<T> = { [key: string]: T };
type X = { n: double };
type XY = { n: 1 };
type XZ = { n: 2; z: string };
const xy: XY = { n: 1 }; // Shows as `1` if it becomes an X, and as `1n` otherwise
const xz: XZ = { n: 2, z: "s" };

// Tuples of different lengths.
const longer = (v: ["a"] | ["a", XY]): ["a"] | ["a", X] => v;
const optional = (v: [XY, (string | undefined)?] | [XY, double]): [X, double] | [XY, (string | undefined)?] => v;
const optionalLast = (v: [1.0, XY] | [1.0, (XY | undefined)?, XY?]): [1.0, X] | [1.0, (XY | undefined)?, XY?] => v;
const rest = (v: [XY, ...XY[]] | []): [X, ...X[]] | [] => v;
const restOrNot = (v: [XY, XY] | [XY, ...XY[]]): [X, X] | [XY, ...XY[]] => v;
console.log(longer(["a"]), longer(["a", xy]));
console.log(optional([xy]), optional([xy, "s"]), optional([xy, undefined]), optional([xy, 1.0]));
console.log(optionalLast([1.0]), optionalLast([1.0, xy]), optionalLast([1.0, undefined, xy]), optionalLast([1.0, xy, xy]));
console.log(rest([]), rest([xy]), rest([xy, xy]));
console.log(restOrNot([xy]), restOrNot([xy, xy]), restOrNot([xy, xy, xy]));

// Elements that differ only for some values.
type Left = { x: double };
type Both = { x: double; y: string };
type Maybe = { x: double; y?: string };
const both: Both = { x: 1.0, y: "s" };
const left: Left = { x: 1.0 };
const elements = (v: [Maybe, 1.0] | [{ y: string; x?: double }, double]): [Left, 1.0] | [{ y: string }, double] => v;
console.log(elements([both, 1.0]), elements([both, 2.0]), elements([left, 1.0]), elements([{ y: "s" }, 1.0]));
const restElements = (v: [1.0, ...Maybe[]] | [double, ...{ y: string; x?: double }[]]): [1.0, ...Left[]] | [double, ...{ y: string }[]] => v;
console.log(restElements([1.0]), restElements([1.0, both, left]), restElements([1.0, both, { y: "s" }]), restElements([2.0, both]));

// Tuples and arrays.
const tupleFirst = (v: [XY, XY] | XY[]): [X, X] | XY[] => v;
const arrayFirst = (v: Maybe[] | [{ y: string }, Both]): Left[] | [{ y: string }, Both] => v;
console.log(tupleFirst([xy]), tupleFirst([xy, xy]), arrayFirst([]), arrayFirst([both, left]), arrayFirst([{ y: "s" }, both]));
const shorter = (v: (1.0 | Both)[] | [1.0, XZ]): (1.0 | { y: string })[] | [1.0, XZ] => v;
console.log(shorter([both]), shorter([1.0, both]), shorter([1.0, xz]));
// The first member takes every value of the second one.
const never = (v: D<string | undefined>[] | [{ q?: string; r?: string }?]): [{ q?: string }?] | D<string | undefined>[] => v;
const neverInside = (v: (D<string | undefined>[] | [{ q?: string; r?: string }?])[]): ([{ q?: string }?] | D<string | undefined>[])[] => v;
console.log(never([{ q: "s", r: "s" }]), neverInside([[{ q: "s", r: "s" }]]));

// The parts of a tuple with a union of literals.
const parts = (v: ["a" | "b", XY]): ["a", X] | ["b", XY] => v;
const nestedParts = (v: { p: ["a" | "b", XY]; n: 1.0 }): { p: ["a", X] | ["b", XY] } => v;
console.log(parts(["a", xy]), parts(["b", xy]), nestedParts({ p: ["b", xy], n: 1.0 }));

// Dictionaries.
const values = (v: D<Maybe> | D<{ y: string; x?: double }>): D<Left> | D<{ y: string }> => v;
console.log(values({}), values({ a: both, b: left }), values({ a: both, b: { y: "s" } }));

// Dictionaries and records.
const dictionaryFirst = (v: D<XY> | { a: XY | XZ; b?: 1.0 }): D<X> | { a: XY | XZ; b?: 1.0 } => v;
const recordFirst = (v: { a: XY; b?: XY } | D<XY>): { a: X; b?: X } | D<XY> => v;
const optionalFirst = (v: { a: 1.0; b?: XY } | D<XY | 1.0>): { a: 1.0; b?: X } | D<XY | 1.0> => v;
console.log(dictionaryFirst({ a: xy }), dictionaryFirst({ a: xz }), dictionaryFirst({ a: xy, b: 1.0 }), dictionaryFirst({ c: xy }));
const more: D<XY> = { a: xy, c: xy };
const moreValues: D<XY | 1.0> = { a: 1.0, b: xy, c: 1.0 };
console.log(recordFirst({ a: xy }), recordFirst({ a: xy, b: xy }), recordFirst(more), recordFirst({ b: xy }));
console.log(optionalFirst({ a: 1.0 }), optionalFirst({ a: 1.0, b: xy }), optionalFirst({ a: 1.0, b: 1.0 }), optionalFirst({ b: xy }), optionalFirst(moreValues));

// Dictionaries that also declare properties.
type With<K, T> = { kind: K; [key: string]: K | T };
const declared = (v: With<"a", XY> | With<"a" | "b", XY | XZ>): With<"a", X | "a"> | With<"a" | "b", XY | XZ> => v;
const declaredFirst = (v: { kind: "a"; p: XY } | With<"a", XY>): { kind: "a"; p: X } | With<"a", XY> => v;
console.log(declared({ kind: "a", p: xy }), declared({ kind: "b", p: xy }), declared({ kind: "a", p: xz }));
const moreDeclared: With<"a", XY> = { kind: "a", p: xy, q: xy };
console.log(declaredFirst({ kind: "a", p: xy }), declaredFirst(moreDeclared), declaredFirst({ kind: "a" }));

// Inside other values, where a member can lack the tested property.
const inside = (v: { p: D<XY> } | { p: D<XY | 1.0>; n: 1.0 } | { n: 1.0; q: [XY] } | { n: 1.0; q: [XY, XY] }): { p: D<X> } | { n: 1.0; q: [X] } | { n: 1.0 } => v;
console.log(inside({ p: { a: xy } }), inside({ p: { a: 1.0 }, n: 1.0 }), inside({ n: 1.0, q: [xy] }), inside({ n: 1.0, q: [xy, xy] }));

export {};

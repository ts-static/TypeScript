// An optional property accepts `undefined`, and is left out then. A required one has to be present, also if it is `undefined`.

const note = (s: string, b: boolean): { note?: string } => ({ note: b ? s : undefined });
console.log(note("s", true), note("s", false));
const over = (o: { y?: double }): { y: double } => ({ y: 1.5, ...o });
console.log(over({}), over({ y: undefined }), over({ y: 2.5 }));

// `y?: T | undefined` means the same as `y?: T`.
type Y = { y?: double | undefined };
const y: { y?: double } = ((v: Y): Y => v)({ y: undefined });
const { y: read = 1.5 } = y;
console.log(y, read, { y: undefined } === y);
type Always = { y?: undefined; x: double };
const always: Always = { y: undefined, x: 1.5 };
console.log(always);
const partial: Partial<{ y: double | undefined }> = { y: undefined };
const required: Required<Y> = { y: 1.5 };
type Partial<T> = { [K in keyof T]?: T[K] };
type Required<T> = { [K in keyof T]-?: T[K] };
console.log(partial, required);

// Inside of other values, and in functions.
const nested = (v: { a: { y: double | undefined; z: 1 }[] }): { a: { y?: double }[] } => v;
console.log(nested({ a: [{ y: undefined, z: 1 }, { y: 1.5, z: 1 }] }));
const call = (f: (v: { y: double | undefined }) => { y?: double }): { y?: double } => f({ y: undefined });
console.log(call((v: { y?: double }): { y: double | undefined } => ({ y: v.y })));
const inUnion = (v: { k: "a"; y: double | undefined } | { k: "b"; y: string }): { k: "a"; y?: double } | { k: "b"; y: string } => v;
console.log(inUnion({ k: "a", y: undefined }), inUnion({ k: "a", y: 1.5 }), inUnion({ k: "b", y: "y" }));
const chosen = (v: { y: "a" | "b" | undefined; z: 1 }): { y: "a"; z: 1 } | { y?: "b" } => v;
console.log(chosen({ y: undefined, z: 1 }), chosen({ y: "a", z: 1 }), chosen({ y: "b", z: 1 }));
const kept = (v: { y: undefined; z: 1 } | { y?: double }): { y: undefined } | { y?: double } => v;
console.log(kept({ y: undefined, z: 1 }), kept({}), kept({ y: 1.5 }));
// `r` is never present in a value of the first member.
const never = (v: { p?: double; r?: undefined } | { p?: string; r: "c" }): { p?: double; r?: undefined } | { p?: string } => v;
console.log(never({ r: "c" }), never({ p: "p", r: "c" }), never({ p: 1.5 }), never({ r: undefined }));

// The entries of a dictionary are left out, unless its type mentions `undefined`.
type Doubles = { [key: string]: double };
const entries = (v: { a: double | undefined; b?: double }): Doubles => v;
console.log(entries({ a: undefined }), entries({ a: 1.5, b: 2.5 }));
const all = (v: { [key: string]: double | undefined }): Doubles => v;
console.log(all({ a: undefined, b: 1.5 }));
const entry = (v: { a: double | undefined; [key: string]: double | undefined }): { a?: double } => v;
console.log(entry({ a: undefined }), entry({ a: 1.5, b: 1.5 }));
const keeps = (v: { a: double | undefined }): { [key: string]: double | undefined } => v;
console.log(keeps({ a: undefined }), { a: undefined });

// Generic code, where a type argument can contain `undefined`.
type Box<T> = { y?: T };
const box = <T>(v: T): Box<T> => ({ y: v });
console.log(box<double | undefined>(undefined), box<double | undefined>(1.5), box("s"));
const unbox = (v: Box<double | undefined>): Box<double> => v;
console.log(unbox({ y: undefined }));
const wide = (v: { y: double | undefined; z: 1 }): { y?: double } => v;
const boxFunction = <T>(f: () => T): Box<() => T> => ({ y: f });
console.log(wide({ y: undefined, z: 1 }), boxFunction(() => 1.5).y?.());

// A match agrees with the conversions.
const isUndefined = <T>(v: T) => match(v, (o: { y: undefined }) => o, rest => "rest");
console.log(isUndefined({ x: 2.5 }), isUndefined({ y: undefined, x: 2.5 }), isUndefined({ y: 1.5 }));
const orUndefined = <T>(v: T) => match(v, (o: { y: double | undefined }) => o, rest => "rest");
console.log(orUndefined({ x: 2.5 }), orUndefined({ y: undefined, x: 2.5 }), orUndefined({ y: 1.5 }), orUndefined({ y: "y" }));
const isOptional = <T>(v: T) => match(v, (o: { y?: double }) => o, rest => "rest");
console.log(isOptional({ x: 2.5 }), isOptional({ y: undefined, x: 2.5 }), isOptional({ y: 1.5 }), isOptional({ y: "y" }));
const isDoubles = <T>(v: T) => match(v, (o: Doubles) => o, rest => "rest");
console.log(isDoubles({ a: undefined, b: 1.5 }), isDoubles({ a: "a" }));
const states = (v: { y: double | undefined } | { x: 1 }) => match(v, (o: { y: double }) => "double", (o: { y: undefined }) => "undefined", rest => "missing");
console.log(states({ y: 1.5 }), states({ y: undefined }), states({ x: 1 }));
const first = (v: { x: { w: 1.5 } | double } | null) => match(v, (o: { x: double } | { y: undefined }) => o, rest => "rest");
console.log(first({ x: 2.5 }), first({ x: { w: 1.5 } }));

export {};

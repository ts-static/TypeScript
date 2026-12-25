// A pattern with a computed key reads the same value as `v[k]`: one with the type of the entries, also if it finds a known key.
type One = { a: 1; [key: string]: double };
const one: One = { a: 1, b: 2 };
const key: string = "a";

// Default values, nested patterns and all places of a pattern
const byDefault = (v: One, k: string): double => { const { [k]: x = 0.5 } = v; return x; };
console.log(byDefault(one, "a"), byDefault(one, "b"), byDefault(one, "z")); // 1 2 0.5
const nested = (v: { v: One }[], k: string): double | undefined => { const [{ v: { [k]: x } } = { v: one }] = v; return x; };
console.log(nested([{ v: { a: 1 } }], "a"), nested([], "b")); // 1 2
const optional = (v: { v?: One }, k: string): double | undefined => { const { v: { [k]: x } = one } = v; return x; };
console.log(optional({ v: { a: 1 } }, "a"), optional({}, "a")); // 1 1
const parameter = ({ [key]: x }: One): double | undefined => x;
const handler = (v: One | null, k: string): double => match(v, (n: null) => 0.0, ({ [k]: x = 0.0 }: One) => x);
console.log(parameter(one), handler(one, "a")); // 1 1
for (const { [key]: x } of [one]) console.log(x); // 1
const two = (v: One, k: string, l: string) => { const { [k]: x, [l]: y = 0.25 } = v; return [x, y]; };
console.log(two(one, "a", "a"), two(one, "z", "z")); // [ 1, 1 ] [ undefined, 0.25 ]
const fewNames = (v: { a: 1; b: double; c: double }, k: "a" | "b") => { const { [k]: x, c } = v; return [`${x}`, `${c}`]; };
console.log(fewNames({ a: 1, b: 2, c: 3 }, "a")); // [ '1', '3' ]
class C { d: One; constructor(d: One) { this.d = d; } }
const inClass = (c: C, k: string) => { const { d: { [k]: x } } = c; return x; };
console.log(inClass(new C(one), "a")); // 1

// Records in the entries lose the properties that their type doesn't declare.
type Small = { a: { x: 1; y: bigint }; [key: string]: { x: double } };
const small: Small = { a: { x: 1, y: 2 }, b: { x: 3 } };
const whole = (v: Small, k: string): { x: double } | undefined => { const { [k]: r } = v; return r; };
const inner = (v: Small, k: string): double => { const { [k]: { x } = { x: 0.5 } } = v; return x; };
const innerRest = (v: Small, k: string) => { const { [k]: { ...r } = { x: 0.5 } } = v; return r; };
console.log(whole(small, "a"), whole(small, "b"), inner(small, "a"), inner(small, "b"), inner(small, "z"), innerRest(small, "a"));

// Unions, `decimal`, and keys that a template describes
const union = (v: One | { b: string; [key: string]: string }, k: string) => { const { [k]: x } = v; return x; };
console.log(union({ a: 1 }, "a"), union({ b: "x" }, "b")); // 1 x
const exact = (v: { a: 1; b: 2.5; [key: string]: decimal }, k: string) => { const { [k]: x } = v; return x; };
console.log(exact({ a: 1, b: 2.5 }, "a") === 1, exact({ a: 1, b: 2.5 }, "b") === 2.5, exact({ a: 1, b: 2.5 }, "z")); // true true undefined
const template = (v: { a1: 1; b: "s"; [key: `a${string}`]: double }, k: `a${string}`) => { const { [k]: x } = v; return x; };
console.log(template({ a1: 1, b: "s" }, "a1")); // 1

// Generic code, where reads with `[]` convert a known key too
const g1 = <T extends { v: One }>(v: T, k: string) => { const { v: { [k]: x } } = v; return [x, v.v[k]]; };
const g2 = <T extends One>(v: T, k: string) => { const { [k]: x } = v; return [x, v[k]]; };
const g3 = <T extends Small>(v: T, k: string) => { const { [k]: x } = v; return [x, v[k]]; };
const g4 = <T extends { v: Small }>(v: T, k: string) => { const { v: { [k]: { x } = { x: 0.5 } } } = v; return x; };
console.log(g1({ v: one }, "a"), g2(one, "a"), g2(one, "b"), g3(small, "a"), g3(small, "b"), g4({ v: small }, "a"), g4({ v: small }, "z"));
const g5 = <T extends { x: bigint }>(v: { a: T; [key: string]: { x: bigint } }, k: string) => { const { [k]: x } = v; return [x, v[k]]; };
const g6 = <T>(v: { a: 1; [key: string]: T | double }, k: string) => { const { [k]: x } = v; return x; };
console.log(g5({ a: { x: 1, y: 2 } }, "a"), g6<string>({ a: 1, b: "b" }, "a"), g6<string>({ a: 1, b: "b" }, "b")); // … 1 b

// Functions get the labels that their variable needs.
type S = () => string;
type B = () => bigint;
const show = (f: S | B | undefined): string => match(f, (g: S) => "S " + g(), (g: B) => `B ${g()}`, (u: undefined) => "none");
type Functions = { b: B; [key: string]: S | B };
const functions: Functions = { b: () => 1, s: () => "s", c: () => 2 };
const label = (v: Functions, k: string) => { const { [k]: f } = v; return show(f); };
const labelByDefault = (v: Functions, k: string) => { const { [k]: f = (): string => "default" } = v; return show(f); };
for (const k of ["b", "s", "c", "z"]) console.log(label(functions, k), labelByDefault(functions, k), show(functions[k]));
type InRecord = { b: { f: B; x: 1 }; [key: string]: { f: S | B } };
const inRecord: InRecord = { b: { f: () => 1, x: 1 }, s: { f: () => "s" } };
const labelInside = (v: InRecord, k: string) => { const { [k]: r } = v; return show(r?.f); };
const labelNested = (v: InRecord, k: string) => { const { [k]: { f } = { f: (): string => "default" } } = v; return show(f); };
for (const k of ["b", "s", "z"]) console.log(labelInside(inRecord, k), labelNested(inRecord, k));
// `t` tells the members apart, so their functions have no labels until a variable needs them.
type Tagged = { t: "a"; [key: string]: "a" | B } | { t: "b"; [key: string]: "b" | S };
const tagged = (v: Tagged, k: string): string => { const { [k]: f } = v; return match(f, (g: B) => "bigint", (g: S) => "string", o => "other"); };
console.log(tagged({ t: "a", f: () => 1 }, "f"), tagged({ t: "b", f: () => "s" }, "f"), tagged({ t: "b" }, "t")); // bigint string other
const ofRecord = (v: { a: B; b: S; c: bigint }, k: "a" | "b") => { const { [k]: x, c } = v; return show(x); };
console.log(ofRecord({ a: () => 1, b: () => "b", c: 1 }, "a"), ofRecord({ a: () => 1, b: () => "b", c: 1 }, "b")); // B 1 S b
const inVersion = <T>(v: { t: { v: T }; [key: string]: { v: T | S } }, k: string, d: { v: T | S }): T | S => { const { [k]: x = d } = v; return x.v; };
const forVersion: { t: { v: B }; [key: string]: { v: B | S } } = { t: { v: () => 5 }, s: { v: () => "s" } };
for (const k of ["t", "s", "z"]) console.log(show(inVersion<B>(forVersion, k, { v: () => 6 }))); // B 5, S s, B 6

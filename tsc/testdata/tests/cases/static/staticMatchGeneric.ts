// In generic code, the contents of a value decide, in the same way for every T.

const primitive = <T>(v: T): string => match(v, (s: string) => "string " + s, (d: double) => "double", (n: null) => "null", rest => "other");
console.log(primitive("a"), primitive(1.5), primitive(null), primitive(3), primitive(true), primitive([]), primitive(undefined));
const literals = <T>(v: T) => match(v, (s: "a" | 1 | true) => "literal", rest => "other");
console.log(literals("a"), literals(1), literals(true), literals("b"), literals(1.0), literals(false));

// A literal is converted where it is written, if the constraint asks for it.
const isDouble = <T extends double | string>(v: T): boolean => match(v, (d: double) => true, rest => false);
console.log(isDouble(3), isDouble(3.0), isDouble("s"));

// The values that are left.
const known = <T>(v: T) => match(v, (n: null) => "none", rest => rest);
const x: "none" | { x: double } = known<{ x: double } | null>({ x: 1.0 });
console.log(x, known<{ x: double } | null>(null));
const same = <T>(v: T): T => match(v, (s: string) => v, rest => rest);
const covered = <T extends double | string>(v: T): string => match(v, (s: string) => s, (d: double) => "double");
const together = <T extends double | string>(v: T): string => match(v, (s: double | string) => "both");
const twice = <T>(v: T): T => match(v, (s: string) => v, (n: null) => v, rest => rest);
const asDouble = <T extends double | string>(v: T): double => match(v, (s: string) => 0.0, rest => rest / 2);
console.log(same("s"), same(1.5), covered("s"), covered(3), together("s"), twice(null), twice([1]), asDouble(3), asDouble("s"));
const written = <T>(v: Unmatched<T, null>): T => v;
const passed = <T>(v: T) => match(v, (n: null) => "null", rest => written<T>(rest));
console.log(passed(null), passed("s"));

// Records and arrays receive only what the handler declares, in depth.
const record = <T>(v: T) => match(v, (o: { x: string; in?: { y: double } }) => o, rest => "other");
console.log(record({ x: "x", z: 1 }), record({ x: "x", in: { y: 1.5, z: 1 } }), record({ x: "x", in: { y: "y" } }), record({ x: 1 }), record([]), record(null));
const list = <T>(v: T) => match(v, (l: { x: string }[]) => l, (l: [double, ...string[]]) => l, rest => "other");
console.log(list([{ x: "x", y: 1 }]), list([]), list([1.5]), list([1.5, "s"]), list({ x: "x" }));
const dictionary = <T>(v: T) => match(v, (d: { [key: string]: double }) => d, rest => "other");
console.log(dictionary({ a: 1.5, b: 2.5 }), dictionary({ a: 1.5, b: "b" }), dictionary({}), dictionary([]));
const choice = <T>(v: T) => match(v, (o: { a: string } | { b: string } | string) => o, rest => "other");
console.log(choice({ b: "b", c: 1 }), choice({ a: "a", b: "b" }), choice("s"), choice({ c: 1 }));
type Tree = { value: double; children?: Tree[] };
const tree = <T>(v: T) => match(v, (t: Tree) => t, rest => "other");
console.log(tree({ value: 1.0, children: [{ value: 2.0, name: "dropped" }] }), tree({ value: 1.0, children: [{ value: "s" }] }));

// A value can have properties that its constraint doesn't declare.
const undeclared = <T extends { x: 1 }>(v: T) => match(v, (o: { x: 1; y: string }) => o, (o: { x: 1; z?: string }) => o, rest => "other");
console.log(undeclared({ x: 1, y: "y", w: 1 }), undeclared({ x: 1 }), undeclared({ x: 1, z: 1 }), undeclared({ x: 1, z: "z" }));
const all = <T extends { x: 1 }>(v: T) => match(v, (o: { x: 1 }) => o);
console.log(all({ x: 1, y: 1 }));
const anything = <T extends {}>(v: T) => match(v, (s: string) => "string", rest => "other");
console.log(anything("s"), anything({}));

// So a value can fit several members of the constraint, and becomes the first one that it fits.
const several = <T extends { x: string } | { y: double }>(v: T) => match(v, (o: { x: string } | { y: double }) => o);
console.log(several({ x: "x", z: 1 }), several({ y: 1.5, x: 1 }), several({ y: 1.5, x: "x" }));
const joined = <T extends { x: string } | { y: double }>(v: T) => match(v, (o: { x?: string; y?: double }) => o, rest => "other");
console.log(joined({ y: 1.5, x: 1 }), joined({ y: 1.5, z: 1 }), joined({ y: 1.5, x: "x" }));

// Only a part of the value has type T.
const beside = <T>(v: { a: T; k: string | double }) => match(v, (o: { k: string }) => o.k, rest => rest.k / 2);
console.log(beside({ a: 1, k: "k" }), beside({ a: "a", k: 3.0 }));
const inside = <T>(v: { x: T } | { x: string; y: string }) => match(v, (o: { x: string }) => o, rest => "other");
console.log(inside({ x: "x" }), inside({ x: 1 }), inside<double>({ x: "x", y: "y" }));
const part = <T>(v: { x: T }): { x: T } => match(v, (o: { x: string }) => v, rest => rest);
console.log(part({ x: "x" }), part({ x: 1 }));
const empty = <T>(v: T[]): T | "empty" => match(v, (e: []) => "empty", ([first]: [T, ...T[]]) => first);
console.log(empty([]), empty([1.5, 2.5]));
const strings = <T>(v: T[]) => match(v, (l: string[]) => "strings", rest => "other");
console.log(strings(["a"]), strings<double | string>(["a", 1.5]), strings([]));
const orT = <T>(v: T | string) => match(v, (s: string) => "string", rest => rest);
console.log(orT("s"), orT(1.5));
const missing = <T>(v: { x: T } | { y: T }) => match(v, (o: { x: string | undefined }) => "x", rest => "other");
console.log(missing({ x: undefined }), missing({ y: 1 }), missing<undefined>({ y: undefined }));

// In the default value of a parameter.
const withDefault = <T extends double | string | boolean | undefined>(v: T, result: boolean = match(v, (d: double) => true, rest => false)): boolean => result;
console.log(withDefault(1.5), withDefault("s"));

// `Unmatched` leaves out members if that changes no labels. In `Same`, the function without `null` has the same label.
type F = () => string;
type G = () => double;
type H = () => boolean;
type Same = F | G | null;
const call = (v: F | G) => match(v, (f: F) => f(), g => g() + 1.0);
const callKnown = (v: Same) => match(known<Same>(v), (s: "none") => s, rest => call(rest));
console.log(callKnown(() => "f"), callKnown(() => 1.5), callKnown(null));
type Changed = { k: "a"; f: F } | { k: string; f: G } | { k: string; f: H };
const cut = <T>(v: T) => match(v, (o: { k: "a" }) => "a", rest => rest);
const callChanged = (v: Changed): string => match(cut<Changed>(v), (s: "a") => s,
    (o: { k: "a"; f: F }) => "F", (o: { f: G }) => `G ${o.f()}`, (o: { f: H }) => `H ${o.f()}`);
console.log(callChanged({ k: "a", f: () => "f" }), callChanged({ k: "b", f: () => 1.5 }), callChanged({ k: "b", f: () => true }));

export {};

// `match` judges data by its contents where the types don't decide.

// Records.
const contents = (v: { x: bigint }) => match(v, (o: { x: 1 }) => o, rest => rest.x + 1);
console.log(contents({ x: 1 }), contents({ x: 2 }));
const staysPossible = (v: { x: bigint }) => match(v, (o: { x: 1 }) => "one", (o: { x: bigint }) => "bigint");
console.log(staysPossible({ x: 1 }), staysPossible({ x: 2 }));
const drops = (v: { x: string | double; y: double }) => match(v, (o: { x: string }) => o, rest => rest);
console.log(drops({ x: "a", y: 1.0 }), drops({ x: 1.0, y: 1.0 }));
const deep = (v: { a: { b: string | double | null }; c: bigint } | string) => match(v, (o: { a: { b: double } }) => o.a.b, rest => "other");
console.log(deep({ a: { b: 1.5 }, c: 1 }), deep({ a: { b: "b" }, c: 1 }), deep({ a: { b: null }, c: 1 }), deep("s"));

// A property of the wrong type isn't dropped, unlike one that isn't declared.
const wrongOptional = (v: { x: 1; y: string | double } | string) => match(v, (o: { x: 1; y?: string }) => o, rest => rest);
console.log(wrongOptional({ x: 1, y: "y" }), wrongOptional({ x: 1, y: 2.0 }), wrongOptional("s"));
const nothingInCommon = (v: { x: 1 } | string) => match(v, (o: { y?: string }) => o, s => s);
console.log(nothingInCommon({ x: 1 }), nothingInCommon("s"));

// A missing property doesn't fit `undefined`, but `undefined` fits an optional property.
const missing = (v: { x: undefined } | { y: 1 } | string) => match(v, (o: { x: string | undefined }) => o, rest => rest);
console.log(missing({ x: undefined }), missing({ y: 1 }), missing("s"));
const maybeMissing = (v: { x?: string | double; y: 1 }) => match(v, (o: { x: string | undefined }) => o, rest => rest);
console.log(maybeMissing({ y: 1 }), maybeMissing({ x: "x", y: 1 }), maybeMissing({ x: 1.0, y: 1 }));
const isUndefined = (v: { x: string | double | undefined }) => match(v, (o: { x?: string }) => o, rest => rest);
console.log(isUndefined({ x: undefined }), isUndefined({ x: "x" }), isUndefined({ x: 1.0 }));
const required = (v: { x?: string }) => match(v, (o: { x: string }) => o.x, (o: {}) => "none");
console.log(required({}), required({ x: "x" }));

// Several members without a discriminant.
type Shape = { radius: string | double; name: string } | { side: double; name: string | double } | null;
const shape = (v: Shape) => match(v,
    (o: { radius: double }) => o.radius,
    (o: { name: string }) => o.name,
    rest => rest);
console.log(shape({ radius: 1.0, name: "circle" }), shape({ radius: "1", name: "text" }), shape({ side: 1.0, name: "square" }), shape({ side: 1.0, name: 2.0 }), shape(null));

// Arrays and tuples.
const elements = (v: (string | double)[]) => match(v, (list: string[]) => list.length, rest => rest);
console.log(elements([]), elements(["a", "b"]), elements(["a", 1.0]));
const emptyFits = (v: string[] | double[]) => match(v, (list: string[]) => "strings", rest => rest);
console.log(emptyFits([]), emptyFits(["a"]), emptyFits([1.0]));
const empty = (v: string[]) => match(v, (list: []) => "empty", ([first, ...others]: [string, ...string[]]) => first);
console.log(empty([]), empty(["a"]), empty(["b", "c"]));
const notEmpty = (v: string[]) => match(v, (list: []) => "empty", rest => { const [first] = rest; return first; });
console.log(notEmpty([]), notEmpty(["a"]));
const lastOne = (v: double[]) => match(v, (list: [double, double, ...double[]]) => "more", (list: [double]) => "one", rest => rest);
console.log(lastOne([]), lastOne([1.0]), lastOne([1.0, 2.0]), lastOne([1.0, 2.0, 3.0]));
const nonEmpty = (v: string[]) => match(v, ([first]: [string, ...string[]]) => first, (list: []) => "empty");
console.log(nonEmpty([]), nonEmpty(["a"]));
const byLength = (v: string[]) => match(v, (list: [string, string]) => "two", rest => rest);
console.log(byLength([]), byLength(["a"]), byLength(["a", "b"]), byLength(["a", "b", "c"]));
const pair = (v: [string | double, string | double]) => match(v, ([a, b]: [string, double]) => a, rest => "other");
console.log(pair(["a", 1.0]), pair(["a", "b"]), pair([1.0, 1.0]));
const records = (v: { x: string | double; y: 1 }[]) => match(v, (list: { x: double }[]) => list, rest => "other");
console.log(records([{ x: 1.0, y: 1 }, { x: 2.0, y: 1 }]), records([{ x: 1.0, y: 1 }, { x: "x", y: 1 }]));

// Dictionaries.
type Dictionary = { [key: string]: string | double };
const dictionary = (v: Dictionary) => match(v, (o: { [key: string]: string }) => "strings", (o: { port: double; host?: string }) => o, rest => "other");
console.log(dictionary({}), dictionary({ a: "a" }), dictionary({ port: 1.0, a: "a" }), dictionary({ port: 1.0, host: "h" }), dictionary({ port: 1.0, host: 2.0 }), dictionary({ a: 1.0 }));
const toDictionary = (v: { x: string | double; y?: string }) => match(v, (o: { [key: string]: string }) => o, rest => "other");
console.log(toDictionary({ x: "x" }), toDictionary({ x: "x", y: "y" }), toDictionary({ x: 1.0, y: "y" }));
const inherited = (v: { [key: string]: string }) => match(v, (o: { toString: string }) => o, rest => "other");
console.log(inherited({}), inherited({ toString: "s" }));

// A record with several literals is split, so that the handlers can cover it one by one.
type Tagged = { kind: "a" | "b" | "c"; x: double };
const split = (v: Tagged) => match(v, (o: { kind: "a" }) => "a", (o: { kind: "b"; x: double }) => o.x, rest => rest.kind);
const rest: "a" | "c" | double = split({ kind: "c", x: 1.0 });
console.log(split({ kind: "a", x: 1.0 }), split({ kind: "b", x: 2.0 }), rest);
const covered = (v: { x: string | double }) => match(v, (o: { x: string }) => o.x, (o: { x: double }) => o.x);
console.log(covered({ x: "x" }), covered({ x: 1.0 }));
const both = (v: { x: string | double } | null) => match(v, (o: { x: string } | { x: double }) => o, n => n);
console.log(both({ x: "x" }), both({ x: 1.0 }), both(null));
const optional = (v: { x?: string; y: 1 }) => match(v, (o: { x: string }) => o.x, rest => rest);
console.log(optional({ x: "x", y: 1 }), optional({ y: 1 }));

// A `bigint` literal isn't a `double`.
const numbers = (v: { x: 3 | 1.5 | string }) => match(v, (o: { x: double }) => o.x / 2, rest => rest.x);
console.log(numbers({ x: 1.5 }), numbers({ x: 3 }), numbers({ x: "x" }));
const eitherKind = (v: 3 | string) => match(v, (n: double | bigint) => n, rest => rest);
console.log(eitherKind(3), eitherKind("s"));
const eitherRecord = (v: { x: 3 }) => match(v, (o: { x: double | string } | { x: bigint }) => o);
console.log(eitherRecord({ x: 3 }));
const manyNumbers = (v: (3 | 4 | 1.5 | string)[]) => match(v, (list: double[]) => list, rest => rest);
console.log(manyNumbers([3, 1.5, 4]), manyNumbers([3, "x"]));
const eitherNumber = (v: { x: bigint | string }) => match(v, (o: { x: 1 | "x" }) => o.x, rest => "other");
console.log(eitherNumber({ x: 1 }), eitherNumber({ x: "x" }), eitherNumber({ x: 2 }));

// The type of a handler is a union. The types choose a member if they can, and the contents otherwise.
type Whole = { x: string; y: double } | { x: string | double; y: double };
type Either = { x: string } | { x: string | double; y: double };
const byTypes = (v: { x: string; y: double } | { x: string | double; y: string | double }) => match(v, (o: Whole) => o, rest => "other");
console.log(byTypes({ x: "x", y: 1.0 }), byTypes({ x: "x", y: "y" }), byTypes({ x: 1.0, y: 1.0 }), byTypes({ x: 1.0, y: "y" }));
const byContents = (v: { x: string | double; y: string | double }) => match(v, (o: Either) => o, rest => "other");
console.log(byContents({ x: "x", y: 1.0 }), byContents({ x: 1.0, y: 1.0 }), byContents({ x: 1.0, y: "y" }));
const inside = (v: { a: { x: string | double; y: string | double }[] }) => match(v, (o: { a: Either[] }) => o, rest => "other");
console.log(inside({ a: [{ x: "x", y: 1.0 }, { x: 1.0, y: 1.0 }] }), inside({ a: [{ x: 1.0, y: "y" }] }));

// Functions in data are judged by their types.
const withFunction = (v: { x: string | double; f: () => double }) => match(v, (o: { x: string; f: () => double }) => o.f(), rest => rest.x);
console.log(withFunction({ x: "x", f: () => 1.5 }), withFunction({ x: 2.5, f: () => 1.5 }));
type Text = () => string;
type Size = () => double;
const text: Text = () => "text";
const size: Size = () => 2.5;
const labels = (v: { f: Text | Size; x: string | double }) => match(v, (o: { f: Text; x: string }) => o.f() + o.x, (o: { f: Size }) => o.f(), rest => "other");
console.log(labels({ f: text, x: "x" }), labels({ f: size, x: "x" }), labels({ f: text, x: 1.0 }));

// An array or a string isn't a record or another array, although TypeScript can assign it.
const kinds = (v: { x: string | string[] | { y: 1 } }) => match(v, (o: { x: {} }) => o, (o: { x: string[] }) => "array", rest => rest.x);
console.log(kinds({ x: { y: 1 } }), kinds({ x: ["x"] }), kinds({ x: "x" }));
const literalOrRecord = (v: string | { y: 1 }) => match(v, (o: "a" | {}) => "first", rest => rest);
console.log(literalOrRecord("a"), literalOrRecord({ y: 1 }), literalOrRecord("b"));
const absent = (v: { y?: true }) => match(v, (o: { y: true } | { x: null; y?: string }) => "first", rest => "rest");
console.log(absent({ y: true }), absent({}));

// The value is evaluated once.
const read = (): { x: bigint } => { console.log("read"); return { x: 1 }; };
console.log(match(read(), (o: { x: 1 }) => "one", rest => "other"));

export {};

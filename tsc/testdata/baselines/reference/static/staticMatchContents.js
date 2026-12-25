//// [tests/cases/static/staticMatchContents.ts] ////

//// [staticMatchContents.ts]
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
type Either = { x: string } | { x: string | double; y: double };
const byTypes = (v: { x: string; y: double } | { x: string | double; y: string | double }) => match(v, (o: Either) => o, rest => "other");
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


//// [staticMatchContents.js]
// `match` judges data by its contents where the types don't decide.
import { console as __console } from "./ts-static-runtime.mjs";
// Records.
const contents = (v) => v.x === 1n ? ((o) => o)(v) : (rest => rest.x + 1n)(v);
console.log(contents({ x: 1n }), contents({ x: 2n }));
const staysPossible = (v) => v.x === 1n ? ((o) => "one")(v) : ((o) => "bigint")(v);
console.log(staysPossible({ x: 1n }), staysPossible({ x: 2n }));
const drops = (v) => typeof v.x === "string" ? ((o) => o)(__convert_1(v)) : (rest => rest)(v);
console.log(drops({ x: "a", y: 1.0 }), drops({ x: 1.0, y: 1.0 }));
const deep = (v) => typeof v === "object" && typeof v.a.b === "number" ? ((o) => o.a.b)(__convert_2(v)) : (rest => "other")(v);
console.log(deep({ a: { b: 1.5 }, c: 1n }), deep({ a: { b: "b" }, c: 1n }), deep({ a: { b: null }, c: 1n }), deep("s"));
// A property of the wrong type isn't dropped, unlike one that isn't declared.
const wrongOptional = (v) => typeof v === "object" && typeof v.y === "string" ? ((o) => o)(v) : (rest => rest)(v);
__console.log(wrongOptional({ x: 1n, y: "y" }), wrongOptional({ x: 1n, y: 2.0 }), wrongOptional("s"));
const nothingInCommon = (v) => typeof v === "object" ? ((o) => o)(__convert_3(v)) : (s => s)(v);
__console.log(nothingInCommon({ x: 1n }), nothingInCommon("s"));
// A missing property doesn't fit `undefined`, but `undefined` fits an optional property.
const missing = (v) => typeof v === "object" && Object.hasOwn(v, "x") ? ((o) => o)(v) : (rest => rest)(v);
__console.log(missing({ x: undefined }), missing({ y: 1n }), missing("s"));
const maybeMissing = (v) => Object.hasOwn(v, "x") && typeof v.x === "string" ? ((o) => o)(__convert_4(v)) : (rest => rest)(v);
console.log(maybeMissing({ y: 1n }), maybeMissing({ x: "x", y: 1n }), maybeMissing({ x: 1.0, y: 1n }));
const isUndefined = (v) => v.x === void 0 || typeof v.x === "string" ? ((o) => o)(__convert_5(v)) : (rest => rest)(v);
console.log(isUndefined({ x: undefined }), isUndefined({ x: "x" }), isUndefined({ x: 1.0 }));
const required = (v) => typeof v.x === "string" ? ((o) => o.x)(v) : ((o) => "none")(v);
__console.log(required({}), required({ x: "x" }));
const shape = (v) => v !== null && typeof v.radius === "number" ? ((o) => o.radius)(__convert_6(v)) : v !== null && typeof v.name === "string" ? ((o) => o.name)(__convert_7(v)) : (rest => rest)(v);
__console.log(shape({ radius: 1.0, name: "circle" }), shape({ radius: "1", name: "text" }), shape({ side: 1.0, name: "square" }), shape({ side: 1.0, name: 2.0 }), shape(null));
// Arrays and tuples.
const elements = (v) => v.every(e => typeof e === "string") ? ((list) => BigInt(list.length))(v) : (rest => rest)(v);
console.log(elements([]), elements(["a", "b"]), elements(["a", 1.0]));
const emptyFits = (v) => v.every(e => typeof e === "string") ? ((list) => "strings")(v) : (rest => rest)(v);
console.log(emptyFits([]), emptyFits(["a"]), emptyFits([1.0]));
const empty = (v) => v.length <= 0 ? ((list) => "empty")(v) : (([first, ...others]) => first)(v);
__console.log(empty([]), empty(["a"]), empty(["b", "c"]));
const notEmpty = (v) => v.length <= 0 ? ((list) => "empty")(v) : (rest => { const [first] = rest; return first; })(v);
__console.log(notEmpty([]), notEmpty(["a"]));
const lastOne = (v) => v.length > 1 ? ((list) => "more")(v) : v.length > 0 ? ((list) => "one")(v) : (rest => rest)(v);
console.log(lastOne([]), lastOne([1.0]), lastOne([1.0, 2.0]), lastOne([1.0, 2.0, 3.0]));
const nonEmpty = (v) => v.length > 0 ? (([first]) => first)(v) : ((list) => "empty")(v);
__console.log(nonEmpty([]), nonEmpty(["a"]));
const byLength = (v) => v.length > 1 && v.length <= 2 ? ((list) => "two")(v) : (rest => rest)(v);
console.log(byLength([]), byLength(["a"]), byLength(["a", "b"]), byLength(["a", "b", "c"]));
const pair = (v) => typeof v["0"] === "string" && typeof v["1"] === "number" ? (([a, b]) => a)(v) : (rest => "other")(v);
__console.log(pair(["a", 1.0]), pair(["a", "b"]), pair([1.0, 1.0]));
const records = (v) => v.every(e => typeof e.x === "number") ? ((list) => list)(__convert_8(v)) : (rest => "other")(v);
console.log(records([{ x: 1.0, y: 1n }, { x: 2.0, y: 1n }]), records([{ x: 1.0, y: 1n }, { x: "x", y: 1n }]));
const dictionary = (v) => Object.entries(v).every(([k, e]) => typeof e === "string") ? ((o) => "strings")(v) : typeof v.port === "number" && (v.host === void 0 || typeof v.host === "string") ? ((o) => o)(__convert_10(v)) : (rest => "other")(v);
console.log(dictionary({}), dictionary({ a: "a" }), dictionary({ port: 1.0, a: "a" }), dictionary({ port: 1.0, host: "h" }), dictionary({ port: 1.0, host: 2.0 }), dictionary({ a: 1.0 }));
const toDictionary = (v) => typeof v.x === "string" ? ((o) => o)(v) : (rest => "other")(v);
console.log(toDictionary({ x: "x" }), toDictionary({ x: "x", y: "y" }), toDictionary({ x: 1.0, y: "y" }));
const inherited = (v) => typeof __get_1(v, "toString") === "string" ? ((o) => o)(__convert_11(v)) : (rest => "other")(v);
console.log(inherited({}), inherited({ toString: "s" }));
const split = (v) => v.kind === "a" ? ((o) => "a")(__convert_12(v)) : v.kind === "b" ? ((o) => o.x)(v) : (rest => rest.kind)(v);
const rest = split({ kind: "c", x: 1.0 });
console.log(split({ kind: "a", x: 1.0 }), split({ kind: "b", x: 2.0 }), rest);
const covered = (v) => typeof v.x === "string" ? ((o) => o.x)(v) : ((o) => o.x)(v);
__console.log(covered({ x: "x" }), covered({ x: 1.0 }));
const both = (v) => v !== null ? ((o) => o)(v) : (n => n)(v);
console.log(both({ x: "x" }), both({ x: 1.0 }), both(null));
const optional = (v) => typeof v.x === "string" ? ((o) => o.x)(__convert_13(v)) : (rest => rest)(v);
__console.log(optional({ x: "x", y: 1n }), optional({ y: 1n }));
// A `bigint` literal isn't a `double`.
const numbers = (v) => typeof v.x === "number" ? ((o) => o.x / 2)(v) : __convert_14((rest => rest.x)(v));
__console.log(numbers({ x: 1.5 }), numbers({ x: 3n }), numbers({ x: "x" }));
const eitherKind = (v) => typeof v === "bigint" ? ((n) => n)(v) : (rest => rest)(v);
__console.log(eitherKind(3n), eitherKind("s"));
const eitherRecord = (v) => ((o) => o)(v);
console.log(eitherRecord({ x: 3n }));
const manyNumbers = (v) => v.every(e => typeof e === "number") ? ((list) => list)(v) : (rest => rest)(v);
console.log(manyNumbers([3n, 1.5, 4n]), manyNumbers([3n, "x"]));
const eitherNumber = (v) => v.x === 1n || v.x === "x" ? ((o) => o.x)(v) : (rest => "other")(v);
console.log(eitherNumber({ x: 1n }), eitherNumber({ x: "x" }), eitherNumber({ x: 2n }));
const byTypes = (v) => typeof v.x === "string" || typeof v.y === "number" ? ((o) => o)(__convert_15(v)) : (rest => "other")(v);
console.log(byTypes({ x: "x", y: 1.0 }), byTypes({ x: "x", y: "y" }), byTypes({ x: 1.0, y: 1.0 }), byTypes({ x: 1.0, y: "y" }));
const byContents = (v) => typeof v.x === "string" || typeof v.y === "number" ? ((o) => o)(__convert_19(v)) : (rest => "other")(v);
console.log(byContents({ x: "x", y: 1.0 }), byContents({ x: 1.0, y: 1.0 }), byContents({ x: 1.0, y: "y" }));
const inside = (v) => v.a.every(e => typeof e.x === "string" || typeof e.y === "number") ? ((o) => o)(__convert_21(v)) : (rest => "other")(v);
console.log(inside({ a: [{ x: "x", y: 1.0 }, { x: 1.0, y: 1.0 }] }), inside({ a: [{ x: 1.0, y: "y" }] }));
// Functions in data are judged by their types.
const withFunction = (v) => typeof v.x === "string" ? ((o) => o.f())(v) : (rest => rest.x)(v);
console.log(withFunction({ x: "x", f: () => 1.5 }), withFunction({ x: 2.5, f: () => 1.5 }));
const text = () => "text";
const size = () => 2.5;
const labels = (v) => v.f.label === 0 && typeof v.x === "string" ? ((o) => o.f() + o.x)(v) : v.f.label === 1 ? ((o) => o.f())(__convert_25(v)) : (rest => "other")(v);
__console.log(labels(__convert_26({ f: text, x: "x" })), labels(__convert_27({ f: size, x: "x" })), labels(__convert_28({ f: text, x: 1.0 })));
// An array or a string isn't a record or another array, although TypeScript can assign it.
const kinds = (v) => typeof v.x === "object" && !Array.isArray(v.x) ? ((o) => o)(__convert_29(v)) : Array.isArray(v.x) ? ((o) => "array")(v) : (rest => rest.x)(v);
__console.log(kinds({ x: { y: 1n } }), kinds({ x: ["x"] }), kinds({ x: "x" }));
const literalOrRecord = (v) => v === "a" || typeof v === "object" ? ((o) => "first")(__convert_31(v)) : (rest => rest)(v);
__console.log(literalOrRecord("a"), literalOrRecord({ y: 1n }), literalOrRecord("b"));
const absent = (v) => v.y === true ? ((o) => "first")(v) : (rest => "rest")(v);
console.log(absent({ y: true }), absent({}));
// The value is evaluated once.
const read = () => { console.log("read"); return { x: 1n }; };
console.log((v_1 => v_1.x === 1n ? ((o) => "one")(v_1) : (rest => "other")(v_1))(read()));
function __convert_1(v) {
    return { x: v.x };
}
function __convert_2(v) {
    return { a: v.a };
}
function __convert_3(v) {
    return {};
}
function __convert_4(v) {
    return { x: v.x };
}
function __convert_5(v) {
    return { ...(v.x !== void 0 && { x: v.x }) };
}
function __convert_6(v) {
    return { radius: v.radius };
}
function __convert_7(v) {
    return { name: v.name };
}
function __convert_8(v) {
    return v.map(__convert_9);
}
function __convert_9(v) {
    return { x: v.x };
}
function __convert_10(v) {
    return { port: v.port, ...(Object.hasOwn(v, "host") && { host: v.host }) };
}
function __convert_11(v) {
    return { toString: __get_1(v, "toString") };
}
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
function __convert_12(v) {
    return { kind: v.kind };
}
function __convert_13(v) {
    return { x: v.x };
}
function __convert_14(v) {
    return typeof v === "bigint" ? Number(v) : v;
}
function __convert_15(v) {
    return typeof v.x === "string" && typeof v.y === "number" ? __convert_18(v) : __convert_16(v);
}
function __convert_16(v) {
    return typeof v.x === "string" ? __convert_17(v) : v;
}
function __convert_17(v) {
    return { x: v.x };
}
function __convert_18(v) {
    return { x: v.x };
}
function __convert_19(v) {
    return typeof v.x === "string" ? __convert_20(v) : v;
}
function __convert_20(v) {
    return { x: v.x };
}
function __convert_21(v) {
    return { a: __convert_22(v.a) };
}
function __convert_22(v) {
    return v.map(__convert_23);
}
function __convert_23(v) {
    return typeof v.x === "string" ? __convert_24(v) : v;
}
function __convert_24(v) {
    return { x: v.x };
}
function __convert_25(v) {
    return { f: v.f };
}
function __convert_26(v) {
    return { f: __label_1(v.f, 0), x: v.x };
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_27(v) {
    return { f: __label_1(v.f, 1), x: v.x };
}
function __convert_28(v) {
    return { f: __label_1(v.f, 0), x: v.x };
}
function __convert_29(v) {
    return { x: __convert_30(v.x) };
}
function __convert_30(v) {
    return {};
}
function __convert_31(v) {
    return typeof v === "object" ? __convert_32(v) : v;
}
function __convert_32(v) {
    return {};
}
//// [ts-static-runtime.mjs]
// The runtime of ts-static. All files of a program share it, so that they recognise each other's values.

// All classes extend this one, also those of the program. So `v instanceof Class` tells their values apart from records.
export class Class {}

// An expected failure. Unlike an error of JavaScript, it has no stack trace.
export class Error extends Class {
    constructor(message) {
        super();
        this.message = message;
    }
}

// An exact number: `digits` times ten to the power of `exponent`. The digits are a whole number that doesn't end in a zero,
// so equal numbers have equal fields.
export class decimal extends Class {
    constructor(digits, exponent) {
        super();
        this.digits = digits;
        this.exponent = exponent;
    }
    // Writes the number as JavaScript does, but with every digit.
    toString() {
        const sign = this.digits.startsWith("-") ? "-" : "";
        const digits = this.digits.slice(sign.length);
        const point = BigInt(digits.length) + this.exponent;
        if (point <= -6n || point > 21n) {
            const fraction = digits.length > 1 ? "." + digits.slice(1) : "";
            return `${sign}${digits[0]}${fraction}e${point > 0n ? "+" : ""}${point - 1n}`;
        }
        const length = Number(point);
        if (length <= 0) return `${sign}0.${"0".repeat(-length)}${digits}`;
        return sign + (length < digits.length ? `${digits.slice(0, length)}.${digits.slice(length)}` : digits.padEnd(length, "0"));
    }
    [Symbol.for("nodejs.util.inspect.custom")](depth, options) {
        return options.stylize(this.toString(), "number");
    }
}

// Compares the contents of two values. A missing property equals `undefined`, and `NaN` equals itself. `parts` has functions that
// compare certain properties or elements, and `rest` compares all others. They don't apply to classes.
export function equal(a, b, parts = {}, rest = (a, b) => equal(a, b)) {
    if (a === b || a !== a && b !== b) return true;
    if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
    const equalPart = (key, x, y) => (Object.hasOwn(parts, key) ? parts[key] : rest)(x, y);
    if (Array.isArray(a) || Array.isArray(b)) {
        return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => equalPart(i, x, b[i]));
    }
    // Some records have no prototype, so it only matters for classes.
    if (a instanceof Class || b instanceof Class) {
        return Object.getPrototypeOf(a) === Object.getPrototypeOf(b) && Object.keys(a).every(key => equal(a[key], b[key]));
    }
    return Object.keys(a).every(key => equalPart(key, a[key], Object.hasOwn(b, key) ? b[key] : undefined)) &&
        Object.keys(b).every(key => b[key] === undefined || Object.hasOwn(a, key));
}

// Compares a value with one whose number was written as a literal, which is compared as a number of the value's type. `exact` is
// the `decimal` if the literal is rounded. If `type` is given, only numbers of this JavaScript type come from literals.
export function equalLiteral(value, literal, exact, type = typeof literal) {
    const isBigInt = typeof literal === "bigint";
    if (typeof literal !== type || !isBigInt && !Number.isFinite(literal)) return equal(value, literal);
    if (value instanceof decimal) return equal(value, exact ?? toDecimal(literal));
    return isBigInt && typeof value === "number" ? value == literal : value === literal;
}

// Converts a `bigint`, a finite number or the text of a number, which can also be written as `+1`, `1.` or `.5`.
export function toDecimal(value) {
    const [, sign, whole, fraction = "", exponent = "0"] = /^\+?(-?)(\d*)(?:\.(\d*))?(?:[eE]([-+]?\d+))?$/.exec(String(value));
    const digits = whole + fraction;
    let start = 0, end = digits.length;
    while (start < end && digits[start] === "0") start++;
    while (end > start && digits[end - 1] === "0") end--;
    if (start === end) return new decimal("0", 0n);
    return new decimal(sign + digits.slice(start, end), BigInt(exponent) + BigInt(whole.length - end));
}

// Returns a number that is less than, equal to or greater than 0, like the order of two `decimal` values. It never writes out the
// digits that an exponent stands for.
export function compare(a, b) {
    const sign = value => value.digits === "0" ? 0 : value.digits.startsWith("-") ? -1 : 1;
    const signOfA = sign(a);
    if (signOfA !== sign(b)) return signOfA - sign(b);
    if (signOfA === 0) return 0;
    const start = signOfA < 0 ? 1 : 0;
    const digitsOfA = a.digits.slice(start), digitsOfB = b.digits.slice(start);
    // The places of the first digits decide, and after that the digits themselves, which are compared from the left as texts.
    const pointOfA = BigInt(digitsOfA.length) + a.exponent, pointOfB = BigInt(digitsOfB.length) + b.exponent;
    if (pointOfA !== pointOfB) return pointOfA < pointOfB ? -signOfA : signOfA;
    return digitsOfA === digitsOfB ? 0 : digitsOfA < digitsOfB ? -signOfA : signOfA;
}

// Splits a text for an array pattern. `parts` has the index of a part for each group of the regular expression, and a function
// that reads the part from its text.
export function splitText(text, pattern, length, parts) {
    const result = new Array(length).fill(undefined);
    const groups = pattern.exec(text);
    parts.forEach(([index, read], i) => {
        const group = groups[i + 1];
        if (group !== undefined) result[index] = read === undefined ? group : read(group);
    });
    return result;
}

// Used if the first of several values can be a text with a `%`, which JavaScript would take as a format.
export const console = {
    log(...values) {
        if (typeof values[0] === "string") values.unshift("%s");
        globalThis.console.log(...values);
    },
};

export const JSON = {
    parse(text) {
        try {
            return globalThis.JSON.parse(text, (key, value, context) => typeof value === "number" ? toDecimal(context.source) : value);
        }
        catch (error) {
            // Everything else is a panic, such as valid JSON that is nested too deeply.
            if (error instanceof SyntaxError) return new Error(error.message);
            throw error;
        }
    },
};

export function toDouble(value) {
    return Number(`${value.digits}e${value.exponent}`);
}

const maximumDigits = 1_000_000n;

// The exponent can be so large that the result wouldn't fit into memory, so its size is checked first.
export function toBigint(value) {
    const sign = value.digits.startsWith("-") ? "-" : "";
    const digits = value.digits.slice(sign.length);
    const length = BigInt(digits.length) + value.exponent;
    if (length > maximumDigits) return new Error(`A bigint can't be made from a number with more than ${maximumDigits} digits`);
    if (length < 0n) return 0n;
    const whole = digits.slice(0, Number(length)).padEnd(Number(length), "0");
    const rounded = BigInt(whole) + (digits[Number(length)] >= "5" ? 1n : 0n);
    return sign ? -rounded : rounded;
}

// Only Node.js has files and arguments. The rest of the runtime also works elsewhere.
export const commandLineArguments = globalThis.process?.argv.slice(2) ?? [];

export function readTextFile(path) {
    let bytes;
    try {
        bytes = process.getBuiltinModule("node:fs").readFileSync(path);
    }
    catch (error) {
        return new Error(error.message);
    }
    try {
        return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    }
    catch {
        return new Error(`'${path}' is not a UTF-8 text file, or it is too large`);
    }
}

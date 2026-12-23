//// [tests/cases/static/staticMatchJson.ts] ////

//// [staticMatchJson.ts]
// `match` checks JSON data against the types that a program expects, also in depth and for recursive types.

type Json = string | double | boolean | null | Json[] | { [key: string]: Json };

interface Config { host: string; port: double; tags?: string[]; tls?: { cert: string } | null; }
const parse = (v: Json) => match(v, (config: Config) => config, rest => "not a config");
console.log(parse({ host: "h", port: 80.0 }));
console.log(parse({ host: "h", port: 80.0, tags: ["a"], tls: { cert: "c", other: 1.0 }, other: true }));
console.log(parse({ host: "h", port: 80.0, tls: null }));
console.log(parse({ host: "h", port: "80" }), parse({ host: "h" }), parse({ host: "h", port: 80.0, tags: ["a", 1.0] }), parse({ host: "h", port: 80.0, tls: {} }));
console.log(parse([]), parse(null), parse("s"));

// A recursive type.
interface Tree { value: double; children?: Tree[]; }
const sum = (tree: Tree): double => tree.value + sumAll(tree.children ?? []);
const sumAll = (trees: Tree[]): double => match(trees, ([first, ...others]: [Tree, ...Tree[]]) => sum(first) + sumAll(others), none => 0.0);
const tree = (v: Json) => match(v, (tree: Tree) => tree, rest => "not a tree");
console.log(tree({ value: 1.0, children: [{ value: 2.0, name: "dropped" }, { value: 3.0, children: [{ value: 4.0 }] }] }));
console.log(tree({ value: 1.0, children: [{ value: 2.0 }, { value: "3" }] }), tree({ children: [] }));
console.log(match(tree({ value: 1.0, children: [{ value: 2.0 }] }), (s: string) => s, t => sum(t)));

// Types that contain each other.
interface A { b?: B; }
interface B { a: A | null; }
const mutual = (v: Json) => match(v, (b: B) => "b", rest => "other");
console.log(mutual({ a: null }), mutual({ a: {} }), mutual({ a: { b: { a: null } } }), mutual({ a: { b: { a: 1.0 } } }));

// Another type for the same data.
type Data = string | double | Data[];
const data = (v: Json) => match(v, (d: Data) => d, rest => "other");
console.log(data("s"), data([1.0, ["a"]]), data([1.0, [true]]), data({}));
const add = (v: Json): double => match(v,
    ([first, ...others]: [Json, ...Json[]]) => add(first) + add(others),
    (d: double) => d,
    rest => 0.0);
console.log(add([1.0, [2.0, "3"], { x: 4.0 }]));
const show = (v: Json): string => match(v,
    (s: string) => s,
    (d: double) => "number",
    (b: boolean) => b ? "yes" : "no",
    (n: null) => "null",
    ([first, ...others]: [Json, ...Json[]]) => show(first) + " " + show(others),
    (list: Json[]) => ".",
    (o: { [key: string]: Json }) => "object");
console.log(show([1.0, "s", true, null, { a: 1.0, b: 2.0 }]));

export {};


//// [staticMatchJson.js]
// `match` checks JSON data against the types that a program expects, also in depth and for recursive types.
const parse = (v) => typeof v === "object" && v !== null && !Array.isArray(v) && typeof v.host === "string" && typeof v.port === "number" && (v.tags === void 0 || (Array.isArray(v.tags) && v.tags.every(e => typeof e === "string"))) && (v.tls === void 0 || v.tls === null || (typeof v.tls === "object" && v.tls !== null && !Array.isArray(v.tls) && typeof v.tls.cert === "string")) ? ((config) => config)(__convert_1(v)) : (rest => "not a config")(v);
console.log(parse({ host: "h", port: 80.0 }));
console.log(parse({ host: "h", port: 80.0, tags: ["a"], tls: { cert: "c", other: 1.0 }, other: true }));
console.log(parse({ host: "h", port: 80.0, tls: null }));
console.log(parse({ host: "h", port: "80" }), parse({ host: "h" }), parse({ host: "h", port: 80.0, tags: ["a", 1.0] }), parse({ host: "h", port: 80.0, tls: {} }));
console.log(parse([]), parse(null), parse("s"));
const sum = (tree) => tree.value + sumAll(tree.children ?? []);
const sumAll = (trees) => trees.length > 0 ? (([first, ...others]) => sum(first) + sumAll(others))(trees) : (none => 0.0)(trees);
const tree = (v) => __fits_1(v) ? ((tree) => tree)(__convert_4(v)) : (rest => "not a tree")(v);
console.log(tree({ value: 1.0, children: [{ value: 2.0, name: "dropped" }, { value: 3.0, children: [{ value: 4.0 }] }] }));
console.log(tree({ value: 1.0, children: [{ value: 2.0 }, { value: "3" }] }), tree({ children: [] }));
console.log((v_1 => typeof v_1 === "string" ? ((s) => s)(v_1) : (t => sum(t))(v_1))(tree({ value: 1.0, children: [{ value: 2.0 }] })));
const mutual = (v) => typeof v === "object" && v !== null && !Array.isArray(v) && (v.a === null || __fits_2(v.a)) ? ((b) => "b")(__convert_7(v)) : (rest => "other")(v);
console.log(mutual({ a: null }), mutual({ a: {} }), mutual({ a: { b: { a: null } } }), mutual({ a: { b: { a: 1.0 } } }));
const data = (v) => typeof v === "string" || typeof v === "number" || __fits_3(v) ? ((d) => d)(v) : (rest => "other")(v);
console.log(data("s"), data([1.0, ["a"]]), data([1.0, [true]]), data({}));
const add = (v) => Array.isArray(v) && v.length > 0 ? (([first, ...others]) => add(first) + add(others))(v) : typeof v === "number" ? ((d) => d)(v) : (rest => 0.0)(v);
console.log(add([1.0, [2.0, "3"], { x: 4.0 }]));
const show = (v) => typeof v === "string" ? ((s) => s)(v) : typeof v === "number" ? ((d) => "number")(v) : typeof v === "boolean" ? ((b) => b ? "yes" : "no")(v) : v === null ? ((n) => "null")(v) : Array.isArray(v) && v.length > 0 ? (([first, ...others]) => show(first) + " " + show(others))(v) : Array.isArray(v) ? ((list) => ".")(v) : ((o) => "object")(v);
console.log(show([1.0, "s", true, null, { a: 1.0, b: 2.0 }]));
function __convert_1(v) {
    return { host: v.host, port: v.port, ...(Object.hasOwn(v, "tags") && { tags: v.tags }), ...(Object.hasOwn(v, "tls") && { tls: __convert_2(v.tls) }) };
}
function __convert_2(v) {
    return v !== null ? __convert_3(v) : v;
}
function __convert_3(v) {
    return { cert: v.cert };
}
function __convert_4(v) {
    return { value: v.value, ...(Object.hasOwn(v, "children") && { children: __convert_5(v.children) }) };
}
function __convert_5(v) {
    return v.map(__convert_6);
}
function __convert_6(v) {
    return { value: v.value, ...(Object.hasOwn(v, "children") && { children: __convert_5(v.children) }) };
}
function __fits_1(v) {
    return typeof v === "object" && v !== null && !Array.isArray(v) && typeof v.value === "number" && (v.children === void 0 || (Array.isArray(v.children) && v.children.every(e => __fits_1(e))));
}
function __convert_7(v) {
    return { a: __convert_8(v.a) };
}
function __convert_8(v) {
    return v !== null ? __convert_9(v) : v;
}
function __convert_9(v) {
    return { ...(Object.hasOwn(v, "b") && { b: __convert_10(v.b) }) };
}
function __convert_10(v) {
    return { a: __convert_8(v.a) };
}
function __fits_2(v) {
    return typeof v === "object" && v !== null && !Array.isArray(v) && (v.b === void 0 || (typeof v.b === "object" && v.b !== null && !Array.isArray(v.b) && (v.b.a === null || __fits_2(v.b.a))));
}
function __fits_3(v) {
    return Array.isArray(v) && v.every(e => typeof e === "string" || typeof e === "number" || __fits_3(e));
}
export {};

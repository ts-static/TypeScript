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

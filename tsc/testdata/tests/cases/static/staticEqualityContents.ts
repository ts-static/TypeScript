// @static: true

type Point = { x: double; y?: string | undefined };
type Line = { from: Point; to: Point };

const same = (p: Line, q: Line): boolean => p === q;
const different = (p: Line, q: Line): boolean => p !== q;
const line: Line = { from: { x: 1.0 }, to: { x: 2.0, y: "b" } };
console.log(same(line, line), same(line, { from: { x: 1.0 }, to: { x: 2.0, y: "b" } }), different(line, { from: { x: 1.0 }, to: { x: 2.0, y: "c" } }));

// A missing optional property equals `undefined`, and the order of the properties doesn't matter.
const samePoint = (p: Point, q: Point): boolean => p === q;
console.log(samePoint({ x: 1.0 }, { x: 1.0, y: undefined }), samePoint({ x: 1.0, y: undefined }, { x: 1.0 }), samePoint({ x: 1.0 }, { x: 1.0, y: "" }), samePoint({ y: "a", x: 1.0 }, { x: 1.0, y: "a" }));

// Arrays and tuples. The length counts.
const sameLists = (p: Point[][], q: Point[][]): boolean => p === q;
const sameTuples = (p: [bigint, (string | undefined)?], q: [bigint, (string | undefined)?]): boolean => p === q;
const sameElements = (p: [double, double], q: double[]): boolean => p === q;
const isEmpty = (p: string[]): boolean => p === [];
console.log(sameLists([[{ x: 1.0 }], []], [[{ x: 1.0 }], []]), sameLists([[]], []), sameLists([[{ x: 1.0 }]], [[{ x: 2.0 }]]));
console.log(sameTuples([1], [1]), sameTuples([1], [1, undefined]), sameElements([1.0, 2.0], [1.0, 2.0]), sameElements([1.0, 2.0], [1.0]), isEmpty([]), isEmpty(["a"]));

// Dictionaries, also with names that every JavaScript object inherits.
type Counts = { [key: string]: bigint | undefined };
const sameCounts = (p: Counts, q: Counts): boolean => p === q;
console.log(sameCounts({ a: 1, toString: 2 }, { toString: 2, a: 1 }), sameCounts({ a: 1 }, { a: 1, b: undefined }), sameCounts({}, { constructor: 1 }), sameCounts({ a: 1 }, { b: 1 }));
type Odd = { toString?: string; constructor?: bigint };
const sameOdd = (p: Odd, q: Odd): boolean => p === q;
console.log(sameOdd({}, {}), sameOdd({ constructor: 1 }, { constructor: 1 }), sameOdd({}, { toString: "a" }));

// Members of unions are equal when their contents are.
type Shape = { kind: "circle"; radius: double } | { kind: "square"; side: double } | undefined;
const sameShape = (p: Shape, q: Shape): boolean => p === q;
const isCircle = (p: Shape, q: { kind: "circle"; radius: double }): boolean => p === q;
const mixed = (p: Point | string | null, q: Point | string[] | null): boolean => p === q;
console.log(sameShape({ kind: "circle", radius: 1.0 }, { kind: "circle", radius: 1.0 }), sameShape({ kind: "circle", radius: 1.0 }, { kind: "square", side: 1.0 }), sameShape(undefined, undefined), sameShape(undefined, { kind: "square", side: 1.0 }));
console.log(isCircle({ kind: "circle", radius: 1.0 }, { kind: "circle", radius: 1.0 }), mixed(null, null), mixed("a", ["a"]), mixed({ x: 1.0 }, { x: 1.0 }), mixed({ x: 1.0 }, null));

// The records of these unions have different properties, but both can be a `string`.
const common = (p: { x: double } | string, q: { x: double; y: double } | string): boolean => p === q;
console.log(common("a", "a"), common({ x: 1.0 }, { x: 1.0, y: 1.0 }));

// Literals.
console.log(samePoint({ x: 1.0 }, { x: 1.0 }), ((p: Point) => p === { x: 1 })({ x: 1.0 }), ((p: Point) => p !== { y: "a", x: 1.0 })({ x: 1.0 }), ((p: Point[]) => [{ x: 1.0 }] === p)([{ x: 1.0 }]));
const isWritten = (p: Json): boolean => p === { a: [1, null], b: "b" };
console.log(match(JSON.parse(`{ "b": "b", "a": [1.0, null] }`), (e: Error) => false, rest => isWritten(rest)), isWritten({ a: [] }), ((p: Counts) => p === { a: 1 })({ a: 1, b: undefined }));

// `NaN` equals itself, and so does everything that contains it.
const nan = 0.0 / 0.0;
const sameDouble = (a: double, b: double): boolean => a === b;
const notSameDouble = (a: double | string, b: double | undefined): boolean => a !== b;
console.log(sameDouble(nan, nan), notSameDouble(nan, nan), sameDouble(nan, 1.0), sameDouble(0.0, -0.0), sameDouble(1.5, 1.5), samePoint({ x: nan }, { x: nan }), samePoint({ x: 0.0 }, { x: -0.0 }));

// Nominal types.
const sameError = (a: Error | string, b: Error | string): boolean => a === b;
const sameJson = (a: Json | Error, b: Json | Error): boolean => a === b;
console.log(sameError(new Error("a"), new Error("a")), sameError(new Error("a"), new Error("b")), sameError(new Error("a"), "a"));
console.log(sameJson(JSON.parse(`{ "a": [1.0, null, { "b": 1e2 }] }`), JSON.parse(`{ "a": [1, null, { "b": 100 }] }`)), sameJson(JSON.parse("1"), JSON.parse(`"1"`)));
console.log(sameJson({ message: "a" }, new Error("a")), sameJson([], {}), sameJson({ digits: "1", exponent: null }, 1.0));

// Each operand is evaluated once.
const noisy = (p: Point): Point => {
    console.log("called");
    return p;
};
console.log(noisy({ x: 1.0 }) === noisy({ x: 1.0 }));

// Strings, booleans and `bigint` need no more than JavaScript.
const plain = (a: string, b: string, c: bigint, d: bigint, e: boolean, f: boolean, g: Point | undefined, h: string | undefined): boolean[] => [a === b, c === d, e !== f, g === h, g === undefined];
console.log(plain("a", "a", 1, 1, true, true, undefined, undefined));

// Only the value of a function on one side can be compared.
const optional = (f: (() => string) | undefined, g: undefined, h: (() => string)[]): boolean[] => [f === g, h === []];
console.log(optional(undefined, undefined, []), optional(() => "a", undefined, [() => "a"]));

// Recursive types.
type Tree = { value: bigint; children: Tree[]; parent?: Tree };
const sameTree = (p: Tree, q: Tree): boolean => p === q;
const leaf: Tree = { value: 1, children: [] };
console.log(sameTree({ value: 2, children: [leaf, leaf] }, { value: 2, children: [leaf, { value: 1, children: [] }] }), sameTree(leaf, { value: 1, children: [], parent: leaf }));

// A comparison with an object only rules out primitive values. `{}` can belong to either member.
type Named = { name?: string } | { size?: bigint };
const describe = (v: Named | undefined, w: { size?: bigint }): string => v === w ? match(v, (n: { name: string }) => "name", rest => "other") : "different";
console.log(describe({}, {}), describe({ name: "a" }, {}));

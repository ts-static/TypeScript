//// [tests/cases/static/staticConversionDeclarations.ts] ////

//// [staticConversionDeclarations.ts]
// A value used at a type with fewer properties becomes a new value with exactly that type's properties.

const o = { x: 1.0, y: "s" };
const p: { x: double } = o;

// `y` was dropped, so it can't come back with another type.
const q: { x: double; y?: double } = p;
const spread: { x: double; y: double } = { y: 5.0, ...p };
console.log(o, p, q, spread);

// Properties are converted in turn, and optional ones only when they are present.
interface Inner {
    a: double;
    b?: string;
}
const nested = { inner: { a: 1.0, b: "b", c: true }, other: { a: 2.0, c: false }, extra: 1.0 };
const outer: { inner: Inner; other: Inner; missing?: string } = nested;
console.log(outer);

// Recursive types end where the value does.
interface Tree {
    value: double;
    left?: Tree;
    right: Tree | undefined;
}
interface NamedTree {
    value: double;
    name: string;
    left?: NamedTree;
    right: NamedTree | undefined;
}
const named: NamedTree = { value: 1.0, name: "root", right: { value: 2.0, name: "leaf", right: undefined } };
const tree: Tree = named;
console.log(tree);

// Names that need care in JavaScript.
const oddSource = { "a-b": 1.0, ["__proto__"]: 2.0, dropped: 3.0 };
const odd: { "a-b": double; "__proto__": double; toString?: string } = oddSource;
console.log(odd["a-b"], { ...odd });

const empty: {} = o;
console.log(empty);


//// [staticConversionDeclarations.js]
// A value used at a type with fewer properties becomes a new value with exactly that type's properties.
const o = { x: 1.0, y: "s" };
const p = __convert_1(o);
// `y` was dropped, so it can't come back with another type.
const q = p;
const spread = { y: 5.0, ...p };
console.log(o, p, q, spread);
const nested = { inner: { a: 1.0, b: "b", c: true }, other: { a: 2.0, c: false }, extra: 1.0 };
const outer = __convert_2(nested);
console.log(outer);
const named = { value: 1.0, name: "root", right: { value: 2.0, name: "leaf", right: undefined } };
const tree = __convert_5(named);
console.log(tree);
// Names that need care in JavaScript.
const oddSource = { "a-b": 1.0, ["__proto__"]: 2.0, dropped: 3.0 };
const odd = __convert_7(oddSource);
console.log(odd["a-b"], { ...odd });
const empty = __convert_8(o);
console.log(empty);
function __convert_1(v) {
    return { x: v.x };
}
function __convert_2(v) {
    return { inner: __convert_3(v.inner), other: __convert_4(v.other) };
}
function __convert_3(v) {
    return { a: v.a, b: v.b };
}
function __convert_4(v) {
    return { a: v.a };
}
function __convert_5(v) {
    return { value: v.value, ...(Object.hasOwn(v, "left") && { left: __convert_5(v.left) }), right: __convert_6(v.right) };
}
function __convert_6(v) {
    return typeof v === "object" ? __convert_5(v) : v;
}
function __convert_7(v) {
    return { "a-b": v["a-b"], ["__proto__"]: __get_1(v, "__proto__") };
}
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
function __convert_8(v) {
    return {};
}
export {};

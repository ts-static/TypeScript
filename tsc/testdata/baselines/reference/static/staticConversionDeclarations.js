//// [tests/cases/static/staticConversionDeclarations.ts] ////

//// [staticConversionDeclarations.ts]
// A value used at a type with fewer properties becomes a new value with exactly that type's properties.

const o = { x: 1, y: "s" };
const p: { x: number } = o;

// `y` was dropped, so it can't come back with another type.
const q: { x: number; y?: number } = p;
const spread: { x: number; y: number } = { y: 5, ...p };
console.log(o, p, q, spread);

// Properties are converted in turn, and optional ones only when they are present.
interface Inner {
    a: number;
    b?: string;
}
const nested = { inner: { a: 1, b: "b", c: true }, other: { a: 2, c: false }, extra: 1 };
const outer: { inner: Inner; other: Inner; missing?: string } = nested;
console.log(outer);

// Recursive types end where the value does.
interface Tree {
    value: number;
    left?: Tree;
    right: Tree | undefined;
}
interface NamedTree {
    value: number;
    name: string;
    left?: NamedTree;
    right: NamedTree | undefined;
}
const named: NamedTree = { value: 1, name: "root", right: { value: 2, name: "leaf", right: undefined } };
const tree: Tree = named;
console.log(tree);

// Names that need care in JavaScript.
const oddSource = { "a-b": 1, ["__proto__"]: 2, dropped: 3 };
const odd: { "a-b": number; "__proto__": number; toString?: string } = oddSource;
console.log(odd["a-b"], { ...odd });

const empty: {} = o;
console.log(empty);


//// [staticConversionDeclarations.js]
"use strict";
// A value used at a type with fewer properties becomes a new value with exactly that type's properties.
const o = { x: 1, y: "s" };
const p = __convert_9cc6292a_1(o);
// `y` was dropped, so it can't come back with another type.
const q = p;
const spread = { y: 5, ...p };
console.log(o, p, q, spread);
const nested = { inner: { a: 1, b: "b", c: true }, other: { a: 2, c: false }, extra: 1 };
const outer = __convert_9cc6292a_2(nested);
console.log(outer);
const named = { value: 1, name: "root", right: { value: 2, name: "leaf", right: undefined } };
const tree = __convert_9cc6292a_5(named);
console.log(tree);
// Names that need care in JavaScript.
const oddSource = { "a-b": 1, ["__proto__"]: 2, dropped: 3 };
const odd = __convert_9cc6292a_7(oddSource);
console.log(odd["a-b"], { ...odd });
const empty = __convert_9cc6292a_8(o);
console.log(empty);
function __convert_9cc6292a_1(v) {
    return { x: v.x };
}
function __convert_9cc6292a_2(v) {
    return { inner: __convert_9cc6292a_3(v.inner), other: __convert_9cc6292a_4(v.other) };
}
function __convert_9cc6292a_3(v) {
    return { a: v.a, b: v.b };
}
function __convert_9cc6292a_4(v) {
    return { a: v.a };
}
function __convert_9cc6292a_5(v) {
    return { value: v.value, ...(Object.hasOwn(v, "left") && { left: __convert_9cc6292a_5(v.left) }), right: __convert_9cc6292a_6(v.right) };
}
function __convert_9cc6292a_6(v) {
    return typeof v === "object" ? __convert_9cc6292a_5(v) : v;
}
function __convert_9cc6292a_7(v) {
    return { "a-b": v["a-b"], ["__proto__"]: v.__proto__ };
}
function __convert_9cc6292a_8(v) {
    return {};
}

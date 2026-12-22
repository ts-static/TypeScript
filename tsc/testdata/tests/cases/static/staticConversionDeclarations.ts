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

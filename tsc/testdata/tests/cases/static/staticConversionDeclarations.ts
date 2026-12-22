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

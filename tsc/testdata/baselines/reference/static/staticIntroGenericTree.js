//// [tests/cases/static/staticIntroGenericTree.ts] ////

//// [staticIntroGenericTree.ts]
// The playground's introduction shows this program.

type Tree<T> =
    | { value: T }
    | { left: Tree<T>; right: Tree<T> };

const map = <T, R>(tree: Tree<T>, change: (value: T) => R): Tree<R> => match(tree,
    ({ value }) => ({ value: change(value) }),
    ({ left, right }) => ({ left: map(left, change), right: map(right, change) }));

const values = <T>(tree: Tree<T>): T[] => match(tree,
    ({ value }) => [value],
    ({ left, right }) => [...values(left), ...values(right)]);

const names: Tree<string> = {
    left: { value: "Ada" },
    right: { left: { value: "Bob" }, right: { value: "Cleo" } },
};
console.log(values(names));
console.log(values(map(names, name => name === "Ada")));


//// [staticIntroGenericTree.js]
// The playground's introduction shows this program.
const map = (tree, change) => Object.hasOwn(tree, "value") ? (({ value }) => ({ value: change(value) }))(tree) : (({ left, right }) => ({ left: map(left, change), right: map(right, change) }))(tree);
const values = (tree) => Object.hasOwn(tree, "value") ? (({ value }) => [value])(tree) : (({ left, right }) => [...values(left), ...values(right)])(tree);
const names = {
    left: { value: "Ada" },
    right: { left: { value: "Bob" }, right: { value: "Cleo" } },
};
console.log(values(names));
console.log(values(map(names, name => name === "Ada")));
export {};

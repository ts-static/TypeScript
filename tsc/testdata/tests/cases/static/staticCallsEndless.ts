// The parts of these types never end. A generic function that uses them is right for every type argument if no function in them
// can need a label, which their declarations show.

type Even<T> = { even: T; odds: { [key: string]: Odd<[T, T]> } } | null;
type Odd<T> = { odd: T | string; inner: { evens: Even<{ item: T }>[] } };
const isEmpty = <T>(v: Even<T>): boolean => v === null;
console.log(isEmpty<bigint>(null), isEmpty({ even: 1, odds: {} }), isEmpty<() => string>(null));

type Perfect<T> = { kind: "leaf"; leaf: T } | { kind: "node"; node: Perfect<[T, T]> };
const leaves = <T>(t: Perfect<T>): bigint => match(t, (leaf: { kind: "leaf" }) => 1, node => 2 * leaves(node.node));
const tree: Perfect<string> = { kind: "node", node: { kind: "node", node: { kind: "leaf", leaf: [["a", "b"], ["c", "d"]] } } };
console.log(leaves(tree));
const inGeneric = <T>(t: Perfect<T>): bigint => leaves(t) + 1;
console.log(inGeneric(tree));

// The function is a value.
const values = { leaves };
console.log(values.leaves(tree));

// With a function as type argument, the function gets a version of its own.
const kind = <T>(t: Perfect<T>): string => t.kind;
console.log(kind<() => string>({ kind: "leaf", leaf: () => "f" }));

export {};

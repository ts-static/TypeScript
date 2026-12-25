// The parts of these types never end, and their declarations don't show that no function in them needs a label. A function that
// is used by its name can have a version for the type arguments, but a value can't.

type Perfect<T> = { kind: "leaf"; leaf: T } | { kind: "node"; node: Perfect<[T, T]> };
const kind = <T>(t: Perfect<T>): string => t.kind;
const values = { kind };
console.log(values.kind<bigint>({ kind: "leaf", leaf: 1 }));
console.log(values.kind<() => string>({ kind: "leaf", leaf: () => "f" }));

// The error is at the call that gives the type argument.
const inGeneric = <T>(t: Perfect<T>): string => values.kind(t);
console.log(inGeneric<bigint>({ kind: "leaf", leaf: 1 }));
console.log(inGeneric<() => string>({ kind: "leaf", leaf: () => "f" }));

// Here the labels do change, far inside of the type.
type Late<A, B, C> = { a: A | (() => string); next: Late<B, C, C[]> | null };
const late = <T>(v: Late<string, string, T>): boolean => v.next === null;
const lateValues = { late };
console.log(lateValues.late<() => double>({ a: "", next: null }));
console.log(late<() => double>({ a: "", next: null }));

// Every call would need a version of its own.
const leaves = <T>(t: Perfect<T>): bigint => match(t, (leaf: { kind: "leaf" }) => 1, node => 2 * leaves(node.node));
console.log(leaves<() => string>({ kind: "leaf", leaf: () => "f" }));

export {};

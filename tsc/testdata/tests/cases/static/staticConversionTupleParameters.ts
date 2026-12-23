// A rest parameter can have a union of tuples as its type, so that a test of one parameter narrows the others.

type Pair = [kind: "a", value: string] | [kind: "b", value: double];
const o = { x: 1.0, y: "s" };

// Nothing to convert.
const plain: (...args: Pair) => string = (kind: "a" | "b", value: string | double) => kind;
const narrowed: (...args: Pair) => string = (kind, value) => kind === "a" ? value : "double";
const back: (kind: "a", value: string) => string = narrowed;
const log = (...args: Pair): void => {
    console.log(args);
};
const backVoid: (kind: "b", value: double) => void = log;
backVoid("b", 1.0);
console.log(plain("a", "s"), narrowed("a", "s"), narrowed("b", 1.0), back("a", "s"));

// The arguments lose properties, or the result does.
type Objects = [kind: "a", value: { x: double; y: string }] | [kind: "b", value: string];
const dropped: (...args: Objects) => string = (kind: "a" | "b", value: { x: double } | string) => {
    console.log(kind, value);
    return kind;
};
const result: (...args: Pair) => { x: double } = (kind: "a" | "b", value: string | double) => o;
const after: (first: { x: double; y: string }, ...args: Objects) => void = (first: { x: double }, kind: "a" | "b", value: { x: double } | string) => {
    console.log(first, kind, value);
};
dropped("a", o);
dropped("b", "s");
console.log(result("a", "s"));
after(o, "a", o);

// Tuples of different lengths.
type Lengths = [kind: "a"] | [kind: "b", value: { x: double; y: string }];
const lengths: (...args: Lengths) => void = (kind: "a" | "b", value?: { x: double }) => {
    console.log(kind, value);
};
lengths("a");
lengths("b", o);

// Without a wrapper, a later conversion could pass another type to the last parameter.
const more: (...args: Pair) => void = (kind: "a" | "b", value: string | double, more?: string) => {
    console.log(kind, more);
};
more("a", "s");

export {};

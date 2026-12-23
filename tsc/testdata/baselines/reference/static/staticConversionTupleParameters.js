//// [tests/cases/static/staticConversionTupleParameters.ts] ////

//// [staticConversionTupleParameters.ts]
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


//// [staticConversionTupleParameters.js]
// A rest parameter can have a union of tuples as its type, so that a test of one parameter narrows the others.
const o = { x: 1.0, y: "s" };
// Nothing to convert.
const plain = (kind, value) => kind;
const narrowed = (kind, value) => kind === "a" ? value : "double";
const back = narrowed;
const log = (...args) => {
    console.log(args);
};
const backVoid = log;
backVoid("b", 1.0);
console.log(plain("a", "s"), narrowed("a", "s"), narrowed("b", 1.0), back("a", "s"));
const dropped = __convert_1((kind, value) => {
    console.log(kind, value);
    return kind;
});
const result = __convert_4((kind, value) => o);
const after = __convert_6((first, kind, value) => {
    console.log(first, kind, value);
});
dropped("a", o);
dropped("b", "s");
console.log(result("a", "s"));
after(o, "a", o);
const lengths = __convert_10((kind, value) => {
    console.log(kind, value);
});
lengths("a");
lengths("b", o);
// Without a wrapper, a later conversion could pass another type to the last parameter.
const more = __convert_13((kind, value, more) => {
    console.log(kind, more);
});
more("a", "s");
function __convert_1(f) {
    return (a1, a2) => f(a1, __convert_2(a2));
}
function __convert_2(v) {
    return typeof v === "object" ? __convert_3(v) : v;
}
function __convert_3(v) {
    return { x: v.x };
}
function __convert_4(f) {
    return (a1, a2) => __convert_5(f(a1, a2));
}
function __convert_5(v) {
    return { x: v.x };
}
function __convert_6(f) {
    return (a1, a2, a3) => f(__convert_7(a1), a2, __convert_8(a3));
}
function __convert_7(v) {
    return { x: v.x };
}
function __convert_8(v) {
    return typeof v === "object" ? __convert_9(v) : v;
}
function __convert_9(v) {
    return { x: v.x };
}
function __convert_10(f) {
    return (a1, a2) => f(a1, __convert_11(a2));
}
function __convert_11(v) {
    return typeof v === "object" ? __convert_12(v) : v;
}
function __convert_12(v) {
    return { x: v.x };
}
function __convert_13(f) {
    return (a1, a2) => f(a1, a2);
}
export {};

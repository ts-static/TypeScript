//// [tests/cases/static/staticMatchCoverage.ts] ////

//// [staticMatchCoverage.ts]
// Every member has to be covered, and every handler has to be reachable.

type Shape = { kind: "circle"; radius: double } | { kind: "square"; side: double } | { kind: "point" };
type Circle = { kind: "circle"; radius: double };

const uncovered = (v: string | double | undefined) => match(v, (s: string) => s);
const oneLeft = (v: Shape) => match(v, (c: Circle) => "circle", (s: { kind: "square"; side: double }) => "square");
const literalLeaves = (v: string) => match(v, (a: "a") => "a");
const literals = (v: "a" | "b" | boolean) => match(v, (a: "a") => "a", (b: true) => "true");
const noHandlers = (v: string) => match(v);

const neverFits = (v: string | double) => match(v, (b: bigint) => "bigint", rest => rest);
const taken = (v: string | double) => match(v, (s: string) => s, (a: "a") => "a", rest => rest);
const twice = (v: string | double) => match(v, (s: string) => s, (s: string) => s, rest => rest);
const nothingLeft = (v: string | double) => match(v, (s: string) => s, (d: double) => d, rest => rest);
const afterRest = (v: string | double) => match(v, rest => rest, (d: double) => d);
const otherKind = (v: Shape) => match(v, (list: double[]) => "list", (f: () => string) => "function", rest => "shape");
const otherProperty = (v: { x: 1; y: double } | string) => match(v, (o: { x: 1; y?: string }) => o, rest => rest);
const otherLiteral = (v: "a" | "b") => match(v, (c: "c") => "c", rest => rest);
// Neither the other kind of number.
const doubleForBigint = (v: bigint) => match(v, (d: double) => d, rest => rest);
const bigintForDouble = (v: double) => match(v, (three: 3) => three, rest => rest);
// The wrong order of functions. A function without parameters also has the other type.
type F = (() => string) | ((name: string) => string);
const order = (v: F) => match(v, (f: (name: string) => string) => f("a"), (f: () => string) => f());

// With contents: a value that fits only sometimes is left for the later handlers.
type Contents = { x: bigint; y: string | double };
const contentsLeft = (v: Contents) => match(v, (o: { x: 1 }) => "one");
const twoProperties = (v: { a: "a" | "b"; b: "a" | "b" }) => match(v, (o: { a: "a"; b: "a" }) => "a", (o: { a: "b"; b: "b" }) => "b");
const contentsTaken = (v: Contents) => match(v, (o: { x: bigint }) => "bigint", (o: { x: 1 }) => "one");
const contentsNever = (v: Contents) => match(v, (o: { x: string }) => "string", rest => "rest");
const contentsTwice = (v: { x: string | double }) => match(v, (o: { x: string }) => "string", (o: { x: "a" }) => "a", rest => "rest");
const deepNever = (v: { a: Contents[]; b: [Contents] }) => match(v, (o: { b: [{ y: bigint }] }) => "bigint", rest => "rest");
const wrongLength = (v: [string, string] | string) => match(v, (list: [string]) => "one", rest => "rest");
const emptyLeft = (v: string[]) => match(v, (list: [string, ...string[]]) => "some");
const someLeft = (v: string[]) => match(v, (list: []) => "none", (list: [string, string]) => "two");
const literalLeft = (v: { kind: "a" | "b" | "c"; x: double }) => match(v, (o: { kind: "a" }) => "a", (o: { kind: "b" }) => "b");
const covered = (v: string[]) => match(v, (list: []) => "none", (list: [string, ...string[]]) => "some", rest => "rest");

export {};


//// [staticMatchCoverage.js]
// Every member has to be covered, and every handler has to be reachable.
const uncovered = (v) => match(v, (s) => s);
const oneLeft = (v) => match(v, (c) => "circle", (s) => "square");
const literalLeaves = (v) => match(v, (a) => "a");
const literals = (v) => match(v, (a) => "a", (b) => "true");
const noHandlers = (v) => match(v);
const neverFits = (v) => match(v, (b) => "bigint", rest => rest);
const taken = (v) => match(v, (s) => s, (a) => "a", rest => rest);
const twice = (v) => match(v, (s) => s, (s) => s, rest => rest);
const nothingLeft = (v) => match(v, (s) => s, (d) => d, rest => rest);
const afterRest = (v) => match(v, rest => rest, (d) => d);
const otherKind = (v) => match(v, (list) => "list", (f) => "function", rest => "shape");
const otherProperty = (v) => match(v, (o) => o, rest => rest);
const otherLiteral = (v) => match(v, (c) => "c", rest => rest);
// Neither the other kind of number.
const doubleForBigint = (v) => match(v, (d) => d, rest => rest);
const bigintForDouble = (v) => match(v, (three) => three, rest => rest);
const order = (v) => match(v, (f) => f("a"), (f) => f());
const contentsLeft = (v) => match(v, (o) => "one");
const twoProperties = (v) => match(v, (o) => "a", (o) => "b");
const contentsTaken = (v) => match(v, (o) => "bigint", (o) => "one");
const contentsNever = (v) => match(v, (o) => "string", rest => "rest");
const contentsTwice = (v) => match(v, (o) => "string", (o) => "a", rest => "rest");
const deepNever = (v) => match(v, (o) => "bigint", rest => "rest");
const wrongLength = (v) => match(v, (list) => "one", rest => "rest");
const emptyLeft = (v) => match(v, (list) => "some");
const someLeft = (v) => match(v, (list) => "none", (list) => "two");
const literalLeft = (v) => match(v, (o) => "a", (o) => "b");
const covered = (v) => match(v, (list) => "none", (list) => "some", rest => "rest");
export {};

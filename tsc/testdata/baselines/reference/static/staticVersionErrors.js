//// [tests/cases/static/staticVersionErrors.ts] ////

//// [staticVersionErrors.ts]
// The program is only wrong where a function would need a version that can't be known.

const show = <T>(v: T): string => match(v, (s: string) => s, (f: () => string) => f(), rest => "other");
const once = <T>(v: T): string => match(v, (s: string) => s, rest => "other");

// Stored or passed while still generic.
const tools: { show: <T>(v: T) => string; once: <T>(v: T) => string } = { show, once };
const list = [show];
const alias = show;
const aliasOnce = once;
const use = (f: <T>(v: T) => string): string => f("s");
console.log(use(show), use(once));
const annotated: <T>(v: T) => string = v => match(v, (f: () => string) => f(), rest => "other");
const inRecord = { show: <T>(v: T): string => match(v, (f: () => string) => f(), rest => "other") };
const returned = () => <T>(v: T): string => match(v, (f: () => string) => f(), rest => "other");
const through = <T>(v: T) => { const inner = <U>(w: U): string => match(w, (t: T) => "T", rest => "rest"); return inner; };
const known = <T>(v: T) => (w: string): string => match(w, (t: T) => "T", rest => "rest");
console.log(known("s")("s"), known(1.5)("s"));

// Every call tests a deeper type.
const count = <T>(j: Json, n: bigint): bigint => match(j, (x: T) => n, rest => count<{ inner: T }>(rest, n + 1));
console.log(count<string>("s", 0));
const even = <T>(j: Json): string => match(j, (x: T) => "even", rest => odd<T[]>(rest));
const odd = <T>(j: Json): string => match(j, (x: T) => "odd", rest => even<{ inner: T }>(rest));

// This ends, because the types change places.
const change = <T, U>(j: Json, n: bigint): bigint => n === 0 ? 0 : match(j, (x: T) => n, rest => change<U, T>(rest, n - 1));
console.log(change<string, null>(null, 5));

// A stored generic function doesn't give its result new labels.
type G = () => double;
const g: G = () => 1.5;
const orF = <T>(v: T): T | (() => string) => v;
const box = { orF };
const labelled = box.orF(g);

// The type argument can declare `y` with another type.
const optional = <T extends { x: 1 }>(v: T): { x: 1; y?: string } => v;

// There is no test for some type arguments. The error is at the call that gives them.
const isT = <T>(v: string, w: T): string => match(v, (t: T) => "T", rest => "rest");
const calls = <T>(v: T): string => isT("s", v);
console.log(isT<`a${string}`>("s", "a"), isT("s", "a"), calls<`b${string}`>("b"), calls("b"));

export {};


//// [staticVersionErrors.js]
// The program is only wrong where a function would need a version that can't be known.
const show = (v) => match(v, (s) => s, (f) => f(), rest => "other");
const once = (v) => typeof v === "string" ? ((s) => s)(v) : (rest => "other")(v);
// Stored or passed while still generic.
const tools = { show, once };
const list = [show];
const alias = show;
const aliasOnce = once;
const use = (f) => f("s");
console.log(use(show), use(once));
const annotated = v => match(v, (f) => f(), rest => "other");
const inRecord = { show: (v) => match(v, (f) => f(), rest => "other") };
const returned = () => (v) => match(v, (f) => f(), rest => "other");
const through = () => { };
const known = (v) => (w) => ((t) => "T")(w);
const known_1 = (v) => (w) => (rest => "rest")(w);
console.log(known("s")("s"), known_1(1.5)("s"));
// Every call tests a deeper type.
const count = (j, n) => match(j, (x) => n, rest => count(rest, n + 1n));
console.log(count("s", 0n));
const even = () => { };
const odd = () => { };
// This ends, because the types change places.
const change = (j, n) => n === 0n ? 0n : typeof j === "string" ? ((x) => n)(j) : (rest => change_1(rest, n - 1n))(j);
const change_1 = (j, n) => n === 0n ? 0n : j === null ? ((x) => n)(j) : (rest => change(rest, n - 1n))(j);
console.log(change(null, 5n));
const g = () => 1.5;
const orF = (v) => v;
const box = { orF };
const labelled = box.orF(g);
// The type argument can declare `y` with another type.
const optional = (v) => v;
// There is no test for some type arguments. The error is at the call that gives them.
const isT = (v, w) => /^a[^]*$/.test(v) ? ((t) => "T")(v) : (rest => "rest")(v);
const isT_1 = (v, w) => ((t) => "T")(v);
const isT_2 = (v, w) => /^b[^]*$/.test(v) ? ((t) => "T")(v) : (rest => "rest")(v);
const calls = (v) => isT_2("s", v);
const calls_1 = (v) => isT_1("s", v);
console.log(isT("s", "a"), isT_1("s", "a"), calls("b"), calls_1("b"));
export {};

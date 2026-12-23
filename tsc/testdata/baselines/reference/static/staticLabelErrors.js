//// [tests/cases/static/staticLabelErrors.ts] ////

//// [staticLabelErrors.ts]
// Generic code can't label a function that it receives as a `T`, so a call is an error if its type arguments create a
// union in which only functions tell members apart.

type F = () => string;
type G = () => double;
type FG = F | G;
const f: F = () => "s";
const g: G = () => 1.0;
const list: FG[] = [f, g];

// The functions in `T` already have labels.
const identity = <T>(v: T): T => v;
const apply = <T, U>(v: T, use: (v: T) => U): U => use(v);
const a = identity<FG>(f);
const b = identity(list);
const c = identity({ h: list });
const d = apply(list, v => "s");
const e: (v: FG) => FG = identity;
const q = list[Symbol.iterator]();
const r = [f][Symbol.iterator]();
console.log(list.length, "s", 1.0);

// Not ambiguous, so no label is needed.
const i = identity(f);
const j = identity<{ k: "a"; h: F } | { k: "b"; h: G } | undefined>({ k: "a", h: f });
const k = identity((v: FG) => v);
const l = apply<double, (v: FG) => void>(1.0, v => (h: FG) => undefined);

// A union that becomes ambiguous.
const orF = <T>(v: T, b: boolean): T | F => b ? v : f;
const pass = <T>(v: T, use: (v: T | F) => string): string => use(v);
const m = orF(1.0, true);
const n = orF(g, true); // Error
const o = pass(g, v => "s"); // Error
const p = orF<FG>(g, true); // Error

// The functions have labels, but for different unions.
const either = <T, U>(v: T, w: U, b: boolean): T | U => b ? v : w;
const s = either<FG, G | F>(f, g, true); // Error

// The type argument is given without a call, or a union is a property of a generic type.
const t = orF<G>; // Error
interface Box<T> { v: T | F; }
const unbox = <T>(v: Box<T>): T | F => v.v;
const box: Box<G> = { v: g };
const u = unbox(box); // Error
const record = <T>(v: { x: 1.0; h: T } | { x: 1.0; h: F }) => v;
const v = record<G>({ x: 1.0, h: g }); // Error
const w: (v: G, b: boolean) => G | F = orF; // Error

// The constraint has labels, but the type argument may have none.
const x = <T extends { h: FG }>(v: T): F | (() => void) => v.h; // Error
const y = <T extends { h: FG }>(v: T): { h: FG } => v; // Error

// The label of one argument depends on another one.
const z: (...args: ["a", F] | ["b", G]) => void = (k, h) => { h(); }; // Error

// A method of the library has to be called on its object.
const iterators = (b: boolean) => b ? [f][Symbol.iterator]() : [g][Symbol.iterator]();
const next = iterators(true).next(); // Error

export {};


//// [staticLabelErrors.js]
// Generic code can't label a function that it receives as a `T`, so a call is an error if its type arguments create a
// union in which only functions tell members apart.
const f = () => "s";
const g = () => 1.0;
const list = [__label_1(f, 0), __label_1(g, 1)];
// The functions in `T` already have labels.
const identity = (v) => v;
const apply = (v, use) => use(v);
const a = identity(__label_1(f, 0));
const b = identity(list);
const c = identity({ h: list });
const d = apply(list, v => "s");
const e = identity;
const q = list[Symbol.iterator]();
const r = [f][Symbol.iterator]();
console.log(BigInt(list.length), "s", 1.0);
// Not ambiguous, so no label is needed.
const i = identity(f);
const j = identity({ k: "a", h: f });
const k = identity((v) => v);
const l = apply(1.0, v => (h) => undefined);
// A union that becomes ambiguous.
const orF = (v, b) => b ? v : f;
const pass = (v, use) => use(v);
const m = orF(1.0, true);
const n = orF(g, true); // Error
const o = pass(g, v => "s"); // Error
const p = orF(__label_1(g, 1), true); // Error
// The functions have labels, but for different unions.
const either = (v, w, b) => b ? v : w;
const s = either(__label_1(f, 0), __label_1(g, 0), true); // Error
// The type argument is given without a call, or a union is a property of a generic type.
const t = orF; // Error
const unbox = (v) => v.v;
const box = __convert_1({ v: g });
const u = unbox(box); // Error
const record = (v) => v;
const v = record(__convert_2({ x: 1.0, h: g })); // Error
const w = orF; // Error
// The constraint has labels, but the type argument may have none.
const x = (v) => v.h; // Error
const y = (v) => v; // Error
// The label of one argument depends on another one.
const z = (k, h) => { h(); }; // Error
// A method of the library has to be called on its object.
const iterators = (b) => b ? [f][Symbol.iterator]() : [g][Symbol.iterator]();
const next = iterators(true).next(); // Error
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_1(v) {
    return { v: __label_1(v.v, 0) };
}
function __convert_2(v) {
    return { x: v.x, h: __label_1(v.h, 0) };
}
export {};

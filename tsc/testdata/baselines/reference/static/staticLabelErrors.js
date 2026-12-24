//// [tests/cases/static/staticLabelErrors.ts] ////

//// [staticLabelErrors.ts]
// If type arguments create a union in which only functions tell members apart, a generic function needs a version that
// labels them. The remaining errors are about functions that can't get a label.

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
console.log(list.length, "s", 1.0);

// Not ambiguous, so no label is needed.
const i = identity(f);
const j = identity<{ k: "a"; h: F } | { k: "b"; h: G } | undefined>({ k: "a", h: f });
const k = identity((v: FG) => v);
const l = apply<double, (v: FG) => void>(1.0, v => (h: FG) => undefined);

// A union that becomes ambiguous. The functions have versions for that.
const orF = <T>(v: T, b: boolean): T | F => b ? v : f;
const pass = <T>(v: T, use: (v: T | F) => string): string => use(v);
const m = orF(1.0, true);
const n = orF(g, true);
const o = pass(g, v => "s");
const p = orF<FG>(g, true);

// The functions have labels, but for different unions.
const either = <T, U>(v: T, w: U, b: boolean): T | U => b ? v : w;
const s = either<FG, G | F>(f, g, true);

// The type argument is given without a call, or a union is a property of a generic type.
const t = orF<G>;
interface Box<T> { v: T | F; }
const unbox = <T>(v: Box<T>): T | F => v.v;
const box: Box<G> = { v: g };
const u = unbox(box);
const record = <T>(v: { x: 1.0; h: T } | { x: 1.0; h: F }) => v;
const v = record<G>({ x: 1.0, h: g });
const w: (v: G, b: boolean) => G | F = orF;

// The constraint has labels, but the type argument may have none.
const x = <T extends { h: FG }>(v: T): F | (() => void) => v.h;
const y = <T extends { h: FG }>(v: T): { h: FG } => v;

// The label of one argument depends on another one.
const z: (...args: ["a", F] | ["b", G]) => void = (k, h) => { h(); }; // Error

// A method of the library has to be called on its object.
const lists = (b: boolean): F[] | G[] => b ? [f] : [g];
const filtered = lists(true).filter(v => true); // Error

export {};


//// [staticLabelErrors.js]
// If type arguments create a union in which only functions tell members apart, a generic function needs a version that
// labels them. The remaining errors are about functions that can't get a label.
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
console.log(BigInt(list.length), "s", 1.0);
// Not ambiguous, so no label is needed.
const i = identity(f);
const j = identity({ k: "a", h: f });
const k = identity((v) => v);
const l = apply(1.0, v => (h) => undefined);
// A union that becomes ambiguous. The functions have versions for that.
const orF = (v, b) => b ? v : f;
const orF_1 = (v, b) => b ? __label_1(v, 0) : __label_1(f, 1);
const orF_2 = (v, b) => b ? v : __label_1(f, 0);
const pass = (v, use) => use(v);
const pass_1 = (v, use) => use(__label_1(v, 0));
const m = orF(1.0, true);
const n = orF_1(g, true);
const o = pass_1(g, v => "s");
const p = orF_2(__label_1(g, 1), true);
// The functions have labels, but for different unions.
const either = (v, w, b) => b ? v : w;
const either_1 = (v, w, b) => b ? v : __convert_1(w);
const s = either_1(__label_1(f, 0), __label_1(g, 0), true);
// The type argument is given without a call, or a union is a property of a generic type.
const t = orF_1;
const unbox = (v) => v.v;
const box = __convert_2({ v: g });
const u = unbox(box);
const record = (v) => v;
const v = record(__convert_3({ x: 1.0, h: g }));
const w = orF_1;
// The constraint has labels, but the type argument may have none.
const x = () => { };
const y = () => { };
// The label of one argument depends on another one.
const z = (k, h) => { h(); }; // Error
// A method of the library has to be called on its object.
const lists = (b) => b ? __convert_4([f]) : __convert_6([g]);
const filtered = lists(true).filter(v => true); // Error
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_1(v) {
    return v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
function __convert_2(v) {
    return { v: __label_1(v.v, 0) };
}
function __convert_3(v) {
    return { x: v.x, h: __label_1(v.h, 0) };
}
function __convert_4(v) {
    return v.map(__convert_5);
}
function __convert_5(f) {
    return __label_1(f, 0);
}
function __convert_6(v) {
    return v.map(__convert_7);
}
function __convert_7(f) {
    return __label_1(f, 1);
}
export {};

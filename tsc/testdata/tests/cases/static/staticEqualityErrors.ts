// @static: true

type Point = { x: double };

// Functions can't be compared, and neither can values that contain one on both sides.
const a = (p: () => double, q: () => double): boolean => p === q;
const b = (p: { x: double; f: () => double }, q: { x: double; f: () => double }): boolean => p !== q;
const c = (p: (() => double)[], q: (() => double)[] | undefined): boolean => p === q;
const d = (p: { f?: () => double }, q: { f?: () => double }): boolean => p === q;
type Tree = { children: { [key: string]: Tree }; show: (v: string) => string };
const e = (p: Tree, q: Tree): boolean => p === q;
class Handler {
    constructor(public name: string, private run: () => string) {}
    show(): string { return this.run(); }
}
const f = (p: Handler, q: Handler): boolean => p === q;
const g = (p: Handler): boolean => p.show === p.show;

// These values are never equal, because only one side has a property that always has a value, or both have different values.
const h = (p: Point, q: { x: double; y: double }): boolean => p === q;
const i = (p: Point, q: { y?: double }): boolean => p === q;
const j = (p: Point[], q: { y: double }[]): boolean => p === q;
const k = (p: Point, q: { [key: string]: string }): boolean => p !== q;
const l = (p: Point): boolean => p === { x: 1.0, y: 2.0 };
const m = (p: { [key: string]: string }): boolean => p === { x: 1.0 };
class Meter {
    constructor(public x: double) {}
}
class Foot {
    constructor(public x: double) {}
}

// These are of different kinds, or have different types at the same place.
const n = (p: Meter, q: Foot): boolean => p === q;
const o = (p: Meter, q: Point): boolean => p === q;
const p = (p: Point, q: string[]): boolean => p === q;
const q = (p: Point, q: { x: string }): boolean => p === q;
const r = (p: [double], q: [double, double]): boolean => p === q;
const s = (p: double, q: bigint): boolean => p === q;
const t = (p: { x: double }, q: { x: bigint }): boolean => p === q;
const u = (p: { kind: "a" }, q: { kind: "b" }): boolean => p === q;
const v = (p: double): boolean => p === 9007199254740993;

// The values of these type parameters can contain functions.
const w = <T>(p: T, q: T): boolean => p === q;
const x = <T extends Point>(p: T, q: T): boolean => p === q;
const y = <T extends Point | string>(p: T, q: T): boolean => p === q;
const z = <T>(p: T | undefined, q: T): boolean => p === q;
const aa = <T extends Data, K extends keyof T>(p: T, key: K): boolean => p[key] === p[key];
const ab = <U, T extends U | string>(p: T, q: T): boolean => p === q;
const ac = <T>(p: { x: T }, q: { x: T }): boolean => p === q;

// The type argument can have more properties.
const ad = <T extends Data & Point>(p: T, q: Point): boolean => p === q;
const ae = <T extends Data, U extends Data>(p: T, q: U): boolean => p === q;

// Functions aren't `Data`.
const same = <T extends Data>(p: T, q: T): boolean => p === q;
same(() => 1.0, () => 1.0);
same({ x: 1.0, f: () => 1.0 }, { x: 1.0, f: () => 1.0 });
same<(() => double) | undefined>(undefined, undefined);
same(new Handler("a", () => "a"), new Handler("a", () => "a"));
const af = <T>(p: T): boolean => same(p, p);
const ag: (p: () => double, q: () => double) => boolean = same;
const ah: <T>(p: T, q: T) => boolean = same;
type Box<T extends Data> = { value: T };
type ai = Box<() => double>;

// `Data` can only be a constraint.
const aj: Data = 1.5;
type ak = Data[];
type al = Data & Point;
const am = <T extends Data | undefined>(p: T): T => p;
const an = <T extends { value: Data }>(p: T): T => p;
const ao = <T extends (Data & Point)>(p: T): T => p;

// Whether `1` widens depends on the type argument, so this needs versions.
const ap = <T extends Data>(p: T | 1, q: T): boolean => p === q;
const stored = [ap];

// Only one error is reported.
const aq = (p: Point, q: Point): boolean => p == q;

// Nothing tells the members of `p` apart, so the runtime doesn't know whether `x` is a literal.
const ar = (p: { x: 1.0 } | { x: double; y: string }, q: { x: decimal } | { x: bigint; y: string }): boolean => p === q;
const as = <T extends Data>(p: { x: 1.0 } | { x: T; y: string }, q: { x: decimal } | { x: bigint; y: string }): boolean => p === q;
as<double>({ x: 1.0 }, { x: 1 });

// These types contain ever larger types. No version of them has a function, so two values of the same type can be compared.
type Growing<T> = { value: T; next?: Growing<T[]> };
const at = (p: Growing<double>, q: Growing<double>): boolean => p === q;
const av = <T extends Data>(p: Growing<T>, q: Growing<T>): boolean => p === q;
const aw = (p: { x: Growing<string> }[], q: { x: Growing<string> }[]): boolean => p === q;

// For different types, each level would need other code.
const au = (p: Growing<double>, q: Growing<3>): boolean => p !== q;
type Branching<T> = { value: T; left?: Branching<T[]>; right?: Branching<[T]> };
const ax = (p: Branching<double>, q: Branching<bigint | double>): boolean => p === q;

// The functions are found first.
type GrowingCalls<T> = { next?: GrowingCalls<T[]>; value: T; call: () => T };
const ay = (p: GrowingCalls<double>, q: GrowingCalls<double>): boolean => p === q;
const az = <T>(p: Growing<T>, q: Growing<T>): boolean => p === q;
const ba = (p: Growing<() => double>, q: Growing<() => double>): boolean => p === q;
type GrowingToCalls<T> = { value: T; next?: GrowingToCalls<() => T> };
const bb = (p: GrowingToCalls<double>, q: GrowingToCalls<double>): boolean => p === q;
type GrowingMapped<T> = { value: T; next?: GrowingMapped<{ [K in keyof T]: () => T[K] }> };
const bc = (p: GrowingMapped<{ x: double }>, q: GrowingMapped<{ x: double }>): boolean => p === q;
type GrowingChoice<T> = { value: T extends double[][][] ? () => double : double; next?: GrowingChoice<T[]> };
const bd = (p: GrowingChoice<double>, q: GrowingChoice<double>): boolean => p === q;
same<Growing<() => double>>({ value: () => 1.0 }, { value: () => 1.0 });

// The compiler can't tell whether a larger version has a function.
type GrowingUnused<T> = { value: double; next?: GrowingUnused<() => T> };
const be = (p: GrowingUnused<double>, q: GrowingUnused<double>): boolean => p === q;
type GrowingCopy<T> = { value: T; next?: GrowingCopy<{ inner: { [K in keyof T]: T[K] } }> };
const bf = (p: GrowingCopy<{ x: double }>, q: GrowingCopy<{ x: double }>): boolean => p === q;
type GrowingDeep<T> = { value: T extends { x: infer U } ? U : double; next?: GrowingDeep<{ y: T }> };
const bg = (p: GrowingDeep<double>, q: GrowingDeep<double>): boolean => p === q;
same<GrowingUnused<double>>({ value: 1.0 }, { value: 1.0 });

// A literal widens next to the ever larger type, whose parts aren't all known.
const bh = (p: { value: 3; next?: undefined } | Growing<double>, q: Growing<double>): boolean => p === q;

// The properties of these types aren't known, but all of them can be functions.
type Calls<T> = { [K in keyof T]: () => T[K] };
type Record<K extends string, T> = { [P in K]: T };
const bi = <T extends Data>(p: Calls<T>, q: Calls<T>): boolean => p === q;
const bj = <T extends Data>(p: Calls<T>, q: Calls<T>): boolean => same(p, q);
const bk = <T extends Data>(p: { x: Calls<T> }[], q: { x: Calls<T> }[]): boolean => p === q;
const bl = <K extends string>(p: Record<K, () => double>, q: Record<K, () => double>): boolean => p === q;
const bm = <T>(p: { [K in keyof T]: T }, q: { [K in keyof T]: T }): boolean => p === q;

// If the type argument is a class, its methods are properties of these types.
type Partial<T> = { [K in keyof T]?: T[K] };
type Pick<T, K extends keyof T> = { [P in K]: T[P] };
const bn = <T extends Data>(p: Partial<T>, q: Partial<T>): boolean => p === q;
const bo = <T extends Data, K extends keyof T>(p: Pick<T, K>, q: Pick<T, K>): boolean => p === q;

// The type argument can have more properties than the constraint.
const bp = <K extends string, T extends Record<K, double>>(p: T, q: T): boolean => p === q;

// A primitive isn't a record, also if the record has no required property. Every type can be compared with `undefined`.
const bq = (p: {}, q: string): boolean => p === q;
const br = (p: { x?: double }[], q: bigint[]): boolean => p === q;
const bs = <T extends { x?: double }>(p: T, q: string): boolean => p === q;
const bt = (p: { x?: double }, q: undefined): boolean => p === q;

// Next to an ever larger type, a function can also be in a class, in a type of the library, or in the type argument for a function
// around a local type.
class Callback {
    readonly call: () => double;
    constructor() {
        this.call = () => 1.0;
    }
}
type GrowingClass<T> = { left?: GrowingClass<T[]>; right?: GrowingClass<{ inner: T }>; callback: Callback };
const ca = (p: GrowingClass<double>, q: GrowingClass<double>): boolean => p === q;
type GrowingIterable<T> = { left?: GrowingIterable<T[]>; right?: GrowingIterable<{ inner: T }>; values: Iterable<T, undefined, undefined> };
const cb = (p: GrowingIterable<double>, q: GrowingIterable<double>): boolean => p === q;
const cc = <T>(value: T): boolean => {
    type Local<U> = { value: T; own: U; next?: Local<U[]> };
    const local: Local<double> = { value, own: 1.0 };
    return local === local;
};

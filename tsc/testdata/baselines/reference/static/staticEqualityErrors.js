//// [tests/cases/static/staticEqualityErrors.ts] ////

//// [staticEqualityErrors.ts]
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

// These values are never equal, because their properties differ.
const h = (p: Point, q: { x: double; y: double }): boolean => p === q;
const i = (p: Point, q: { x: double; y?: double }): boolean => p === q;
const j = (p: Point[], q: { y: double }[]): boolean => p === q;
const k = (p: Point, q: { [key: string]: double }): boolean => p !== q;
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

// These types contain ever larger types, so the search for functions would never end.
type Growing<T> = { value: T; next?: Growing<T[]> };
const at = (p: Growing<double>, q: Growing<double>): boolean => p === q;
const au = (p: Growing<double>, q: Growing<3>): boolean => p !== q;
const av = <T extends Data>(p: Growing<T>, q: Growing<T>): boolean => p === q;
const aw = (p: { x: Growing<string> }[], q: { x: Growing<string> }[]): boolean => p === q;
type Branching<T> = { value: T; left?: Branching<T[]>; right?: Branching<[T]> };
const ax = (p: Branching<double>, q: Branching<bigint | double>): boolean => p === q;

// The functions are found first.
type GrowingCalls<T> = { next?: GrowingCalls<T[]>; value: T; call: () => T };
const ay = (p: GrowingCalls<double>, q: GrowingCalls<double>): boolean => p === q;
const az = <T>(p: Growing<T>, q: Growing<T>): boolean => p === q;


//// [staticEqualityErrors.js]
import { equal as __equal, toDecimal as __toDecimal } from "./ts-static-runtime.mjs";
import { Handler as __Handler, Meter as __Meter, Foot as __Foot } from "./staticEqualityErrors.classes.mjs";
// Functions can't be compared, and neither can values that contain one on both sides.
const a = (p, q) => __equal(p, q);
const b = (p, q) => !__equal(p, q);
const c = (p, q) => __equal(p, q);
const d = (p, q) => __equal(p, q);
const e = (p, q) => __equal(p, q);
class Handler extends __Handler {
    name;
    run;
    constructor(name, run) {
        super();
        this.name = name;
        this.run = run;
    }
    show() { return this.run(); }
}
const f = (p, q) => __equal(p, q);
const g = (p) => __equal(__bind_1(p, "show"), __bind_1(p, "show"));
// These values are never equal, because their properties differ.
const h = (p, q) => __equal(p, q);
const i = (p, q) => __equal(p, q);
const j = (p, q) => __equal(p, q);
const k = (p, q) => !__equal(p, q);
const l = (p) => __equal(p, { x: 1.0, y: 2.0 });
const m = (p) => __equal(p, { x: 1.0 });
class Meter extends __Meter {
    x;
    constructor(x) {
        super();
        this.x = x;
    }
}
class Foot extends __Foot {
    x;
    constructor(x) {
        super();
        this.x = x;
    }
}
// These are of different kinds, or have different types at the same place.
const n = (p, q) => __equal(p, q);
const o = (p, q) => __equal(p, q);
const p = (p, q) => __equal(p, q);
const q = (p, q) => __equal(p, q);
const r = (p, q) => __equal(p, q);
const s = (p, q) => p === q;
const t = (p, q) => __equal(p, q);
const u = (p, q) => __equal(p, q);
const v = (p) => p === 9007199254740993n;
// The values of these type parameters can contain functions.
const w = (p, q) => __equal(p, q);
const x = (p, q) => __equal(p, q);
const y = (p, q) => __equal(p, q);
const z = (p, q) => __equal(p, q);
const aa = (p, key) => __equal(__get_1(p, key), __get_1(p, key));
const ab = (p, q) => __equal(p, q);
const ac = (p, q) => __equal(p, q);
// The type argument can have more properties.
const ad = (p, q) => __equal(p, q);
const ae = (p, q) => __equal(p, q);
// Functions aren't `Data`.
const same = (p, q) => __equal(p, q);
same(() => 1.0, () => 1.0);
same({ x: 1.0, f: () => 1.0 }, { x: 1.0, f: () => 1.0 });
same(undefined, undefined);
same(new Handler("a", () => "a"), new Handler("a", () => "a"));
const af = (p) => same(p, p);
const ag = same;
const ah = same;
// `Data` can only be a constraint.
const aj = 1.5;
const am = (p) => p;
const an = (p) => p;
const ao = (p) => p;
// Whether `1` widens depends on the type argument, so this needs versions.
const ap = (p, q) => p === q;
const stored = [ap];
// Only one error is reported.
const aq = (p, q) => p == q;
// Nothing tells the members of `p` apart, so the runtime doesn't know whether `x` is a literal.
const ar = (p, q) => p === q;
const as = (p, q) => p === q;
as({ x: 1.0 }, { x: __toDecimal(1n) });
const at = (p, q) => __equal(p, q);
const au = (p, q) => !__equal(p, q, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { next: (a, b) => __equal(a, b, { value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b)))))))))))))))))))))))))))))))))))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b))))))))))))))))))))))))))))))))))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b)))))))))))))))))))))))))))))))))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b))))))))))))))))))))))))))))))))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b)))))))))))))))))))))))))))))))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b))))))))))))))))))))))))))))))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b)))))))))))))))))))))))))))))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b))))))))))))))))))))))))))))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b)))))))))))))))))))))))))))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b))))))))))))))))))))))))))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b)))))))))))))))))))))))))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b))))))))))))))))))))))))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b)))))))))))))))))))))))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b))))))))))))))))))))))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b)))))))))))))))))))))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b))))))))))))))))))))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b)))))))))))))))))))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b))))))))))))))))))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b)))))))))))))))))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b))))))))))))))))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b)))))))))))))))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b))))))))))))))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b)))))))))))))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b))))))))))))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b)))))))))))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b))))))))))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b)))))))))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b))))))))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b)))))))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b))))))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b)))))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b))))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b)))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b))))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b)))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b))))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b)))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b))))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b)))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b))))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b)))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b))))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b)))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b))))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b)))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b))) }), value: (a, b) => __equal(a, b, {}, (a, b) => __equal(a, b, {}, (a, b) => a == b)) }), value: (a, b) => __equal(a, b, {}, (a, b) => a == b) }), value: (a, b) => a == b });
const av = (p, q) => __equal(p, q);
const aw = (p, q) => __equal(p, q);
const ax = (p, q) => __equal(p, q);
const ay = (p, q) => __equal(p, q);
const az = (p, q) => __equal(p, q);
function __bind_1(v, name) {
    const f = v?.[name];
    return f === void 0 || Object.hasOwn(v, name) ? f : f.bind(v);
}
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
//// [staticEqualityErrors.classes.mjs]
import { Class as __Class } from "./ts-static-runtime.mjs";
export class Handler extends __Class {}
export class Meter extends __Class {}
export class Foot extends __Class {}
//// [ts-static-runtime.mjs]
// The runtime of ts-static. All files of a program share it, so that they recognise each other's values.

// All classes extend this one, also those of the program. So `v instanceof Class` tells their values apart from records.
export class Class {}

// An expected failure. Unlike an error of JavaScript, it has no stack trace.
export class Error extends Class {
    constructor(message) {
        super();
        this.message = message;
    }
}

// An exact number: `digits` times ten to the power of `exponent`. The digits are a whole number that doesn't end in a zero,
// so equal numbers have equal fields.
export class decimal extends Class {
    constructor(digits, exponent) {
        super();
        this.digits = digits;
        this.exponent = exponent;
    }
    // Writes the number as JavaScript does, but with every digit.
    toString() {
        const sign = this.digits.startsWith("-") ? "-" : "";
        const digits = this.digits.slice(sign.length);
        const point = BigInt(digits.length) + this.exponent;
        if (point <= -6n || point > 21n) {
            const fraction = digits.length > 1 ? "." + digits.slice(1) : "";
            return `${sign}${digits[0]}${fraction}e${point > 0n ? "+" : ""}${point - 1n}`;
        }
        const length = Number(point);
        if (length <= 0) return `${sign}0.${"0".repeat(-length)}${digits}`;
        return sign + (length < digits.length ? `${digits.slice(0, length)}.${digits.slice(length)}` : digits.padEnd(length, "0"));
    }
    [Symbol.for("nodejs.util.inspect.custom")](depth, options) {
        return options.stylize(this.toString(), "number");
    }
}

// Compares the contents of two values. A missing property equals `undefined`, and `NaN` equals itself. `parts` has functions that
// compare certain properties or elements, and `rest` compares all others. They don't apply to classes.
export function equal(a, b, parts = {}, rest = (a, b) => equal(a, b)) {
    if (a === b || a !== a && b !== b) return true;
    if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
    const equalPart = (key, x, y) => (Object.hasOwn(parts, key) ? parts[key] : rest)(x, y);
    if (Array.isArray(a) || Array.isArray(b)) {
        return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => equalPart(i, x, b[i]));
    }
    // Some records have no prototype, so it only matters for classes.
    if (a instanceof Class || b instanceof Class) {
        return Object.getPrototypeOf(a) === Object.getPrototypeOf(b) && Object.keys(a).every(key => equal(a[key], b[key]));
    }
    return Object.keys(a).every(key => equalPart(key, a[key], Object.hasOwn(b, key) ? b[key] : undefined)) &&
        Object.keys(b).every(key => b[key] === undefined || Object.hasOwn(a, key));
}

// Compares a value with one whose number was written as a literal, which is compared as a number of the value's type. `exact` is
// the `decimal` if the literal is rounded. If `type` is given, only numbers of this JavaScript type come from literals.
export function equalLiteral(value, literal, exact, type = typeof literal) {
    const isBigInt = typeof literal === "bigint";
    if (typeof literal !== type || !isBigInt && !Number.isFinite(literal)) return equal(value, literal);
    if (value instanceof decimal) return equal(value, exact ?? toDecimal(literal));
    return isBigInt && typeof value === "number" ? value == literal : value === literal;
}

// Converts a `bigint`, a finite number or the text of a number, which can also be written as `+1`, `1.` or `.5`.
export function toDecimal(value) {
    const [, sign, whole, fraction = "", exponent = "0"] = /^\+?(-?)(\d*)(?:\.(\d*))?(?:[eE]([-+]?\d+))?$/.exec(String(value));
    const digits = whole + fraction;
    let start = 0, end = digits.length;
    while (start < end && digits[start] === "0") start++;
    while (end > start && digits[end - 1] === "0") end--;
    if (start === end) return new decimal("0", 0n);
    return new decimal(sign + digits.slice(start, end), BigInt(exponent) + BigInt(whole.length - end));
}

// Splits a text for an array pattern. `parts` has the index of a part for each group of the regular expression, and a function
// that reads the part from its text.
export function splitText(text, pattern, length, parts) {
    const result = new Array(length).fill(undefined);
    const groups = pattern.exec(text);
    parts.forEach(([index, read], i) => {
        const group = groups[i + 1];
        if (group !== undefined) result[index] = read === undefined ? group : read(group);
    });
    return result;
}

// Used if the first of several values can be a text with a `%`, which JavaScript would take as a format.
export const console = {
    log(...values) {
        if (typeof values[0] === "string") values.unshift("%s");
        globalThis.console.log(...values);
    },
};

export const JSON = {
    parse(text) {
        try {
            return globalThis.JSON.parse(text, (key, value, context) => typeof value === "number" ? toDecimal(context.source) : value);
        }
        catch (error) {
            // Everything else is a panic, such as valid JSON that is nested too deeply.
            if (error instanceof SyntaxError) return new Error(error.message);
            throw error;
        }
    },
};

export function toDouble(value) {
    return Number(`${value.digits}e${value.exponent}`);
}

const maximumDigits = 1_000_000n;

// The exponent can be so large that the result wouldn't fit into memory, so its size is checked first.
export function toBigint(value) {
    const sign = value.digits.startsWith("-") ? "-" : "";
    const digits = value.digits.slice(sign.length);
    const length = BigInt(digits.length) + value.exponent;
    if (length > maximumDigits) return new Error(`A bigint can't be made from a number with more than ${maximumDigits} digits`);
    if (length < 0n) return 0n;
    const whole = digits.slice(0, Number(length)).padEnd(Number(length), "0");
    const rounded = BigInt(whole) + (digits[Number(length)] >= "5" ? 1n : 0n);
    return sign ? -rounded : rounded;
}

// Only Node.js has files and arguments. The rest of the runtime also works elsewhere.
export const commandLineArguments = globalThis.process?.argv.slice(2) ?? [];

export function readTextFile(path) {
    let bytes;
    try {
        bytes = process.getBuiltinModule("node:fs").readFileSync(path);
    }
    catch (error) {
        return new Error(error.message);
    }
    try {
        return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    }
    catch {
        return new Error(`'${path}' is not a UTF-8 text file, or it is too large`);
    }
}

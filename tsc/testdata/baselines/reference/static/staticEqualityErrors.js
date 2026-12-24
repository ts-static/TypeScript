//// [tests/cases/static/staticEqualityErrors.ts] ////

//// [staticEqualityErrors.ts]
type Point = { x: double };

// Objects, arrays and functions would be compared by reference.
const a = (p: Point, q: Point): boolean => p === q;
const b = (p: Point, q: Point): boolean => p !== q;
const c = (p: string[], q: string[]): boolean => p === q;
const d = (p: () => double, q: () => double): boolean => p === q;
const e = (p: Point | undefined, q: Point | string): boolean => p === q;
const f = (p: { point: Point }): boolean => p.point === p.point;
const g = (p: Point): boolean => p === { x: 1.0 };

// So would the values of these type parameters.
const h = <T>(p: T, q: T): boolean => p === q;
const i = <T extends Point>(p: T, q: T): boolean => p === q;
const j = <T extends Point | string>(p: T, q: T): boolean => p === q;
const k = <T>(p: T | undefined, q: T): boolean => p === q;
const l = <T, K extends keyof T>(p: T, key: K): boolean => p[key] === p[key];
const m = <U, T extends U | string>(p: T, q: T): boolean => p === q;

// A literal can equal a `double` and a `bigint`.
const n = (v: double | bigint): boolean => v === 3;
const o = (v: double | bigint): boolean => 3 !== v;
const p = (v: double | bigint | string, w: 1 | 2): boolean => v === w;
const q = (v: { k: 3.0; a: string } | { k: bigint }): boolean => v.k === 3;
const r = <T extends double | bigint>(v: T): boolean => v === 3;
const s = <T extends 1 | 2>(v: double | bigint, w: T): boolean => v === w;
const t = <T>(v: T): boolean => v === 3;
const u = <T extends double>(v: T): boolean => v === 3;

// Only one error is reported.
const v = (p: Point, q: string[]): boolean => p === q;
const w = (p: Point, q: Point): boolean => p == q;


//// [staticEqualityErrors.js]
// Objects, arrays and functions would be compared by reference.
const a = (p, q) => p === q;
const b = (p, q) => p !== q;
const c = (p, q) => p === q;
const d = (p, q) => p === q;
const e = (p, q) => p === q;
const f = (p) => p.point === p.point;
const g = (p) => p === { x: 1.0 };
// So would the values of these type parameters.
const h = (p, q) => p === q;
const i = (p, q) => p === q;
const j = (p, q) => p === q;
const k = (p, q) => p === q;
const l = (p, key) => __get_1(p, key) === __get_1(p, key);
const m = (p, q) => p === q;
// A literal can equal a `double` and a `bigint`.
const n = (v) => v === 3n;
const o = (v) => 3n !== v;
const p = (v, w) => v === w;
const q = (v) => v.k === 3n;
const r = (v) => v === 3n;
const s = (v, w) => v === w;
const t = (v) => v === 3n;
const u = (v) => v === 3n;
// Only one error is reported.
const v = (p, q) => p === q;
const w = (p, q) => p == q;
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
export {};

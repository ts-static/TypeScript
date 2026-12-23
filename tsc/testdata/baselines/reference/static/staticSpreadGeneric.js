//// [tests/cases/static/staticSpreadGeneric.ts] ////

//// [staticSpreadGeneric.ts]
// In generic code, a spread of a `T` keeps its properties, and those that follow replace them.

interface X { x: 1; }

const withY = <T extends X>(v: T) => ({ ...v, y: 2.0 });
const o = withY({ x: 1, y: "s", z: true });
const y: double = o.y;
const z: boolean = o.z;
const all: { x: 1; y: double; z: boolean } = o;
console.log(y / 2, z, all, withY({ x: 1 }), withY<{ x: 1; y?: string }>({ x: 1 }).y / 2);

// Several properties, one after the other, and from another record.
const both = <T extends X>(v: T, w: { y: double; z: string }) => ({ ...v, a: 1.0, ...w, b: "b" });
const p = both({ x: 1, a: true, z: null, c: "c" }, { y: 1.5, z: "z" });
const q: { x: 1; a: double; b: string; c: string; y: double; z: string } = p;
console.log(q);
const again = <T extends X>(v: T) => { const r = { ...v, y: 2.0 }; return { ...r, y: r.y / 2, z: r.x }; };
const r: { x: 1; y: double; z: 1; w: string } = again({ x: 1, y: null, z: "z", w: "w" });
console.log(r);

// The body knows the constraint, and the property that was replaced.
const inside = <T extends { x: double; y: double | string }>(v: T): { x: double; y: string } => ({ ...v, y: `${v.x}` });
console.log(inside({ x: 1.5, y: 2.5, z: 1 }));
const read = <T extends X>(v: T): double => { const w = { ...v, y: 2.0 }; return w.y / 2; };
console.log(read({ x: 1, y: "s" }));

// A union stays a union.
type U = { k: "a"; x: 1; y: string } | { k: "b"; x: 1; z: double };
const u = withY<U>({ k: "b", x: 1, z: 1.5 });
const v: { k: "a"; y: double } | { k: "b"; z: double; y: double } = u;
console.log(u, v, u.k === "b" ? u.z / 2 : u.y);
const maybe = <T extends X>(v: T | undefined) => ({ ...v, y: 2.0 });
console.log(maybe<{ x: 1; y: string }>(undefined), maybe({ x: 1, y: "s" }));

// Nothing is replaced.
const copy = <T extends X>(v: T): T => ({ ...v });
const { z: copied } = copy({ x: 1, z: "z" });
console.log(copied);

// The rest of an object.
const rest = <T extends { x: 1; y: double }>({ x, ...r }: T) => r;
const s: { y: double; z: string } = rest({ x: 1, y: 1.5, z: "z" });
const restOfVariable = <T extends X>(v: T) => { const { x, ...r } = v; return { ...r, x: "x" }; };
const t: { x: string; z: string } = restOfVariable({ x: 1, z: "z" });
console.log(s, t);

// A property whose type is known.
const known = <T extends { a: X }>(v: T) => ({ y: 5.0, ...v.a });
console.log(known({ a: { x: 1, y: "s" } }));

export {};


//// [staticSpreadGeneric.js]
// In generic code, a spread of a `T` keeps its properties, and those that follow replace them.
const withY = (v) => ({ ...v, y: 2.0 });
const o = withY({ x: 1n, y: "s", z: true });
const y = o.y;
const z = o.z;
const all = o;
console.log(y / 2, z, all, withY({ x: 1n }), withY({ x: 1n }).y / 2);
// Several properties, one after the other, and from another record.
const both = (v, w) => ({ ...v, a: 1.0, ...w, b: "b" });
const p = both({ x: 1n, a: true, z: null, c: "c" }, { y: 1.5, z: "z" });
const q = p;
console.log(q);
const again = (v) => { const r = { ...v, y: 2.0 }; return { ...r, y: r.y / 2, z: r.x }; };
const r = again({ x: 1n, y: null, z: "z", w: "w" });
console.log(r);
// The body knows the constraint, and the property that was replaced.
const inside = (v) => __convert_1(({ ...v, y: `${v.x}` }));
console.log(inside({ x: 1.5, y: 2.5, z: 1n }));
const read = (v) => { const w = { ...v, y: 2.0 }; return w.y / 2; };
console.log(read({ x: 1n, y: "s" }));
const u = withY({ k: "b", x: 1n, z: 1.5 });
const v = __convert_2(u);
console.log(u, v, u.k === "b" ? u.z / 2 : u.y);
const maybe = (v) => ({ ...v, y: 2.0 });
console.log(maybe(undefined), maybe({ x: 1n, y: "s" }));
// Nothing is replaced.
const copy = (v) => ({ ...v });
const { z: copied } = copy({ x: 1n, z: "z" });
console.log(copied);
// The rest of an object.
const rest = ({ x, ...r }) => r;
const s = rest({ x: 1n, y: 1.5, z: "z" });
const restOfVariable = (v) => { const { x, ...r } = v; return { ...r, x: "x" }; };
const t = restOfVariable({ x: 1n, z: "z" });
console.log(s, t);
// A property whose type is known.
const known = (v) => ({ y: 5.0, ...__convert_5(v.a) });
console.log(known({ a: { x: 1n, y: "s" } }));
function __convert_1(v) {
    return { x: v.x, y: v.y };
}
function __convert_2(v) {
    return v.k === "a" ? __convert_4(v) : __convert_3(v);
}
function __convert_3(v) {
    return { k: v.k, z: v.z, y: v.y };
}
function __convert_4(v) {
    return { k: v.k, y: v.y };
}
function __convert_5(v) {
    return { x: v.x };
}
export {};

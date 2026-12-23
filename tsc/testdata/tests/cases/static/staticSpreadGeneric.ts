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

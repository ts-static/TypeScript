// A record with an optional property is split between the members of a union, if one of them takes it without the property.

const a = (v: { y?: true | "s"; z: string }): { y: true; z: string } | { y?: "s"; z: string } => v;
console.log(a({ z: "z" }), a({ y: true, z: "z" }), a({ y: "s", z: "z" }));

const b = (v: { k: "a" | "b"; y?: true; z: string }): { k: "a"; y?: true } | { k: "b"; y?: true; z: string } => v;
console.log(b({ k: "a", z: "z" }), b({ k: "a", y: true, z: "z" }), b({ k: "b", z: "z" }), b({ k: "b", y: true, z: "z" }));

// Properties that no member requires don't add to the parts.
type Many = { k: "a" | "b"; p?: 1.0 | 2.0; q?: 1.0 | 2.0; r?: 1.0 | 2.0 };
const c = (v: Many): { k: "a"; p?: 1.0 | 2.0; q?: 1.0 | 2.0; r?: 1.0 | 2.0 } | { k: "b"; p?: 1.0 | 2.0 | 3.0; q?: 1.0 | 2.0 | 3.0; r?: 1.0 | 2.0 | 3.0 } => v;
console.log(c({ k: "a", p: 1.0 }), c({ k: "b", r: 2.0 }));

// A member that requires the property takes the records that have it.
const d = (v: { y?: true | "s"; z: string }): { y: true; z: string } | { y?: "s" } => v;
console.log(d({ z: "z" }), d({ y: true, z: "z" }), d({ y: "s", z: "z" }));

const e = (v: { y?: { p: double; q: string } | null; z: string }): { y: { p: double }; z: string } | { y?: null } => v;
console.log(e({ z: "z" }), e({ y: null, z: "z" }), e({ y: { p: 1.0, q: "q" }, z: "z" }));

// The second member takes the records without `z`, and drops their `y`.
const f = (v: { y?: "b" | null; z?: "a" | null }): { y?: "b" | null; z: null } | { z?: null } | { y?: string | null; z: "a" | null } => v;
console.log(f({}), f({ y: "b" }), f({ y: "b", z: null }), f({ y: "b", z: "a" }));

// A missing property isn't the same as `undefined`, which an optional property never contains.
const g = (v: { y?: "s" | undefined; z: string }): { y: undefined; z: string } | { y?: "s" } => v;
const h = (v: { in: { y?: "s" | undefined; z: string } }): { in: { y: undefined; z: string } | { y?: "s" } } => v;
const i = (v: { y?: true | undefined; z?: string }): { y: undefined } | { y?: true; z?: string } => v;
const j = (v: { y?: undefined; z: string }): { y: undefined } | { y?: true; z: string } => v;
const k = (v: { y: true | undefined; z: string }): { y: undefined } | { y?: true; z: string } => v;
console.log(g({ z: "z" }), g({ y: undefined, z: "z" }), g({ y: "s", z: "z" }));
console.log(h({ in: { z: "z" } }), h({ in: { y: undefined, z: "z" } }), h({ in: { y: "s", z: "z" } }));
console.log(i({ z: "z" }), i({ y: undefined, z: "z" }), i({ y: true, z: "z" }));
console.log(j({ z: "z" }), j({ y: undefined, z: "z" }), k({ y: undefined, z: "z" }), k({ y: true, z: "z" }));

export {};

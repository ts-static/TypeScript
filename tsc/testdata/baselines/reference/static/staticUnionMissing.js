//// [tests/cases/static/staticUnionMissing.ts] ////

//// [staticUnionMissing.ts]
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


//// [staticUnionMissing.js]
// A record with an optional property is split between the members of a union, if one of them takes it without the property.
const a = (v) => v;
console.log(a({ z: "z" }), a({ y: true, z: "z" }), a({ y: "s", z: "z" }));
const b = (v) => __convert_1(v);
console.log(b({ k: "a", z: "z" }), b({ k: "a", y: true, z: "z" }), b({ k: "b", z: "z" }), b({ k: "b", y: true, z: "z" }));
const c = (v) => v;
console.log(c({ k: "a", p: 1.0 }), c({ k: "b", r: 2.0 }));
// A member that requires the property takes the records that have it.
const d = (v) => __convert_3(v);
console.log(d({ z: "z" }), d({ y: true, z: "z" }), d({ y: "s", z: "z" }));
const e = (v) => __convert_5(v);
console.log(e({ z: "z" }), e({ y: null, z: "z" }), e({ y: { p: 1.0, q: "q" }, z: "z" }));
// The second member takes the records without `z`, and drops their `y`.
const f = (v) => __convert_9(v);
console.log(f({}), f({ y: "b" }), f({ y: "b", z: null }), f({ y: "b", z: "a" }));
// A missing property isn't the same as `undefined`, which an optional property never contains.
const g = (v) => __convert_11(v);
const h = (v) => __convert_12(v);
const i = (v) => v;
const j = (v) => v;
const k = (v) => __convert_14(v);
console.log(g({ z: "z" }), g(__convert_15({ y: undefined, z: "z" })), g({ y: "s", z: "z" }));
console.log(h({ in: { z: "z" } }), h(__convert_16({ in: { y: undefined, z: "z" } })), h({ in: { y: "s", z: "z" } }));
console.log(i({ z: "z" }), i(__convert_18({ y: undefined, z: "z" })), i({ y: true, z: "z" }));
console.log(j({ z: "z" }), j(__convert_19({ y: undefined, z: "z" })), k({ y: undefined, z: "z" }), k({ y: true, z: "z" }));
function __convert_1(v) {
    return v.k === "a" ? __convert_2(v) : v;
}
function __convert_2(v) {
    return { k: v.k, ...(Object.hasOwn(v, "y") && { y: v.y }) };
}
function __convert_3(v) {
    return typeof v.y === "boolean" ? v : __convert_4(v);
}
function __convert_4(v) {
    return { ...(Object.hasOwn(v, "y") && { y: v.y }) };
}
function __convert_5(v) {
    return v.y !== null && typeof v.y === "object" ? __convert_7(v) : __convert_6(v);
}
function __convert_6(v) {
    return { ...(Object.hasOwn(v, "y") && { y: v.y }) };
}
function __convert_7(v) {
    return { ...(Object.hasOwn(v, "y") && { y: __convert_8(v.y) }), z: v.z };
}
function __convert_8(v) {
    return { p: v.p };
}
function __convert_9(v) {
    return v.z === null ? v : v.z === null || v.z === void 0 ? __convert_10(v) : v;
}
function __convert_10(v) {
    return { ...(Object.hasOwn(v, "z") && { z: v.z }) };
}
function __convert_11(v) {
    return { ...(Object.hasOwn(v, "y") && { y: v.y }) };
}
function __convert_12(v) {
    return { in: __convert_13(v.in) };
}
function __convert_13(v) {
    return { ...(Object.hasOwn(v, "y") && { y: v.y }) };
}
function __convert_14(v) {
    return { ...(v.y !== void 0 && { y: v.y }), z: v.z };
}
function __convert_15(v) {
    return { z: v.z };
}
function __convert_16(v) {
    return { in: __convert_17(v.in) };
}
function __convert_17(v) {
    return { z: v.z };
}
function __convert_18(v) {
    return { z: v.z };
}
function __convert_19(v) {
    return { z: v.z };
}
export {};

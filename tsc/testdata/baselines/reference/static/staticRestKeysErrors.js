//// [tests/cases/static/staticRestKeysErrors.ts] ////

//// [staticRestKeysErrors.ts]
// A rest element next to a computed key, whose type doesn't say which property is left out

type D = { [key: string]: bigint };
const union = (k: "a" | "b") => { const { [k]: _, ...r } = { a: 1, b: 2, c: 3 }; return r; };
const r: { c: bigint } = union("a");
const generic = <T extends { a: bigint }, K extends keyof T>(t: T, k: K): Omit<T, K> => { const { [k]: _, ...r } = t; return r; };
const single = <K extends "a">(k: K) => { const { [k]: _, ...r } = { a: 1, b: 2 }; return r; };
const text = (k: string) => { const { [k]: _, ...r } = { a: 1, [k]: 2 }; return r; };
const dictionary = (d: D, k: string): D => { const { [k]: _, ...r } = d; return r; };
const template = (v: { a1: bigint; [key: `a${string}`]: bigint }, k: `a${string}`) => { const { [k]: _, ...r } = v; return r; };
const never = (k: never) => { const { [k]: _, ...r } = { a: 1 }; return r; };

// In every place that has a pattern
const parameter = (k: "a" | "b", { [k]: x, ...r }: { a: bigint; b: bigint }) => r;
const nested = (k: "a" | "b", v: { v: { a: bigint; b: bigint } }[]) => { const [{ v: { [k]: x, ...r } } = { v: { a: 1, b: 2 } }] = v; return r; };
const loop = (k: "a" | "b", vs: { a: bigint; b: bigint }[]) => { for (const { [k]: x, ...r } of vs) console.log(r); };
const handler = (k: "a" | "b", v: { a: bigint; b: bigint } | null) => match(v, (n: null) => n, ({ [k]: x, ...r }: { a: bigint; b: bigint }) => r);
const names = (k: "a" | "b") => { const { c, [k]: x, ["b"]: b, ...r } = { a: 1, b: 2, c: 3, d: 4 }; return r; };
export {};


//// [staticRestKeysErrors.js]
// A rest element next to a computed key, whose type doesn't say which property is left out
const union = (k) => { const { [k]: _, ...r } = { a: 1n, b: 2n, c: 3n }; return r; };
const r = union("a");
const generic = (t, k) => { const { [k]: _, ...r } = __convert_1(t); return r; };
const single = (k) => { const { [k]: _, ...r } = { a: 1n, b: 2n }; return r; };
const text = (k) => { const { [k]: _, ...r } = __convert_2({ a: 1n, [k]: 2n }); return r; };
const dictionary = (d, k) => { const { [k]: _, ...r } = __convert_3(d); return r; };
const template = (v, k) => { const { [k]: _, ...r } = __convert_4(v); return r; };
const never = (k) => { const { [k]: _, ...r } = { a: 1n }; return r; };
// In every place that has a pattern
const parameter = (k, { [k]: x, ...r }) => r;
const nested = (k, v) => { const [{ v: { [k]: x, ...r } } = { v: { a: 1n, b: 2n } }] = v; return r; };
const loop = (k, vs) => { for (const { [k]: x, ...r } of vs)
    console.log(r); };
const handler = (k, v) => v === null ? ((n) => n)(v) : (({ [k]: x, ...r }) => r)(v);
const names = (k) => { const { c, [k]: x, ["b"]: b, ...r } = { a: 1n, b: 2n, c: 3n, d: 4n }; return r; };
function __convert_1(v) {
    return { __proto__: null, ...v, a: v.a };
}
function __convert_2(v) {
    return { __proto__: null, ...v };
}
function __convert_3(v) {
    return { __proto__: null, ...v };
}
function __convert_4(v) {
    return { __proto__: null, ...v };
}
export {};

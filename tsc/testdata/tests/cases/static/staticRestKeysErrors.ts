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

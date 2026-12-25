// A rest element next to a computed key with a single literal type, and computed keys without a rest element

const a = "a";
const key: "b" = "b";
const { [a]: x, ...withoutA } = { a: 1, b: 2, c: 3 };
const { [a]: y, [key]: z, ["c"]: w, ...rest } = { a: 1, b: 2, c: 3, d: 4 };
const exact: { b: bigint; c: bigint } = withoutA;
console.log(x, withoutA, exact === { b: 2, c: 3 }, y, z, w, rest === { d: 4 });

type D = { a: string; [key: string]: string };
const forget = (d: D): { [key: string]: string } => { const { [a]: _, ...r } = d; return r; };
const generic = <T extends { a: bigint }>(t: T): Omit<T, "a"> => { const { [a]: _, ...r } = t; return r; };
const g: { b: string } = generic({ a: 1, b: "s" });
const parameter = (k: "a", { [k]: x, ...r }: { a: bigint; b: bigint }): { b: bigint } => r;
const inKey = (k: "b"): { c: bigint } => { const { v: { [k]: _, ...r } } = { v: { b: 1, c: 2 } }; return r; };
console.log(forget({ a: "x", b: "y" }), g, parameter("a", { a: 1, b: 2 }), inKey("b")); // { b: 'y' } { b: 's' } { b: 2n } { c: 2n }

// Without a rest element, the key can have any type.
const choice = (k: "a" | "b"): bigint => { const { [k]: v, c } = { a: 1, b: 2, c: 3 }; return v + c; };
const text = (d: D, k: string): string | undefined => { const { [k]: v } = d; return v; };
console.log(choice("a"), choice("b"), text({ a: "x" }, "a"), text({ a: "x" }, "b")); // 4n 5n x undefined

// A rest element of an array has nothing to do with keys.
const [first, { [a]: inner }, ...others] = [{ a: 1 }, { a: 2 }, { a: 3 }] as const;
console.log(first, inner, others);

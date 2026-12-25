// Programs that use a rule of TypeScript that isn't sound there, and that give true types here. They are listed in
// docs/ts-static/unsound-rules.md, with the other tests of such rules.

// Parameters that a conversion forgot can come back with another type, but not with a value.
const optional = (a?: string): { v: string | undefined } => ({ v: a });
const withoutOptional: () => { v: string | undefined } = optional;
const otherOptional: (a?: bigint) => { v: string | undefined } = withoutOptional;
console.log(otherOptional(1));

const rest = (...a: string[]): string[] => a;
const withoutRest: () => string[] = rest;
const otherRest: (...a: bigint[]) => string[] = withoutRest;
console.log(otherRest(1, 2));

// JavaScript also passes the index and the array to the callback of `map`.
const second = (a: string, b?: bigint): bigint => b ?? 7;
const all = (...a: string[]): string[] => a;
const byDefault = (a: string, b = "default"): string => b;
const generic = <T>(...a: T[]): T[] => a;
console.log(["x"].map(second), ["x"].map(all), ["x"].map(byDefault), ["x"].map(generic));

// A function that returns `void` really returns nothing.
const one: () => void = () => 1;
const inRecord: { f: () => void } = { f: () => "x" };
const call = <T>(f: () => T): T[] => [f()];
const each = (xs: bigint[], f: (x: bigint) => void) => xs.map(f);
console.log([one()] === [undefined], [inRecord.f()] === [undefined], call<void>(() => 1) === [undefined], call(one) === [undefined], each([1], x => x) === [undefined]);

// Mapped types over some keys of a type parameter
type Some<T, K extends keyof T> = { [P in K]: T[P] };
const pick = <T, K extends keyof T>(t: T, k: K): Some<T, K> => t;
const picked: { a: bigint } = pick({ a: 1, b: 2 }, "a");
const regained: { a: bigint; b?: string } = picked;
console.log(picked, regained);

// Intersections with a type parameter
const withoutB = <T>(t: T & { b?: bigint }): T => t;
const converted = withoutB<{ a: string }>({ a: "x", b: 1 });
const withOtherB: { a: string; b?: string } = converted;
console.log(converted, withOtherB);

const forgetA = <T extends { a: bigint; b: string }>(t: T): Omit<T, "a"> => t;
const otherA: { a?: string; b: string } = forgetA({ a: 1, b: "x" });
console.log(otherA);

// Conditional types that depend on a type parameter
type Kind<T> = { v: T extends string ? "s" : "n"; w: T };
const widen = (c: Kind<"a">): Kind<string> => c;
const either = <T>(x: T extends string ? "a" : "b"): "a" | "b" => x;
const constraint = <T>(x: T extends { a: infer U extends string } ? U : string): string => x;
console.log(widen({ v: "s", w: "a" }), either<string>("a"), constraint<{ a: "z" }>("z"));

// Equality narrows a variable to the values that both sides have, and a missing property equals `undefined`.
const same = (a: string | bigint, b: "x" | 1): "x" | 1 | undefined => a === b ? a : undefined;
const sameRecord = (a: { x?: bigint }, b: { x: bigint | undefined }): { x?: bigint } | undefined => a === b ? a : undefined;
console.log(same("x", "x"), same(1, 1), same(1, "x"), sameRecord({}, { x: undefined }));

// A property that a conversion dropped doesn't tell the members of a union apart.
type Union = { k: "a"; v: string } | { k?: undefined; v: bigint };
const declared: { k: string; v: bigint } = { k: "a", v: 1 };
const undeclared: { v: bigint } = declared;
const test = (u: Union): string => u.k === "a" ? u.v : "no";
console.log(test(undeclared));

// The elements after an optional one, where a required one follows
const spread = (a: [string?]): (string | bigint | undefined)[] => [...a, 1];
console.log(spread([]), spread(["x"]));

// A dictionary next to declared properties
const entry = (v: { a: string } & { [key: string]: string }, k: string): string | undefined => v[k];
console.log(entry({ a: "x", b: "y" }, "b"), entry({ a: "x" }, "b"));

// The type of a number in a template string
const large = (x: 1e21): "1e+21" => `${x}` as const;
const small = (x: 0.0000001): "1e-7" => `${x}` as const;
const zero = (x: -0.0): "0" => `${x}` as const;
console.log(large(1e21), small(0.0000001), zero(-0.0));

// Types of the library that the compiler looks up have no members, so a value loses its properties like for `{}`.
const asObject: Object = { a: 1 };
const asRegExp: RegExp = { a: 1 };
const fromObject: { a?: string } = asObject;
const fromRegExp: {} = asRegExp;
const constrained = <T extends Object>(v: T): {} => v;
console.log(fromObject, fromRegExp, constrained({ a: 1 }), constrained(1), constrained("a")); // {} each time

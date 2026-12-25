// Dictionaries, and the keys that they certainly have. An object literal with a computed key or the spread of a dictionary is a
// dictionary.
type D = { [key: string]: string };
type Known = { a: string; [key: string]: string };
type Other = { b: string; a: string; [key: string]: string };
const key = (k: string): string => k;

// A known key has its own type, and every other key may be missing
const known: Known = { a: "x", b: "y" };
const certain: string = known.a;
const uncertain: string | undefined = known.b;
const read = (v: Known, k: string): string | undefined => v[k];
console.log(certain, uncertain, known.c, read(known, "a"), read(known, "z")); // x y undefined x undefined

// Conversions between dictionaries and records
const toRecord = (v: Known): { a: string } => v;
const forget = (v: Known): D => v;
const learn = (v: { a: string; c: string }): Known => v;
const reorder = (v: Other): Known => v;
const empty = (v: D): {} => v;
console.log(toRecord(known), forget(known), learn({ a: "1", c: "2" }), reorder({ b: "1", a: "2", c: "3" }));
console.log(empty({ a: "x" }), empty(known), empty(known) === {}); // {} {} true

// A known key whose type is smaller than that of the entries is converted by reads that may find it
type Small = { a: { x: bigint; y: bigint }; [key: string]: { x: bigint } };
const small: Small = { a: { x: 1, y: 2 }, b: { x: 3 } };
const readSmall = (v: Small, k: string): { x: bigint } | undefined => v[k];
console.log(small.a, readSmall(small, "a"), readSmall(small, "b")); // { x: 1n, y: 2n } { x: 1n } { x: 3n }
type One = { a: 1; [key: string]: double };
const one: One = { a: 1, b: 2 };
const readOne = (v: One, k: string): double | undefined => v[k];
const orZero = (v: One, k: string): double => v[k] ?? 0;
const half = (v: One, k: string): double => (v[k] ?? 0.0) / 2.0;
const isOne = (v: One, k: string): boolean => v[k] === 1.0;
const isX = (v: Small, k: string): boolean => v[k] === { x: 1 };
const byPattern = (v: Known, k: string): string | undefined => {
    const { [k]: x } = v;
    return x;
};
const oneByPattern = (v: One, k: string): double | undefined => {
    const { [k]: x } = v;
    return x;
};
console.log(one, readOne(one, "a"), readOne(one, "b")); // { a: 1n, b: 2 } 1 2
console.log(oneByPattern(one, "a"), oneByPattern(one, "b"), oneByPattern(one, "z")); // 1 2 undefined
console.log(orZero(one, "a"), orZero(one, "z"), half(one, "a"), isOne(one, "a"), isX(small, "a"), byPattern(known, "a")); // 1 0 0.5 true true x

// Spreads: the last certain part gives the type of a key
const f = (d: D) => ({ ...d, a: 1 });
const fa: bigint = f({ a: "x" }).a;
const fb: string | bigint | undefined = f({ b: "x" }).b;
console.log(f({ a: "x", b: "y" }), fa, fb); // { a: 1n, b: 'y' } 1n x
const g = (d: D) => ({ a: 1, ...d });
const ga: string | bigint = g({}).a;
console.log(ga, g({ a: "x" }).a, g({ b: "x" })); // 1n x { a: 1n, b: 'x' }
const h = (d: D, o: { a?: bigint; b: bigint }) => ({ ...d, ...o });
const ha: string | bigint | undefined = h({ a: "x" }, { b: 2 }).a;
const hb: bigint = h({ b: "x" }, { b: 2 }).b;
console.log(ha, hb, h({}, { a: 1, b: 2 }).a); // x 2n 1n
const both = (v: Known, o: { a?: bigint }) => ({ ...v, ...o });
const bothA: string | bigint = both(known, {}).a;
console.log(bothA, both(known, { a: 1 }).a); // x 1n
const knownBoth = (v: Known, w: { b: string; [key: string]: string }) => ({ ...v, ...w });
const needs = (v: { a: string; b: string }): string => v.a + v.b;
console.log(needs(knownBoth(known, { b: "B" })), needs(knownBoth(known, { a: "A", b: "B" }))); // xB AB
const union = (v: D | { a: bigint } | null) => ({ b: true, ...v, c: 1.5 });
console.log(union({ a: "x", b: "y" }), union({ a: 1 }), union(null), union(null).c);

// Computed keys: a property that follows is certain, and one before may be replaced
const after = (k: string) => ({ [k]: "x", b: 1 });
const afterB: bigint = after("b").b;
console.log(after("b"), after("a"), afterB); // { b: 1n } { a: 'x', b: 1n } 1n
const before = (k: string) => ({ b: 1, [k]: "x" });
const beforeB: bigint | string = before("b").b;
console.log(beforeB, before("a").b); // x 1n
const between = (k: string) => ({ a: true, [k]: "x", b: 1, [k]: null, c: 2.5 });
const betweenA: boolean | string | null = between("a").a;
const betweenB: bigint | null = between("a").b;
const betweenC: double = between("c").c;
console.log(betweenA, betweenB, betweenC, between("d")); // null 1n 2.5
const spreadAfter = (k: string): { b: bigint } => ({ [k]: "x", ...{ b: 1 } });
console.log(spreadAfter("a")); // { b: 1n }
const choice = (k: "a" | "b"): bigint | string => ({ a: 1, [k]: "x" }).a;
console.log(choice("a"), choice("b")); // x 1n
const generic = <K extends string>(k: K): bigint | string => ({ a: 1, [k]: "x" }).a;
console.log(generic("a"), generic("b")); // x 1n
const template = (k: string): bigint | string => ({ ab: 1, [`a${k}` as const]: "x" }).ab;
console.log(template("b"), template("c")); // x 1n
const literalKey = { ["a"]: 1, b: 2 };
const exact: { a: bigint; b: bigint } = literalKey;
console.log(exact);

// The entries that a record forgets don't come back
const r: { a: bigint } = f({ b: "x" });
const s: { a: bigint; b?: bigint } = r;
console.log(r, r === { a: 1 }, s.b); // { a: 1n } true undefined

// Numbers are converted to the type of the entries
const n1: { [key: string]: double } = { a: 1, [key("b")]: 2 };
const n2: { [key: string]: bigint | double } = { a: 1, [key("b")]: 2.0, ...n1, c: 3 };
const n3: Json = { a: 1, [key("b")]: 2.5, ...{ e: 3 }, c: "s", d: null };
const n4: { a: double; [key: string]: double } = { a: 1, ...n1 };
console.log(n1, n2, n3, n4);

// Entries and known keys that can be `undefined`
type U = { [key: string]: string | undefined };
const u1: { a: undefined; [key: string]: string | undefined } = { a: undefined, b: "x" };
const u2 = (o: { a?: bigint }, d: D) => ({ ...d, ...o, b: undefined });
const u3: U = u1;
console.log(u1, u2({}, { a: "x", b: "y" }), u3); // { a: undefined, b: 'x' } { a: 'x', b: undefined } { a: undefined, b: 'x' }

// Constraints: the argument becomes a dictionary that knows its keys, at any depth
const same = <T extends D>(v: T): T => v;
const sameA: string = same({ a: "x" }).a;
const sameB: string | undefined = same({ a: "x" }).b;
const json = <T extends Json>(v: T): T => v;
const jsonA: string = json({ a: "s", b: { c: [{ d: "e" }] } }).a;
const jsonD: string | undefined = json({ a: "s", b: { c: [{ d: "e" }] } }).b.c[0]?.d;
const inner = <T extends { d: D }>(v: T): T => v;
const innerA: string = inner({ d: { a: "x" } }).d.a;
const innerRecord = { d: { a: "x" } };
const innerB: string = inner(innerRecord).d.a;
const list = <T extends D[]>(v: T): T => v;
const listA: string | undefined = list([{ a: "x" }, { a: "y" }])[0]?.a;
const explicit: string = same<Known>({ a: "x", b: "y" }).a;
console.log(sameA, sameB, jsonA, jsonD, innerA, innerB, listA, explicit); // x undefined s e x x x x
const add = <T extends D>(v: T, k: string): D => ({ ...forgetful(v), [k]: "new" });
const forgetful = (d: D): D => d;
console.log(add({ a: "x" }, "b"), add({ a: "x" }, "a")); // { a: 'x', b: 'new' } { a: 'new' }

// Intersections
type I = { a: string } & D;
const i1: I = { a: "x", b: "y" };
const i2: Known = i1;
const i3: I = known;
const i4: { a: string } = i1;
const withDictionary = <T>(v: T & D): T => v;
console.log(i2, i3, i4, withDictionary<{ a: string }>({ a: "x", b: "y" })); // … { a: 'x' }

// Mapped types
type M<T> = { [Q in keyof T]: T[Q] };
const mapped = (v: D): M<D> => v;
const template2: { [Q in "b" | `a${string}`]: bigint } = { b: 1, a1: 2 };
console.log(mapped({ a: "x" }), template2.b, template2.a1, template2.a2); // { a: 'x' } 1n 2n undefined

// Recursive dictionaries
type T = { [key: string]: T };
const grow = (t: T, k: string): T => ({ ...t, [k]: { [k]: {} } });
console.log(grow({ a: {} }, "b"), grow({}, "c") === { c: { c: {} } }); // … true
type Names = { root: Names | null; [key: string]: Names | null };
const names: Names = { root: { root: null, x: null }, y: null };
const root: Names | null = names.root;
console.log(names, root);

// Unions of a record and a dictionary, and their order
const which = (v: { a: bigint } | D): string => match(v, (r: { a: bigint }) => `record ${r.a}`, (d: D) => "dictionary");
console.log(which({ a: 1 }), which({ a: "x" }), which({})); // record 1 dictionary dictionary
const keep = (v: { a: string; k?: true } | D): { a: string } | D => v;
console.log(keep(forget(known)), keep({ a: "x" }), keep({ b: "x" }));

// `match` finds records and known keys in the contents of a dictionary
const find = (d: D): string => match(d, (r: { a: string }) => r.a, d => "none");
const findKnown = (d: D): string => match(d, (v: Known) => v.a, d => "none");
console.log(find({ a: "x" }), find({}), findKnown({ a: "x", b: "y" }), findKnown({ b: "y" })); // x none x none

// Equality
const d: D = { a: "x" };
console.log({ ...d, b: 1 } === { a: "x", b: 1 }, d === { a: "x" }, { [key("a")]: "x" } === d, learn({ a: "x", c: "y" }) === { a: "x", c: "y" }); // all true

// Patterns
const { a: pa, ...rest } = f({ a: "x", b: "y" });
const pattern: bigint = pa;
const { a: ka, z: kz } = known;
const kaString: string = ka;
console.log(pattern, rest, kaString, kz); // 1n { b: 'y' } x undefined

// The rest of a dictionary
const without = <T extends { a: string }>(v: T) => { const { a, ...rest } = v; return rest; };
const withoutA: string | undefined = without<Known>({ a: "x", b: "y" }).b;
console.log(without<Known>({ a: "x", b: "y" }), withoutA); // { b: 'y' } y

// `T | D` with a record and with a dictionary for `T`
const orD = <T>(v: T | D): T | D => v;
const orRecord = (v: { a: bigint } | D): string => match(v, (r: { a: bigint }) => `record ${r.a}`, d => "dictionary");
console.log(orRecord(orD<{ a: bigint }>({ a: 1 })), orRecord(orD<{ a: bigint }>({ a: "x" })), orD<{ a: string }>({ a: "x", b: "y" }));
console.log(orD<Known>({ b: "y" }), orD<{ a: string }>(forget(known)));

// Literals whose expected type is a union with a dictionary, or `{}`
const e1: { x: double } | { [key: string]: double } = { x: 1, [key("y")]: 2 };
const e2: { x: bigint } | { [key: string]: string } = { ...known, x: "z" };
const e3: bigint | { [key: string]: Json } | null = { a: 1, [key("b")]: { [key("c")]: null } };
const e4: {} = { a: 1, [key("b")]: 2 };
const e5: Json = { ...known, [key("d")]: [{ ...known }] };
console.log(e1, e2, e3, e4, e5);

// Records in the entries lose the properties that aren't declared
const xy = { x: 1, y: 2 };
const entries: { [key: string]: { x: bigint } } = { a: xy, [key("b")]: xy, ...{ c: xy } };
const own = { [key("b")]: { x: 3 }, a: xy };
const ownY: bigint = own.a.y;
console.log(entries, own, ownY);

// Versions of generic functions
const v1 = <T>(d: { [key: string]: T } | null, v: T) => ({ ...d, v });
console.log(v1({ a: { x: 1, y: 1 } }, { x: 1, y: 3 }).v.y, v1<{ x: bigint }>({ a: { x: 1 } }, { x: 1 }), v1(null, 1));
const v2 = <T extends { x: bigint }>(v: T, k: string) => ({ [k]: v, z: { x: 1, y: 2 } });
console.log(v2({ x: 1, y: "s" }, "a"), v2({ x: 1, y: "s" }, "z").z.y); // { a: { x: 1n, y: 's' }, z: … } 2n

// Numbers as keys
const byNumber = (k: double) => ({ [k]: "a", ["2"]: "b" });
console.log(byNumber(1.0), byNumber(1.0)[1.0]); // { '1': 'a', '2': 'b' } a
export {};

//// [tests/cases/static/staticDictionaries.ts] ////

//// [staticDictionaries.ts]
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
console.log(orRecord(orD<{ a: bigint }>({ a: 1 })), orRecord(orD<{ a: bigint }>({ a: "x" })), orD<{ a: string }>({ a: "x" }));
console.log(orD<Known>({ b: "y" }), orD<{ a: string }>(forget(known)));

// Literals whose expected type is a union with a dictionary, or `{}`
const e1: { x: string } | { [key: string]: double } = { x: 1, [key("y")]: 2 };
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


//// [staticDictionaries.js]
import { console as __console, equal as __equal, toDecimal as __toDecimal } from "./ts-static-runtime.mjs";
const key = (k) => k;
// A known key has its own type, and every other key may be missing
const known = { a: "x", b: "y" };
const certain = known.a;
const uncertain = known.b;
const read = (v, k) => __get_1(v, k);
__console.log(certain, uncertain, known.c, read(known, "a"), read(known, "z")); // x y undefined x undefined
// Conversions between dictionaries and records
const toRecord = (v) => __convert_1(v);
const forget = (v) => v;
const learn = (v) => v;
const reorder = (v) => v;
const empty = (v) => __convert_2(v);
console.log(toRecord(known), forget(known), learn({ a: "1", c: "2" }), reorder({ b: "1", a: "2", c: "3" }));
console.log(empty({ a: "x" }), empty(known), __equal(empty(known), {})); // {} {} true
const small = { a: { x: 1n, y: 2n }, b: { x: 3n } };
const readSmall = (v, k) => __convert_3(__get_1(v, k));
console.log(small.a, readSmall(small, "a"), readSmall(small, "b")); // { x: 1n, y: 2n } { x: 1n } { x: 3n }
const one = { a: 1n, b: 2 };
const readOne = (v, k) => __convert_5(__get_1(v, k));
const orZero = (v, k) => Number(__convert_6(__get_1(v, k)) ?? 0n);
const half = (v, k) => (__convert_7(__get_1(v, k)) ?? 0.0) / 2.0;
const isOne = (v, k) => __convert_8(__get_1(v, k)) === 1.0;
const isX = (v, k) => __equal(__convert_9(__get_1(v, k)), { x: 1n });
const byPattern = (v, k) => {
    const { [k]: x } = __convert_11(v);
    return x;
};
const oneByPattern = (v, k) => {
    const { [k]: x } = __convert_12(v);
    return x;
};
console.log(one, readOne(one, "a"), readOne(one, "b")); // { a: 1n, b: 2 } 1 2
console.log(oneByPattern(one, "a"), oneByPattern(one, "b"), oneByPattern(one, "z")); // 1 2 undefined
console.log(orZero(one, "a"), orZero(one, "z"), half(one, "a"), isOne(one, "a"), isX(small, "a"), byPattern(known, "a")); // 1 0 0.5 true true x
// Spreads: the last certain part gives the type of a key
const f = (d) => ({ ...d, a: 1n });
const fa = f({ a: "x" }).a;
const fb = f({ b: "x" }).b;
console.log(f({ a: "x", b: "y" }), fa, fb); // { a: 1n, b: 'y' } 1n x
const g = (d) => ({ a: 1n, ...d });
const ga = g({}).a;
__console.log(ga, g({ a: "x" }).a, g({ b: "x" })); // 1n x { a: 1n, b: 'x' }
const h = (d, o) => ({ ...d, ...o });
const ha = h({ a: "x" }, { b: 2n }).a;
const hb = h({ b: "x" }, { b: 2n }).b;
__console.log(ha, hb, h({}, { a: 1n, b: 2n }).a); // x 2n 1n
const both = (v, o) => ({ ...v, ...o });
const bothA = both(known, {}).a;
__console.log(bothA, both(known, { a: 1n }).a); // x 1n
const knownBoth = (v, w) => ({ ...v, ...w });
const needs = (v) => v.a + v.b;
__console.log(needs(__convert_13(knownBoth(known, { b: "B" }))), needs(__convert_13(knownBoth(known, { a: "A", b: "B" })))); // xB AB
const union = (v) => ({ b: true, ...v, c: 1.5 });
console.log(union({ a: "x", b: "y" }), union({ a: 1n }), union(null), union(null).c);
// Computed keys: a property that follows is certain, and one before may be replaced
const after = (k) => ({ [k]: "x", b: 1n });
const afterB = after("b").b;
console.log(after("b"), after("a"), afterB); // { b: 1n } { a: 'x', b: 1n } 1n
const before = (k) => ({ b: 1n, [k]: "x" });
const beforeB = before("b").b;
__console.log(beforeB, before("a").b); // x 1n
const between = (k) => ({ a: true, [k]: "x", b: 1n, [k]: null, c: 2.5 });
const betweenA = between("a").a;
const betweenB = between("a").b;
const betweenC = between("c").c;
__console.log(betweenA, betweenB, betweenC, between("d")); // null 1n 2.5
const spreadAfter = (k) => __convert_14(({ [k]: "x", ...{ b: 1n } }));
console.log(spreadAfter("a")); // { b: 1n }
const choice = (k) => ({ a: 1n, [k]: "x" }).a;
__console.log(choice("a"), choice("b")); // x 1n
const generic = (k) => ({ a: 1n, [k]: "x" }).a;
__console.log(generic("a"), generic("b")); // x 1n
const template = (k) => ({ ab: 1n, [`a${k}`]: "x" }).ab;
__console.log(template("b"), template("c")); // x 1n
const literalKey = { ["a"]: 1n, b: 2n };
const exact = literalKey;
console.log(exact);
// The entries that a record forgets don't come back
const r = __convert_15(f({ b: "x" }));
const s = r;
console.log(r, __equal(r, { a: 1n }), s.b); // { a: 1n } true undefined
// Numbers are converted to the type of the entries
const n1 = __convert_16({ a: 1n, [key("b")]: 2n });
const n2 = { a: 1n, [key("b")]: 2.0, ...n1, c: 3n };
const n3 = __convert_17({ a: 1n, [key("b")]: 2.5, ...{ e: 3n }, c: "s", d: null });
const n4 = __convert_19({ a: 1n, ...n1 });
console.log(n1, n2, n3, n4);
const u1 = { a: undefined, b: "x" };
const u2 = (o, d) => ({ ...d, ...o, b: undefined });
const u3 = u1;
console.log(u1, u2({}, { a: "x", b: "y" }), u3); // { a: undefined, b: 'x' } { a: 'x', b: undefined } { a: undefined, b: 'x' }
// Constraints: the argument becomes a dictionary that knows its keys, at any depth
const same = (v) => v;
const sameA = same({ a: "x" }).a;
const sameB = same({ a: "x" }).b;
const json = (v) => v;
const jsonA = json({ a: "s", b: { c: [{ d: "e" }] } }).a;
const jsonD = json({ a: "s", b: { c: [{ d: "e" }] } }).b.c[0]?.d;
const inner = (v) => v;
const innerA = inner({ d: { a: "x" } }).d.a;
const innerRecord = { d: { a: "x" } };
const innerB = inner(innerRecord).d.a;
const list = (v) => v;
const listA = list([{ a: "x" }, { a: "y" }])[0]?.a;
const explicit = same({ a: "x", b: "y" }).a;
__console.log(sameA, sameB, jsonA, jsonD, innerA, innerB, listA, explicit); // x undefined s e x x x x
const add = (v, k) => ({ ...forgetful(v), [k]: "new" });
const forgetful = (d) => d;
console.log(add({ a: "x" }, "b"), add({ a: "x" }, "a")); // { a: 'x', b: 'new' } { a: 'new' }
const i1 = { a: "x", b: "y" };
const i2 = i1;
const i3 = known;
const i4 = __convert_20(i1);
const withDictionary = (v) => __convert_21(v);
console.log(i2, i3, i4, withDictionary({ a: "x", b: "y" })); // … { a: 'x' }
const mapped = (v) => v;
const template2 = { b: 1n, a1: 2n };
console.log(mapped({ a: "x" }), template2.b, template2.a1, template2.a2); // { a: 'x' } 1n 2n undefined
const grow = (t, k) => ({ ...t, [k]: { [k]: {} } });
console.log(grow({ a: {} }, "b"), __equal(grow({}, "c"), { c: { c: {} } })); // … true
const names = { root: { root: null, x: null }, y: null };
const root = names.root;
console.log(names, root);
// Unions of a record and a dictionary, and their order
const which = (v) => Object.hasOwn(v, "a") && typeof v.a === "bigint" && Object.keys(v).every(k => k === "a") ? ((r) => `record ${r.a}`)(v) : ((d) => "dictionary")(v);
__console.log(which({ a: 1n }), which({ a: "x" }), which({})); // record 1 dictionary dictionary
const keep = (v) => __convert_22(v);
console.log(keep(forget(known)), keep({ a: "x" }), keep({ b: "x" }));
// `match` finds records and known keys in the contents of a dictionary
const find = (d) => typeof d.a === "string" ? ((r) => r.a)(__convert_24(d)) : (d => "none")(d);
const findKnown = (d) => typeof d.a === "string" ? ((v) => v.a)(d) : (d => "none")(d);
__console.log(find({ a: "x" }), find({}), findKnown({ a: "x", b: "y" }), findKnown({ b: "y" })); // x none x none
// Equality
const d = { a: "x" };
console.log(__equal({ ...d, b: 1n }, { a: "x", b: 1n }), __equal(d, { a: "x" }), __equal({ [key("a")]: "x" }, d), __equal(learn({ a: "x", c: "y" }), { a: "x", c: "y" })); // all true
// Patterns
const { a: pa, ...rest } = f({ a: "x", b: "y" });
const pattern = pa;
const { a: ka, z: kz } = known;
const kaString = ka;
console.log(pattern, rest, kaString, kz); // 1n { b: 'y' } x undefined
// The rest of a dictionary
const without = (v) => { const { a, ...rest } = v; return rest; };
const withoutA = without({ a: "x", b: "y" }).b;
console.log(without({ a: "x", b: "y" }), withoutA); // { b: 'y' } y
// `T | D` with a record and with a dictionary for `T`
const orD = (v) => v;
const orRecord = (v) => Object.hasOwn(v, "a") && typeof v.a === "bigint" && Object.keys(v).every(k => k === "a") ? ((r) => `record ${r.a}`)(v) : (d => "dictionary")(v);
__console.log(orRecord(orD({ a: 1n })), orRecord(orD({ a: "x" })), orD({ a: "x" }));
console.log(orD({ b: "y" }), orD(forget(known)));
// Literals whose expected type is a union with a dictionary, or `{}`
const e1 = __convert_25({ x: 1n, [key("y")]: 2n });
const e2 = { ...known, x: "z" };
const e3 = __convert_26({ a: 1n, [key("b")]: { [key("c")]: null } });
const e4 = __convert_28({ a: 1n, [key("b")]: 2n });
const e5 = { ...known, [key("d")]: [{ ...known }] };
console.log(e1, e2, e3, e4, e5);
// Records in the entries lose the properties that aren't declared
const xy = { x: 1n, y: 2n };
const entries = __convert_29({ a: xy, [key("b")]: xy, ...{ c: xy } });
const own = { [key("b")]: { x: 3n }, a: xy };
const ownY = own.a.y;
console.log(entries, own, ownY);
// Versions of generic functions
const v1 = (d, v) => ({ ...d, v });
console.log(v1({ a: { x: 1n, y: 1n } }, { x: 1n, y: 3n }).v.y, v1({ a: { x: 1n } }, { x: 1n }), v1(null, 1n));
const v2 = (v, k) => ({ [k]: v, z: { x: 1n, y: 2n } });
console.log(v2({ x: 1n, y: "s" }, "a"), v2({ x: 1n, y: "s" }, "z").z.y); // { a: { x: 1n, y: 's' }, z: … } 2n
// Numbers as keys
const byNumber = (k) => ({ [k]: "a", ["2"]: "b" });
console.log(byNumber(1.0), byNumber(1.0)[1.0]); // { '1': 'a', '2': 'b' } a
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
function __convert_1(v) {
    return { a: v.a };
}
function __convert_2(v) {
    return {};
}
function __convert_3(v) {
    return typeof v === "object" ? __convert_4(v) : v;
}
function __convert_4(v) {
    return { x: v.x };
}
function __convert_5(v) {
    return typeof v === "bigint" || typeof v === "number" ? Number(v) : v;
}
function __convert_6(v) {
    return typeof v === "bigint" || typeof v === "number" ? Number(v) : v;
}
function __convert_7(v) {
    return typeof v === "bigint" || typeof v === "number" ? Number(v) : v;
}
function __convert_8(v) {
    return typeof v === "bigint" || typeof v === "number" ? Number(v) : v;
}
function __convert_9(v) {
    return typeof v === "object" ? __convert_10(v) : v;
}
function __convert_10(v) {
    return { x: v.x };
}
function __convert_11(v) {
    return { __proto__: null, ...v };
}
function __convert_12(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? Number(e) : e])) };
}
function __convert_13(v) {
    return { a: v.a, b: v.b };
}
function __convert_14(v) {
    return { b: v.b };
}
function __convert_15(v) {
    return { a: v.a };
}
function __convert_16(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, Number(e)]));
}
function __convert_17(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? __toDecimal(e) : k === "e" ? __toDecimal(e) : k === "c" ? e : k === "d" ? e : __convert_18(e)]));
}
function __convert_18(v) {
    return typeof v === "bigint" || typeof v === "number" ? __toDecimal(v) : v;
}
function __convert_19(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, Number(e)]));
}
function __convert_20(v) {
    return { a: v.a };
}
function __convert_21(v) {
    return { a: v.a };
}
function __convert_22(v) {
    return Object.hasOwn(v, "a") && (!Object.hasOwn(v, "k") || typeof v.k === "boolean") && Object.keys(v).every(k => k === "a" || k === "k") ? __convert_23(v) : v;
}
function __convert_23(v) {
    return { a: v.a };
}
function __convert_24(v) {
    return { a: v.a };
}
function __convert_25(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, Number(e)]));
}
function __convert_26(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, __convert_27(e)]));
}
function __convert_27(v) {
    return typeof v === "bigint" ? __toDecimal(v) : v;
}
function __convert_28(v) {
    return {};
}
function __convert_29(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, __convert_30(e)]));
}
function __convert_30(v) {
    return { x: v.x };
}
//// [ts-static-runtime.mjs]
// The runtime of ts-static. All files of a program share it, so that they recognise each other's values.

// All classes extend this one, also those of the program. So `v instanceof Class` tells their values apart from records.
export class Class {}

// An expected failure. Unlike an error of JavaScript, it has no stack trace.
export class Error extends Class {
    constructor(message) {
        super();
        this.message = message;
    }
}

// An exact number: `digits` times ten to the power of `exponent`. The digits are a whole number that doesn't end in a zero,
// so equal numbers have equal fields.
export class decimal extends Class {
    constructor(digits, exponent) {
        super();
        this.digits = digits;
        this.exponent = exponent;
    }
    // Writes the number as JavaScript does, but with every digit.
    toString() {
        const sign = this.digits.startsWith("-") ? "-" : "";
        const digits = this.digits.slice(sign.length);
        const point = BigInt(digits.length) + this.exponent;
        if (point <= -6n || point > 21n) {
            const fraction = digits.length > 1 ? "." + digits.slice(1) : "";
            return `${sign}${digits[0]}${fraction}e${point > 0n ? "+" : ""}${point - 1n}`;
        }
        const length = Number(point);
        if (length <= 0) return `${sign}0.${"0".repeat(-length)}${digits}`;
        return sign + (length < digits.length ? `${digits.slice(0, length)}.${digits.slice(length)}` : digits.padEnd(length, "0"));
    }
    [Symbol.for("nodejs.util.inspect.custom")](depth, options) {
        return options.stylize(this.toString(), "number");
    }
}

// Compares the contents of two values. A missing property equals `undefined`, and `NaN` equals itself. `parts` has functions that
// compare certain properties or elements, and `rest` compares all others. They don't apply to classes.
export function equal(a, b, parts = {}, rest = (a, b) => equal(a, b)) {
    if (a === b || a !== a && b !== b) return true;
    if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
    const equalPart = (key, x, y) => (Object.hasOwn(parts, key) ? parts[key] : rest)(x, y);
    if (Array.isArray(a) || Array.isArray(b)) {
        return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => equalPart(i, x, b[i]));
    }
    // Some records have no prototype, so it only matters for classes.
    if (a instanceof Class || b instanceof Class) {
        return Object.getPrototypeOf(a) === Object.getPrototypeOf(b) && Object.keys(a).every(key => equal(a[key], b[key]));
    }
    return Object.keys(a).every(key => equalPart(key, a[key], Object.hasOwn(b, key) ? b[key] : undefined)) &&
        Object.keys(b).every(key => b[key] === undefined || Object.hasOwn(a, key));
}

// Compares a value with one whose number was written as a literal, which is compared as a number of the value's type. `exact` is
// the `decimal` if the literal is rounded. If `type` is given, only numbers of this JavaScript type come from literals.
export function equalLiteral(value, literal, exact, type = typeof literal) {
    const isBigInt = typeof literal === "bigint";
    if (typeof literal !== type || !isBigInt && !Number.isFinite(literal)) return equal(value, literal);
    if (value instanceof decimal) return equal(value, exact ?? toDecimal(literal));
    return isBigInt && typeof value === "number" ? value == literal : value === literal;
}

// Converts a `bigint`, a finite number or the text of a number, which can also be written as `+1`, `1.` or `.5`.
export function toDecimal(value) {
    const [, sign, whole, fraction = "", exponent = "0"] = /^\+?(-?)(\d*)(?:\.(\d*))?(?:[eE]([-+]?\d+))?$/.exec(String(value));
    const digits = whole + fraction;
    let start = 0, end = digits.length;
    while (start < end && digits[start] === "0") start++;
    while (end > start && digits[end - 1] === "0") end--;
    if (start === end) return new decimal("0", 0n);
    return new decimal(sign + digits.slice(start, end), BigInt(exponent) + BigInt(whole.length - end));
}

// Returns a number that is less than, equal to or greater than 0, like the order of two `decimal` values. It never writes out the
// digits that an exponent stands for.
export function compare(a, b) {
    const sign = value => value.digits === "0" ? 0 : value.digits.startsWith("-") ? -1 : 1;
    const signOfA = sign(a);
    if (signOfA !== sign(b)) return signOfA - sign(b);
    if (signOfA === 0) return 0;
    const start = signOfA < 0 ? 1 : 0;
    const digitsOfA = a.digits.slice(start), digitsOfB = b.digits.slice(start);
    // The places of the first digits decide, and after that the digits themselves, which are compared from the left as texts.
    const pointOfA = BigInt(digitsOfA.length) + a.exponent, pointOfB = BigInt(digitsOfB.length) + b.exponent;
    if (pointOfA !== pointOfB) return pointOfA < pointOfB ? -signOfA : signOfA;
    return digitsOfA === digitsOfB ? 0 : digitsOfA < digitsOfB ? -signOfA : signOfA;
}

// Splits a text for an array pattern. `parts` has the index of a part for each group of the regular expression, and a function
// that reads the part from its text.
export function splitText(text, pattern, length, parts) {
    const result = new Array(length).fill(undefined);
    const groups = pattern.exec(text);
    parts.forEach(([index, read], i) => {
        const group = groups[i + 1];
        if (group !== undefined) result[index] = read === undefined ? group : read(group);
    });
    return result;
}

// Used if the first of several values can be a text with a `%`, which JavaScript would take as a format.
export const console = {
    log(...values) {
        if (typeof values[0] === "string") values.unshift("%s");
        globalThis.console.log(...values);
    },
};

export const JSON = {
    parse(text) {
        try {
            return globalThis.JSON.parse(text, (key, value, context) => typeof value === "number" ? toDecimal(context.source) : value);
        }
        catch (error) {
            // Everything else is a panic, such as valid JSON that is nested too deeply.
            if (error instanceof SyntaxError) return new Error(error.message);
            throw error;
        }
    },
};

export function toDouble(value) {
    return Number(`${value.digits}e${value.exponent}`);
}

const maximumDigits = 1_000_000n;

// The exponent can be so large that the result wouldn't fit into memory, so its size is checked first.
export function toBigint(value) {
    const sign = value.digits.startsWith("-") ? "-" : "";
    const digits = value.digits.slice(sign.length);
    const length = BigInt(digits.length) + value.exponent;
    if (length > maximumDigits) return new Error(`A bigint can't be made from a number with more than ${maximumDigits} digits`);
    if (length < 0n) return 0n;
    const whole = digits.slice(0, Number(length)).padEnd(Number(length), "0");
    const rounded = BigInt(whole) + (digits[Number(length)] >= "5" ? 1n : 0n);
    return sign ? -rounded : rounded;
}

// Only Node.js has files and arguments. The rest of the runtime also works elsewhere.
export const commandLineArguments = globalThis.process?.argv.slice(2) ?? [];

export function readTextFile(path) {
    let bytes;
    try {
        bytes = process.getBuiltinModule("node:fs").readFileSync(path);
    }
    catch (error) {
        return new Error(error.message);
    }
    try {
        return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    }
    catch {
        return new Error(`'${path}' is not a UTF-8 text file, or it is too large`);
    }
}

//// [tests/cases/static/staticSpreadConversions.ts] ////

//// [staticSpreadConversions.ts]
// A property that is optional in a later spread can come from either side. Its value is converted to the type that the property
// has afterwards, as for `??`. So a second spread finds only properties that the type mentions.


export {};

type Point = { x: double };
type Named = { x: double; y: string };
type Address = { street: string };
type Full = { street: string; note: string };
type Order = { address: Full; total: double };
const named: Named = { x: 2, y: "a" };
const full: Full = { street: "Main St", note: "ring twice" };
const order: Order = { address: full, total: 5 };
const none: { address?: Address } = {};

// The value of the left side stays
const change: { value?: Point } = {};
const changed = { ...{ value: named }, ...change };
const moved: { x: double; y: double } = { y: 5, ...changed.value };
console.log("left:", moved.y);
const update = (order: Order, change: { address?: Address }) => ({ ...order, ...change });
const updated = update(order, {});
console.log("update:", updated, { note: 1.5, ...updated.address }, update(order, { address: { street: "Side St" } }));

// The value of the right side replaces it
const right: { value?: Named } = { value: named };
const point: { value: Point } = { value: { x: 1 } };
const replaced = { ...point, ...right };
const again: { x: double; y: double } = { y: 5, ...replaced.value };
console.log("right:", again.y, replaced);

// Nothing changes
const same: { address?: Full } = {};
const unrelated: { address?: { zip: string } } = {};
console.log("same:", { ...order, ...same }, { ...order, ...unrelated }, { ...none, ...order }, { ...order, ...none, address: full });

// Several spreads, and properties that are written in the literal
const address = full;
const more: { address?: Full; size?: double } = { address: full };
console.log("several:", { ...order, ...none, ...same }, { ...order, ...none, ...more }, { ...none, ...same, ...order });
console.log("written:", { address: full, ...none }, { address, ...none }, { ["address"]: full, ...none }, { address, ...none, total: 1.5 });
// A later type can be one that the first doesn't convert to.
const wide: { v?: { x: double } } = {};
const optional: { v?: { x: double; y?: string } } = {};
console.log("steps:", { ...{ v: named }, ...wide, ...optional }, { ...{ v: named }, ...optional, ...wide });

// A property that is missing stays missing
const both = { ...more, ...none, ...{} };
const missing = { ...same, ...none };
console.log("missing:", both, missing);

// A spread that depends on a condition
const side: Address = { street: "Side St" };
const maybe = (b: boolean) => ({ ...order, ...(b ? { address: side } : {}) });
console.log("condition:", maybe(true), maybe(false));

// Unions
type Shape = { kind: "a"; style: Full } | { kind: "b"; style: Address } | { kind: "c" };
const restyle = (shape: Shape, change: { style?: Address }) => ({ ...shape, ...change });
console.log("unions:", restyle({ kind: "a", style: full }, {}), restyle({ kind: "b", style: side }, {}), restyle({ kind: "c" }, {}));
type Event = { type: "in"; at?: Address } | { type: "out"; at?: Address; count: double };
const add = (event: Event) => ({ at: full, ...event });
console.log("events:", add({ type: "in" }), add({ type: "out", count: 1 }), add({ type: "in", at: side }));
const nullable = (o: { v: Full | null }, change: { v?: Address }) => ({ ...o, ...change });
console.log("null:", nullable({ v: full }, {}), nullable({ v: null }, {}));

// Functions, also with labels
const getFull = { get: () => full };
const getAddress: { get?: () => Address } = {};
const get = () => full;
console.log("functions:", { ...getFull, ...getAddress }.get(), { get, ...getAddress }.get(), { get: () => full, ...getAddress }.get());
type F = () => { x: 1 };
type G = () => { y: 2 };
const f: F = () => ({ x: 1 });
const g: { f?: G } = { f: () => ({ y: 2 }) };
const noG: { f?: G } = {};
const kind = (h: F | G) => match(h, (h: F) => "F", (h: G) => "G");
console.log("labels:", kind({ f, ...g }.f), kind({ f, ...noG }.f), kind({ ...{ f }, ...g }.f), kind({ ...{ f }, ...noG }.f));

// Numbers
const one: { v: 1; k: string } = { v: 1, k: "k" };
const half: { v?: double } = {};
const joined = { ...one, ...half };
const written = { v: 1, ...half };
const declared: { v: bigint | double } = { ...one, ...half };
const exact: { v: { x: 1; y: string } } = { v: { x: 1, y: "y" } };
const nested: { v: { x: bigint | double } } = { ...exact, ...wide };
console.log("numbers:", joined.v / 2, written, declared, nested);

// Values inside of others
const outer = { p: { q: { v: full }, r: 1.5 }, list: [full] };
const inner: { q?: { v: Address } } = {};
const list: { list?: Address[] } = {};
console.log("nested:", { ...outer, p: { ...outer.p, ...inner } }.p.q, { ...outer, ...list }.list);
type Tree = { name: string; note: string; children: Tree[] };
type Small = { name: string; children: Small[] };
const tree: Tree = { name: "a", note: "n", children: [{ name: "b", note: "m", children: [] }] };
const small: { tree?: Small } = {};
const smaller = { tree, ...small }.tree;
console.log("recursive:", smaller, smaller.children[0]);

// Dictionaries keep the types of all parts, but a property that two records declare is converted first
const dictionary: { [key: string]: Address } = { other: side };
const key: string = "key";
console.log("dictionaries:", { address: full, ...dictionary }, { ...{ address: full }, ...none, ...dictionary }, { [key]: full, address: full, ...none });

// Each part is evaluated once, in the written order
const log = <T>(text: string, value: T): T => {
    console.log("evaluated:", text);
    return value;
};
console.log({ ...log("1", order), a: log("2", 1), ...log("3", none), b: log("4", 2) });
console.log({ address: log("1", full), ...log("2", none), ...log("3", more) });

// Generic functions
const pair = <T>(a: { v: { item: T; more: string } }, b: { v?: { item: T } }) => ({ ...a, ...b });
console.log("generic:", pair({ v: { item: "i", more: "m" } }, {}), pair({ v: { item: 1, more: "m" } }, {}));
const constrained = <T extends Address>(a: { v: T; list: T[] }, b: { v?: Address; list?: Address[] }) => ({ ...a, ...b });
console.log("constraint:", constrained({ v: full, list: [full] }, {}));
const direct = <T extends Address>(v: T, b: { v?: Address }) => ({ v, ...b });
console.log("direct:", direct(full, {}), { v: 1, ...direct(full, {}).v });
const throughConstraint = <T extends { v: Full }>(o: T, b: { v?: Address }) => ({ v: o.v, ...b });
console.log("read:", throughConstraint({ v: { street: "s", note: "n", more: 1 } }, {}));
const version = <T>(a: { get: () => T; address: Full }, b: { get?: () => string; address?: Address }) => ({ ...a, ...b });
const isText = (get: (() => string) | (() => bigint)) => match(get, (get: () => string) => "string", (get: () => bigint) => "bigint");
console.log("versions:", isText(version<bigint>({ get: () => 1, address: full }, {}).get), version<string>({ get: () => "s", address: full }, {}).address);
// The member is chosen before the type arguments are known
const choose = <T extends {}>(a: { v: Named }, b: { v?: T | Point }) => ({ ...a, ...b });
console.log("chosen:", choose<{ y: string }>({ v: named }, {}));


//// [staticSpreadConversions.js]
// A property that is optional in a later spread can come from either side. Its value is converted to the type that the property
// has afterwards, as for `??`. So a second spread finds only properties that the type mentions.
const named = { x: 2, y: "a" };
const full = { street: "Main St", note: "ring twice" };
const order = { address: full, total: 5 };
const none = {};
// The value of the left side stays
const change = {};
const changed = { ...__convert_1({ value: named }), ...change };
const moved = __convert_3({ y: 5n, ...changed.value });
console.log("left:", moved.y);
const update = (order, change) => ({ ...__convert_4(order), ...change });
const updated = update(order, {});
console.log("update:", updated, { note: 1.5, ...updated.address }, update(order, { address: { street: "Side St" } }));
// The value of the right side replaces it
const right = { value: named };
const point = { value: { x: 1 } };
const replaced = { ...point, ...__convert_6(right) };
const again = __convert_7({ y: 5n, ...replaced.value });
console.log("right:", again.y, replaced);
// Nothing changes
const same = {};
const unrelated = {};
console.log("same:", { ...order, ...same }, { ...order, ...unrelated }, { ...none, ...order }, { ...order, ...none, address: full });
// Several spreads, and properties that are written in the literal
const address = full;
const more = { address: full };
console.log("several:", { ...__convert_8(order), ...none, ...__convert_9(same) }, { ...__convert_10(order), ...none, ...__convert_11(more) }, { ...none, ...same, ...order });
console.log("written:", { address: __convert_5(full), ...none }, { address: __convert_5(address), ...none }, { ["address"]: __convert_5(full), ...none }, { address: __convert_5(address), ...none, total: 1.5 });
// A later type can be one that the first doesn't convert to.
const wide = {};
const optional = {};
console.log("steps:", { ...__convert_12({ v: named }), ...wide, ...__convert_14(optional) }, { ...__convert_16({ v: named }), ...__convert_17(optional), ...wide });
// A property that is missing stays missing
const both = { ...__convert_18(more), ...none, ...{} };
const missing = { ...__convert_19(same), ...none };
console.log("missing:", both, missing);
// A spread that depends on a condition
const side = { street: "Side St" };
const maybe = (b) => ({ ...__convert_20(order), ...(b ? { address: side } : {}) });
console.log("condition:", maybe(true), maybe(false));
const restyle = (shape, change) => ({ ...__convert_21(shape), ...change });
console.log("unions:", restyle({ kind: "a", style: full }, {}), restyle({ kind: "b", style: side }, {}), restyle({ kind: "c" }, {}));
const add = (event) => ({ at: __convert_5(full), ...event });
console.log("events:", add({ type: "in" }), add({ type: "out", count: 1 }), add({ type: "in", at: side }));
const nullable = (o, change) => ({ ...__convert_23(o), ...change });
console.log("null:", nullable({ v: full }, {}), nullable({ v: null }, {}));
// Functions, also with labels
const getFull = { get: () => full };
const getAddress = {};
const get = () => full;
console.log("functions:", { ...__convert_25(getFull), ...getAddress }.get(), { get: __convert_27(get), ...getAddress }.get(), { get: __convert_28(() => full), ...getAddress }.get());
const f = () => ({ x: 1n });
const g = { f: () => ({ y: 2n }) };
const noG = {};
const kind = (h) => h.label === 0 ? ((h) => "F")(h) : ((h) => "G")(h);
console.log("labels:", kind({ f: __label_1(f, 0), ...__convert_29(g) }.f), kind({ f: __label_1(f, 0), ...__convert_30(noG) }.f), kind({ ...__convert_31({ f }), ...__convert_32(g) }.f), kind({ ...__convert_33({ f }), ...__convert_34(noG) }.f));
// Numbers
const one = { v: 1n, k: "k" };
const half = {};
const joined = { ...one, ...half };
const written = { v: 1n, ...half };
const declared = __convert_35({ ...one, ...half });
const exact = { v: { x: 1n, y: "y" } };
const nested = __convert_36({ ...exact, ...wide });
console.log("numbers:", Number(joined.v) / 2, written, declared, nested);
// Values inside of others
const outer = { p: { q: { v: full }, r: 1.5 }, list: [full] };
const inner = {};
const list = {};
console.log("nested:", { ...outer, p: { ...__convert_38(outer.p), ...inner } }.p.q, { ...__convert_40(outer), ...list }.list);
const tree = { name: "a", note: "n", children: [{ name: "b", note: "m", children: [] }] };
const small = {};
const smaller = { tree: __convert_42(tree), ...small }.tree;
console.log("recursive:", smaller, smaller.children[0]);
// Dictionaries keep the types of all parts, but a property that two records declare is converted first
const dictionary = { other: side };
const key = "key";
console.log("dictionaries:", { address: full, ...dictionary }, { ...__convert_44({ address: full }), ...none, ...dictionary }, { [key]: full, address: __convert_5(full), ...none });
// Each part is evaluated once, in the written order
const log = (text, value) => {
    console.log("evaluated:", text);
    return value;
};
console.log({ ...__convert_45(log("1", order)), a: log("2", 1n), ...log("3", none), b: log("4", 2n) });
console.log({ address: __convert_5(log("1", full)), ...log("2", none), ...__convert_46(log("3", more)) });
// Generic functions
const pair = (a, b) => ({ ...__convert_47(a), ...b });
console.log("generic:", pair({ v: { item: "i", more: "m" } }, {}), pair({ v: { item: 1n, more: "m" } }, {}));
const constrained = (a, b) => ({ ...__convert_49(a), ...b });
console.log("constraint:", constrained({ v: full, list: [full] }, {}));
const direct = (v, b) => ({ v: __convert_50(v), ...b });
console.log("direct:", direct(full, {}), { v: 1n, ...direct(full, {}).v });
const throughConstraint = (o, b) => ({ v: __convert_52(o.v), ...b });
console.log("read:", throughConstraint({ v: { street: "s", note: "n", more: 1n } }, {}));
const version = (a, b) => ({ ...__convert_53(a), ...__convert_54(b) });
const isText = (get) => get.label === 0 ? ((get) => "string")(get) : ((get) => "bigint")(get);
console.log("versions:", isText(__convert_55(version({ get: () => 1n, address: full }, {}).get)), version({ get: () => "s", address: full }, {}).address);
// The member is chosen before the type arguments are known
const choose = (a, b) => ({ ...__convert_56(a), ...b });
console.log("chosen:", choose({ v: named }, {}));
function __convert_1(v) {
    return { value: __convert_2(v.value) };
}
function __convert_2(v) {
    return { x: v.x };
}
function __convert_3(v) {
    return { x: v.x, y: Number(v.y) };
}
function __convert_4(v) {
    return { address: __convert_5(v.address), total: v.total };
}
function __convert_5(v) {
    return { street: v.street };
}
function __convert_6(v) {
    return { ...(Object.hasOwn(v, "value") && { value: __convert_2(v.value) }) };
}
function __convert_7(v) {
    return { x: v.x, y: Number(v.y) };
}
function __convert_8(v) {
    return { address: __convert_5(v.address), total: v.total };
}
function __convert_9(v) {
    return { ...(Object.hasOwn(v, "address") && { address: __convert_5(v.address) }) };
}
function __convert_10(v) {
    return { address: __convert_5(v.address), total: v.total };
}
function __convert_11(v) {
    return { ...(Object.hasOwn(v, "address") && { address: __convert_5(v.address) }), ...(Object.hasOwn(v, "size") && { size: v.size }) };
}
function __convert_12(v) {
    return { v: __convert_13(v.v) };
}
function __convert_13(v) {
    return { x: v.x };
}
function __convert_14(v) {
    return { ...(Object.hasOwn(v, "v") && { v: __convert_15(v.v) }) };
}
function __convert_15(v) {
    return { x: v.x };
}
function __convert_16(v) {
    return { v: __convert_13(v.v) };
}
function __convert_17(v) {
    return { ...(Object.hasOwn(v, "v") && { v: __convert_15(v.v) }) };
}
function __convert_18(v) {
    return { ...(Object.hasOwn(v, "address") && { address: __convert_5(v.address) }), ...(Object.hasOwn(v, "size") && { size: v.size }) };
}
function __convert_19(v) {
    return { ...(Object.hasOwn(v, "address") && { address: __convert_5(v.address) }) };
}
function __convert_20(v) {
    return { address: __convert_5(v.address), total: v.total };
}
function __convert_21(v) {
    return v.kind === "a" ? __convert_22(v) : v;
}
function __convert_22(v) {
    return { kind: v.kind, style: __convert_5(v.style) };
}
function __convert_23(v) {
    return { v: __convert_24(v.v) };
}
function __convert_24(v) {
    return v !== null ? __convert_5(v) : v;
}
function __convert_25(v) {
    return { get: __convert_26(v.get) };
}
function __convert_26(f) {
    return () => __convert_5(f());
}
function __convert_27(f) {
    return () => __convert_5(f());
}
function __convert_28(f) {
    return () => __convert_5(f());
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_29(v) {
    return { ...(Object.hasOwn(v, "f") && { f: __label_1(v.f, 1) }) };
}
function __convert_30(v) {
    return { ...(Object.hasOwn(v, "f") && { f: __label_1(v.f, 1) }) };
}
function __convert_31(v) {
    return { f: __label_1(v.f, 0) };
}
function __convert_32(v) {
    return { ...(Object.hasOwn(v, "f") && { f: __label_1(v.f, 1) }) };
}
function __convert_33(v) {
    return { f: __label_1(v.f, 0) };
}
function __convert_34(v) {
    return { ...(Object.hasOwn(v, "f") && { f: __label_1(v.f, 1) }) };
}
function __convert_35(v) {
    return { v: v.v };
}
function __convert_36(v) {
    return { v: __convert_37(v.v) };
}
function __convert_37(v) {
    return { x: v.x };
}
function __convert_38(v) {
    return { q: __convert_39(v.q), r: v.r };
}
function __convert_39(v) {
    return { v: __convert_5(v.v) };
}
function __convert_40(v) {
    return { p: v.p, list: __convert_41(v.list) };
}
function __convert_41(v) {
    return v.map(__convert_5);
}
function __convert_42(v) {
    return { name: v.name, children: __convert_43(v.children) };
}
function __convert_43(v) {
    return v.map(__convert_42);
}
function __convert_44(v) {
    return { address: __convert_5(v.address) };
}
function __convert_45(v) {
    return { address: __convert_5(v.address), total: v.total };
}
function __convert_46(v) {
    return { ...(Object.hasOwn(v, "address") && { address: __convert_5(v.address) }), ...(Object.hasOwn(v, "size") && { size: v.size }) };
}
function __convert_47(v) {
    return { v: __convert_48(v.v) };
}
function __convert_48(v) {
    return { item: v.item };
}
function __convert_49(v) {
    return { v: __convert_50(v.v), list: __convert_51(v.list) };
}
function __convert_50(v) {
    return { street: v.street };
}
function __convert_51(v) {
    return v.map(__convert_50);
}
function __convert_52(v) {
    return { street: v.street };
}
function __convert_53(v) {
    return { get: __label_1(v.get, 0), address: __convert_5(v.address) };
}
function __convert_54(v) {
    return { ...(Object.hasOwn(v, "get") && { get: __label_1(v.get, 1) }), ...(Object.hasOwn(v, "address") && { address: v.address }) };
}
function __convert_55(v) {
    return v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
function __convert_56(v) {
    return { v: __convert_2(v.v) };
}
export {};

//// [tests/cases/static/staticSpreadConversions.ts] ////

//// [staticSpreadConversions.ts]
// A property that is optional in a later spread can come from either side. Its value keeps its own type, as for `??`, so the property
// has a union of both types. What is read from it follows this type.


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
const moved: { x: double; y: double | string } = { y: 5, ...changed.value };
console.log("left:", moved.y);
const update = (order: Order, change: { address?: Address }) => ({ ...order, ...change });
const updated = update(order, {});
console.log("update:", updated, { note: 1.5, ...updated.address }, update(order, { address: { street: "Side St" } }));

// The value of the right side replaces it
const right: { value?: Named } = { value: named };
const point: { value: Point } = { value: { x: 1 } };
const replaced = { ...point, ...right };
const again: { x: double; y: double | string } = { y: 5, ...replaced.value };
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
// The part that has the property decides, also if the other one is a union.
type Trip = { type: "in"; at?: Address } | { type: "out"; at?: { zip: string } };
const written1 = (trip: Trip) => ({ at: full, ...trip });
console.log("trips:", written1({ type: "in" }), written1({ type: "out" }), written1({ type: "out", at: { zip: "8010" } }));
const spread1 = (o: { at: Full }, trip: Trip) => ({ ...o, ...trip });
console.log("trips:", spread1({ at: full }, { type: "in", at: side }), spread1({ at: full }, { type: "out" }));
const right1 = (o: { v: { x: 1 } } | { v: Address }, change: { v?: Full }) => ({ ...o, ...change });
console.log("right:", right1({ v: { x: 1 } }, {}), right1({ v: side }, { v: full }));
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
// A property that is optional in a later spread can come from either side. Its value keeps its own type, as for `??`, so the property
// has a union of both types. What is read from it follows this type.
const named = { x: 2, y: "a" };
const full = { street: "Main St", note: "ring twice" };
const order = { address: full, total: 5 };
const none = {};
// The value of the left side stays
const change = {};
const changed = { ...{ value: named }, ...change };
const moved = __convert_1({ y: 5n, ...changed.value });
console.log("left:", moved.y);
const update = (order, change) => ({ ...order, ...change });
const updated = update(order, {});
console.log("update:", updated, { note: 1.5, ...updated.address }, update(order, { address: { street: "Side St" } }));
// The value of the right side replaces it
const right = { value: named };
const point = { value: { x: 1 } };
const replaced = { ...point, ...right };
const again = __convert_3({ y: 5n, ...replaced.value });
console.log("right:", again.y, replaced);
// Nothing changes
const same = {};
const unrelated = {};
console.log("same:", { ...order, ...same }, { ...order, ...unrelated }, { ...none, ...order }, { ...order, ...none, address: full });
// Several spreads, and properties that are written in the literal
const address = full;
const more = { address: full };
console.log("several:", { ...order, ...none, ...same }, { ...order, ...none, ...more }, { ...none, ...same, ...order });
console.log("written:", { address: full, ...none }, { address, ...none }, { ["address"]: full, ...none }, { address, ...none, total: 1.5 });
// A later type can be one that the first doesn't convert to.
const wide = {};
const optional = {};
console.log("steps:", { ...{ v: named }, ...wide, ...optional }, { ...{ v: named }, ...optional, ...wide });
// A property that is missing stays missing
const both = { ...more, ...none, ...{} };
const missing = { ...same, ...none };
console.log("missing:", both, missing);
// A spread that depends on a condition
const side = { street: "Side St" };
const maybe = (b) => ({ ...order, ...(b ? { address: side } : {}) });
console.log("condition:", maybe(true), maybe(false));
const restyle = (shape, change) => ({ ...shape, ...change });
console.log("unions:", restyle({ kind: "a", style: full }, {}), restyle({ kind: "b", style: side }, {}), restyle({ kind: "c" }, {}));
const add = (event) => ({ at: full, ...event });
console.log("events:", add({ type: "in" }), add({ type: "out", count: 1 }), add({ type: "in", at: side }));
const nullable = (o, change) => ({ ...o, ...change });
console.log("null:", nullable({ v: full }, {}), nullable({ v: null }, {}));
// Functions, also with labels
const getFull = { get: () => full };
const getAddress = {};
const get = () => full;
console.log("functions:", { ...__convert_5(getFull), ...__convert_6(getAddress) }.get(), { get: __label_1(get, 0), ...__convert_7(getAddress) }.get(), { get: __label_1(() => full, 0), ...__convert_8(getAddress) }.get());
const written1 = (trip) => ({ at: full, ...trip });
console.log("trips:", written1({ type: "in" }), written1({ type: "out" }), written1({ type: "out", at: { zip: "8010" } }));
const spread1 = (o, trip) => ({ ...o, ...trip });
console.log("trips:", spread1({ at: full }, { type: "in", at: side }), spread1({ at: full }, { type: "out" }));
const right1 = (o, change) => ({ ...o, ...change });
console.log("right:", right1({ v: { x: 1n } }, {}), right1({ v: side }, { v: full }));
const f = () => ({ x: 1n });
const g = { f: () => ({ y: 2n }) };
const noG = {};
const kind = (h) => h.label === 0 ? ((h) => "F")(h) : ((h) => "G")(h);
console.log("labels:", kind({ f: __label_1(f, 0), ...__convert_9(g) }.f), kind({ f: __label_1(f, 0), ...__convert_10(noG) }.f), kind({ ...__convert_11({ f }), ...__convert_12(g) }.f), kind({ ...__convert_13({ f }), ...__convert_14(noG) }.f));
// Numbers
const one = { v: 1n, k: "k" };
const half = {};
const joined = { ...one, ...half };
const written = { v: 1n, ...half };
const declared = __convert_15({ ...one, ...half });
const exact = { v: { x: 1n, y: "y" } };
const nested = __convert_16({ ...exact, ...wide });
console.log("numbers:", Number(joined.v) / 2, written, declared, nested);
// Values inside of others
const outer = { p: { q: { v: full }, r: 1.5 }, list: [full] };
const inner = {};
const list = {};
console.log("nested:", { ...outer, p: { ...outer.p, ...inner } }.p.q, { ...outer, ...list }.list);
const tree = { name: "a", note: "n", children: [{ name: "b", note: "m", children: [] }] };
const small = {};
const smaller = { tree, ...small }.tree;
console.log("recursive:", smaller, smaller.children[0]);
// Dictionaries keep the types of all parts, but a property that two records declare is converted first
const dictionary = { other: side };
const key = "key";
console.log("dictionaries:", { address: full, ...dictionary }, { ...{ address: full }, ...none, ...dictionary }, { [key]: full, address: full, ...none });
// Each part is evaluated once, in the written order
const log = (text, value) => {
    console.log("evaluated:", text);
    return value;
};
console.log({ ...log("1", order), a: log("2", 1n), ...log("3", none), b: log("4", 2n) });
console.log({ address: log("1", full), ...log("2", none), ...log("3", more) });
// Generic functions
const pair = (a, b) => ({ ...a, ...b });
console.log("generic:", pair({ v: { item: "i", more: "m" } }, {}), pair({ v: { item: 1n, more: "m" } }, {}));
const constrained = (a, b) => ({ ...a, ...b });
console.log("constraint:", constrained({ v: full, list: [full] }, {}));
const direct = (v, b) => ({ v, ...b });
console.log("direct:", direct(full, {}), { v: 1n, ...direct(full, {}).v });
const throughConstraint = (o, b) => ({ v: __convert_18(o.v), ...b });
console.log("read:", throughConstraint({ v: { street: "s", note: "n", more: 1n } }, {}));
const version = (a, b) => ({ ...__convert_19(a), ...__convert_20(b) });
const isText = (get) => get.label === 0 ? ((get) => "string")(get) : ((get) => "bigint")(get);
console.log("versions:", isText(__convert_21(version({ get: () => 1n, address: full }, {}).get)), version({ get: () => "s", address: full }, {}).address);
// The member is chosen before the type arguments are known
const choose = (a, b) => ({ ...a, ...b });
console.log("chosen:", choose({ v: named }, {}));
function __convert_1(v) {
    return typeof v.y === "bigint" ? __convert_2(v) : v;
}
function __convert_2(v) {
    return { x: v.x, y: Number(v.y) };
}
function __convert_3(v) {
    return typeof v.y === "bigint" ? __convert_4(v) : v;
}
function __convert_4(v) {
    return { x: v.x, y: Number(v.y) };
}
function __convert_5(v) {
    return { get: __label_1(v.get, 0) };
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_6(v) {
    return { ...(Object.hasOwn(v, "get") && { get: __label_1(v.get, 1) }) };
}
function __convert_7(v) {
    return { ...(Object.hasOwn(v, "get") && { get: __label_1(v.get, 1) }) };
}
function __convert_8(v) {
    return { ...(Object.hasOwn(v, "get") && { get: __label_1(v.get, 1) }) };
}
function __convert_9(v) {
    return { ...(Object.hasOwn(v, "f") && { f: __label_1(v.f, 1) }) };
}
function __convert_10(v) {
    return { ...(Object.hasOwn(v, "f") && { f: __label_1(v.f, 1) }) };
}
function __convert_11(v) {
    return { f: __label_1(v.f, 0) };
}
function __convert_12(v) {
    return { ...(Object.hasOwn(v, "f") && { f: __label_1(v.f, 1) }) };
}
function __convert_13(v) {
    return { f: __label_1(v.f, 0) };
}
function __convert_14(v) {
    return { ...(Object.hasOwn(v, "f") && { f: __label_1(v.f, 1) }) };
}
function __convert_15(v) {
    return { v: v.v };
}
function __convert_16(v) {
    return { v: __convert_17(v.v) };
}
function __convert_17(v) {
    return { x: v.x };
}
function __convert_18(v) {
    return { street: v.street, note: v.note };
}
function __convert_19(v) {
    return { get: __label_1(v.get, 0), address: v.address };
}
function __convert_20(v) {
    return { ...(Object.hasOwn(v, "get") && { get: __label_1(v.get, 1) }), ...(Object.hasOwn(v, "address") && { address: v.address }) };
}
function __convert_21(v) {
    return v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
export {};

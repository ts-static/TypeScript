//// [tests/cases/static/staticSpreadConversionsErrors.ts] ////

//// [staticSpreadConversionsErrors.ts]
// A function that stands before a spread with another function needs a label, which a method can't have yet.


export {};

type Address = { street: string };
type Full = { street: string; note: string };
const full: Full = { street: "Main St", note: "ring twice" };
const none: { get?: () => Address } = {};
const method = { get() { return full; }, ...none };

// It works without another type, if the method is always replaced, and with a function.
const same: { get?: () => Full } = {};
const unchanged = { get() { return full; }, ...same };
const always: { get: () => Address } = { get: () => full };
const replaced = { get() { return full; }, ...always };
const property = { get: () => full, ...none };


//// [staticSpreadConversionsErrors.js]
// A function that stands before a spread with another function needs a label, which a method can't have yet.
const full = { street: "Main St", note: "ring twice" };
const none = {};
const method = { get() { return full; }, ...__convert_1(none) };
// It works without another type, if the method is always replaced, and with a function.
const same = {};
const unchanged = { get() { return full; }, ...same };
const always = __convert_2({ get: () => full });
const replaced = { get() { return full; }, ...always };
const property = { get: __label_1(() => full, 0), ...__convert_5(none) };
function __convert_1(v) {
    return { ...(Object.hasOwn(v, "get") && { get: __label_1(v.get, 1) }) };
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_2(v) {
    return { get: __convert_3(v.get) };
}
function __convert_3(f) {
    return () => __convert_4(f());
}
function __convert_4(v) {
    return { street: v.street };
}
function __convert_5(v) {
    return { ...(Object.hasOwn(v, "get") && { get: __label_1(v.get, 1) }) };
}
export {};

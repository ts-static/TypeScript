//// [tests/cases/static/staticSpreadConversionsErrors.ts] ////

//// [staticSpreadConversionsErrors.ts]
// Values in a spread that can't be converted yet to the type that the property has afterwards.


export {};

type Address = { street: string };
type Full = { street: string; note: string };
const full: Full = { street: "Main St", note: "ring twice" };

// The type of `at` depends on the event that is spread.
type Event = { type: "in"; at?: Address } | { type: "out"; at?: { zip: string } };
const written = (event: Event) => ({ at: full, ...event });
const spread = (o: { at: Full }, event: Event) => ({ ...o, ...event });
const right = (o: { v: { x: 1 } } | { v: { street: string } }, change: { v?: Full }) => ({ ...o, ...change });
// It doesn't matter if every type has the value as it is.
const fine = (o: { at: Address }, event: Event) => ({ ...o, ...event });

// A method would have to be replaced by another function.
const none: { get?: () => Address } = {};
const same: { get?: () => Full } = {};
const method = { get() { return full; }, ...none };
const unchanged = { get() { return full; }, ...same };
const property = { get: () => full, ...none };


//// [staticSpreadConversionsErrors.js]
// Values in a spread that can't be converted yet to the type that the property has afterwards.
const full = { street: "Main St", note: "ring twice" };
const written = (event) => ({ at: full, ...event });
const spread = (o, event) => ({ ...o, ...event });
const right = (o, change) => ({ ...o, ...change });
// It doesn't matter if every type has the value as it is.
const fine = (o, event) => ({ ...o, ...event });
// A method would have to be replaced by another function.
const none = {};
const same = {};
const method = { get() { return full; }, ...none };
const unchanged = { get() { return full; }, ...same };
const property = { get: __convert_1(() => full), ...none };
function __convert_1(f) {
    return () => __convert_2(f());
}
function __convert_2(v) {
    return { street: v.street };
}
export {};

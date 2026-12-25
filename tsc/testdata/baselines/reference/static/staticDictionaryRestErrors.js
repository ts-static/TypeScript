//// [tests/cases/static/staticDictionaryRestErrors.ts] ////

//// [staticDictionaryRestErrors.ts]
// A rest element next to a computed key that still is an error, although the value is or can be a dictionary


export {};

type Prices = { shipping: 5; [item: string]: double };
type Plain = { [item: string]: double };

// The type of the rest has forgotten the named keys.
const a1 = (prices: Prices, item: string) => { const { [item]: _, ...rest } = prices; const five: 5 = rest.shipping; return five; };
const a2 = (prices: Prices, item: string): Prices => { const { [item]: _, ...rest } = prices; return rest; };
const a3 = <K extends string>(values: { a: double; [key: string]: double }, key: K): { a: double; [key: string]: double } => { const { [key]: _, ...rest } = values; return rest; };

// Records, also next to a dictionary in a union
const b1 = (user: { id: bigint; name: string }, key: "id" | "name") => { const { [key]: _, ...rest } = user; return rest; };
const b2 = (v: { id: bigint; name: string } | Plain, key: "id" | "name") => { const { [key]: _, ...rest } = v; return rest; };
const b3 = <K extends "id" | "name">(user: { id: bigint; name: string }, key: K) => { const { [key]: _, ...rest } = user; return rest; };

// The named keys of a type parameter aren't known.
const c1 = <T extends Plain>(values: T, key: string) => { const { [key]: _, ...rest } = values; return rest; };
const c2 = <T extends Plain, K extends keyof T>(values: T, key: K) => { const { [key]: _, ...rest } = values; return rest; };
const c3 = <T>(values: { [P in keyof T]: bigint }, key: keyof T) => { const { [key]: _, ...rest } = values; return rest; };

// The value of a named key is needed both converted and as it is.
const d1 = (prices: Prices, item: string) => { const { shipping, [item]: _, ...rest } = prices; return rest; };
const d2 = (prices: Prices, item: "shipping" | "tea") => { const { [item]: price, ...rest } = prices; return rest; };
const d3 = <K extends string>(prices: Prices, item: K) => { const { [item]: _, ...rest } = prices; return rest; };
const d4 = (values: { [key: string]: double } | { a: 1.5; [key: string]: decimal }, key: string) => { const { [key]: _, ...rest } = values; return rest; };


//// [staticDictionaryRestErrors.js]
// A rest element next to a computed key that still is an error, although the value is or can be a dictionary
// The type of the rest has forgotten the named keys.
const a1 = (prices, item) => { const { [item]: _, ...rest } = __convert_1(prices); const five = rest.shipping; return five; };
const a2 = (prices, item) => { const { [item]: _, ...rest } = __convert_2(prices); return rest; };
const a3 = (values, key) => { const { [key]: _, ...rest } = __convert_3(values); return rest; };
// Records, also next to a dictionary in a union
const b1 = (user, key) => { const { [key]: _, ...rest } = user; return rest; };
const b2 = (v, key) => { const { [key]: _, ...rest } = v; return rest; };
const b3 = (user, key) => { const { [key]: _, ...rest } = user; return rest; };
// The named keys of a type parameter aren't known.
const c1 = (values, key) => { const { [key]: _, ...rest } = __convert_4(values); return rest; };
const c2 = (values, key) => { const { [key]: _, ...rest } = __convert_5(values); return rest; };
const c3 = (values, key) => { const { [key]: _, ...rest } = values; return rest; };
// The value of a named key is needed both converted and as it is.
const d1 = (prices, item) => { const { shipping, [item]: _, ...rest } = prices; return rest; };
const d2 = (prices, item) => { const { [item]: price, ...rest } = prices; return rest; };
const d3 = (prices, item) => { const { [item]: _, ...rest } = prices; return rest; };
const d4 = (values, key) => { const { [key]: _, ...rest } = values; return rest; };
function __convert_1(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "shipping" ? Number(e) : e])) };
}
function __convert_2(v) {
    return { __proto__: null, ...Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "shipping" ? Number(e) : e])) };
}
function __convert_3(v) {
    return { __proto__: null, ...v };
}
function __convert_4(v) {
    return { __proto__: null, ...v };
}
function __convert_5(v) {
    return { __proto__: null, ...v };
}
export {};

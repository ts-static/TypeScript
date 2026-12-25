//// [tests/cases/static/staticGenericKnownKeysErrors.ts] ////

//// [staticGenericKnownKeysErrors.ts]
// A pattern with a generic key is an error if the key can find a value that has to be converted, because the conversion depends on
// the type arguments. `values[key]` works in all of these places, see staticGenericKnownKeys.


export {};

type OnNumber = () => bigint;
type OnText = () => string;
type Prices = { shipping: 5; [item: string]: double };
type Handlers = { first: OnNumber; [name: string]: OnNumber | OnText };

const a1 = <T, K extends keyof T>(values: T, key: K): T[K] => { const { [key]: x } = values; return x; };
const a2 = <T extends { a: 1 }, K extends keyof T>(values: T, key: K): T[K] => { const { [key]: x } = values; return x; };
const a3 = <K extends string>(values: Prices, key: K) => { const { [key]: x } = values; return x; };
const a4 = <T extends { v: Prices }, K extends string>(values: T, key: K) => { const { v: { [key]: x } } = values; return x; };
const a5 = <T, K extends keyof T>(values: { [P in keyof T]: { v: T[P] } }, key: K) => { const { [key]: x } = values; return x; };

// In every place that has a pattern
const b1 = <T extends { a: 1 }, K extends keyof T>(key: K, { [key]: x }: T) => x;
const b2 = <T extends { a: 1 }, K extends keyof T>(values: { v: T }, key: K) => { const { v: { [key]: x } } = values; return x; };
const b3 = <T extends { a: 1 }, K extends keyof T>(all: T[], key: K) => { for (const { [key]: x } of all) console.log(x === undefined); };

// Functions that can need a label
const c1 = <K extends string>(values: Handlers, key: K) => { const { [key]: f } = values; return f; };
const c2 = <K extends "a" | "b">(values: { a: OnNumber; b: OnText }, key: K) => { const { [key]: f } = values; return f; };
const c3 = <T extends { a: OnNumber; b: OnText }, K extends "a" | "b">(values: T, key: K) => { const { [key]: f } = values; return f; };

// These need no conversion.
const d1 = <T extends { a: bigint }, K extends "a">(values: T, key: K) => { const { [key]: x } = values; return x; };
const d2 = <T extends { a: bigint; b: string }, K extends "a" | "b">(values: T, key: K) => { const { [key]: x } = values; return x; };
const d3 = <K extends string>(values: { [name: string]: OnNumber | OnText }, key: K) => { const { [key]: f } = values; return f; };

// `read` depends on the type arguments, so it can't be stored or passed while it is generic.
const read = <T, K extends keyof T>(values: T, key: K): T[K] => values[key];
const tools = { read: <T, K extends keyof T>(values: T, key: K): T[K] => values[key] };
const pass = (f: <T, K extends keyof T>(values: T, key: K) => T[K]) => f;
pass(read);
const curried = <K extends string>(key: K) => <T extends { [name: string]: bigint }>(values: T) => values[key];


//// [staticGenericKnownKeysErrors.js]
// A pattern with a generic key is an error if the key can find a value that has to be converted, because the conversion depends on
// the type arguments. `values[key]` works in all of these places, see staticGenericKnownKeys.
const a1 = (values, key) => { const { [key]: x } = values; return x; };
const a2 = (values, key) => { const { [key]: x } = __convert_1(values); return x; };
const a3 = (values, key) => { const { [key]: x } = values; return x; };
const a4 = (values, key) => { const { v: { [key]: x } } = values; return x; };
const a5 = (values, key) => { const { [key]: x } = values; return x; };
// In every place that has a pattern
const b1 = (key, p_1) => {
    const { [key]: x } = __convert_2(p_1);
    return x;
};
const b2 = (values, key) => { const { v: { [key]: x } } = __convert_3(values); return x; };
const b3 = (all, key) => { for (const { [key]: x } of __convert_5(all))
    console.log(x === undefined); };
// Functions that can need a label
const c1 = (values, key) => { const { [key]: f } = values; return f; };
const c2 = (values, key) => { const { [key]: f } = values; return f; };
const c3 = (values, key) => { const { [key]: f } = values; return f; };
// These need no conversion.
const d1 = (values, key) => { const { [key]: x } = values; return x; };
const d2 = (values, key) => { const { [key]: x } = values; return x; };
const d3 = (values, key) => { const { [key]: f } = __convert_7(values); return f; };
// `read` depends on the type arguments, so it can't be stored or passed while it is generic.
const read = (values, key) => __get_1(values, key);
const tools = { read: (values, key) => __get_1(values, key) };
const pass = (f) => f;
pass(read);
const curried = () => { };
function __convert_1(v) {
    return { __proto__: null, ...v, a: v.a };
}
function __convert_2(v) {
    return { __proto__: null, ...v, a: v.a };
}
function __convert_3(v) {
    return { v: __convert_4(v.v) };
}
function __convert_4(v) {
    return { __proto__: null, ...v, a: v.a };
}
function __convert_5(v) {
    return v.map(__convert_6);
}
function __convert_6(v) {
    return { __proto__: null, ...v, a: v.a };
}
function __convert_7(v) {
    return { __proto__: null, ...v };
}
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
export {};

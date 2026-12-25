// A pattern with a generic key is an error if the key can find a value that has to be converted, because the conversion depends on
// the type arguments. `values[key]` works in all of these places, see staticGenericKnownKeys.

// @module: esnext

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

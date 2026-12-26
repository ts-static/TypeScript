//// [tests/cases/static/staticMappedNeverKeysErrors.ts] ////

//// [staticMappedNeverKeysErrors.ts]
// `K` can be `never`, and then an entry `Form<T>[K]` of a mapped type has no values. So no new value converts to it.


export {};

type Field<X> = { value: X; touched: boolean };
type Form<T> = { [P in keyof T]: Field<T[P]> };
type Same<T> = { [P in keyof T]: T[P] };
type Required<T> = { [P in keyof T]-?: T[P] };
type Optional<T> = { [P in keyof T]?: T[P] };
type Record<K extends string, V> = { [P in K]: V };
type Sizes = { small: double; large: double };
type Name = "a" | "b";

const zero = <K extends Name>(keys: K[]): { [P in K]: double }[K] => 0.0;
const nothing: never = zero([]);
const box = <T, K extends keyof T>(t: T, k: K): { [P in keyof T]: { v: T[P] } }[K] => ({ v: t[k] });
const list = <T, K extends keyof T>(t: T, keys: K[]): { [P in keyof T]: T[P][] }[K] => keys.map(k => t[k]);

// With an alias
const a1 = <T, K extends keyof T>(t: T, k: K): Form<T>[K] => ({ value: t[k], touched: false });
const a2 = <T, K extends keyof T>(t: T, k: K): Required<T>[K] => t[k];
const a3 = <T extends { a: string }, K extends "a">(t: T, k: K): Required<T>[K] => t[k];
const a4 = <T>(t: T, k: keyof T): Form<T>[keyof T] => ({ value: t[k], touched: false });

// With `?` and `-?`
const b1 = <K extends Name>(): { [P in K]?: double }[K] => 0.0;
const b2 = <K extends Name>(): { [P in K]?: double }[K] => 0;
const b3 = <K extends Name>(): { [P in K]?: double }[K] => undefined;
const b4 = <K extends Name>(): { [P in K]-?: double }[K] => 0.0;
const b5 = <T, K extends keyof T>(): Optional<T>[K] => undefined;

// Numbers, unions and records
const c1 = <K extends Name>(): Record<K, double>[K] => 0;
const c2 = <K extends Name>(): Record<K, bigint | double>[K] => 0;
const c3 = <K extends Name>(): Record<K, bigint | double>[K] => 0.5;
const c4 = <K extends Name>(): Record<K, decimal>[K] => 1;
const c5 = <K extends Name>(): Record<K, Sizes>[K] => ({ small: 1, large: 2 });
const c6 = <K extends Name>(): Record<K, Sizes>[K]["small"] => 0.5;
const c7 = <K extends Name>(): Record<K | "c", double>[K | "c"] => 0.5;

// In other types
const d1 = <T, K extends keyof T>(t: T, k: K): { v: Form<T>[K] } => ({ v: { value: t[k], touched: false } });
const d2 = <T, K extends keyof T>(t: T, k: K): Form<T>[K][] => [{ value: t[k], touched: false }];
const d3 = <T, K extends keyof T>(t: T, k: K): Form<T>[K] | string => ({ value: t[k], touched: false });
const d4 = <K extends Name>(): Record<K, double>[K] | string => 0.5;
const d5 = <T, K extends keyof T>(t: T, k: K): () => Form<T>[K] => () => ({ value: t[k], touched: false });

// In other places
const e1 = <T, K extends keyof T>(t: T, k: K, set: (entry: Form<T>[K]) => string): string => set({ value: t[k], touched: false });
const e2 = <T, K extends keyof T>(t: T, form: Form<T>, k: K): Form<T>[K] => form[k] ?? { value: t[k], touched: false };
const e3 = <K extends Name>(): string => { const size: Record<K, double>[K] = 1.0; return `${size}`; };

// A mapped type over another one, or with the properties of another type
const f1 = <T, K extends keyof T>(t: T, k: K): Same<Form<T>>[K] => ({ value: t[k], touched: false });
const f2 = <T, K extends keyof T>(t: T, k: K): Form<Form<T>>[K] => ({ value: { value: t[k], touched: false }, touched: false });
const f3 = <T, K extends keyof T>(): { [P in keyof T]: Form<T>[P] | null }[K] => null;
const f4 = <K extends keyof Sizes>(): { [P in K]: Sizes[P] }[K] => 0.5;
const f5 = <K extends keyof Sizes>(): { [P in K]: Sizes[P] | string }[K] => 0.5;

// With `as`
const g1 = <K extends Name>(): { [P in K as P]: double }[K] => 0.5;
const g2 = <K extends string>(): { [P in K as `x${P}`]: double }[`x${K}`] => 0.5;

// Another entry, or a value of another type
const h1 = <T, K extends keyof T, L extends keyof T>(form: Form<T>, k: L): Form<T>[K] => form[k];
const h2 = <T, K extends keyof T>(entry: { [P in keyof T]: bigint }[K]): Form<T>[K] => entry;
const h3 = <K extends Name>(): Record<K, double>[K] => "x";


//// [staticMappedNeverKeysErrors.js]
// `K` can be `never`, and then an entry `Form<T>[K]` of a mapped type has no values. So no new value converts to it.
const zero = (keys) => 0.0;
const nothing = zero([]);
const box = () => { };
const list = () => { };
// With an alias
const a1 = () => { };
const a2 = () => { };
const a3 = (t, k) => t[k];
const a4 = () => { };
// With `?` and `-?`
const b1 = () => 0.0;
const b2 = () => 0n;
const b3 = () => undefined;
const b4 = () => 0.0;
const b5 = () => undefined;
// Numbers, unions and records
const c1 = () => 0n;
const c2 = () => 0n;
const c3 = () => 0.5;
const c4 = () => 1n;
const c5 = () => ({ small: 1n, large: 2n });
const c6 = () => 0.5;
const c7 = () => 0.5;
// In other types
const d1 = () => { };
const d2 = () => { };
const d3 = () => { };
const d4 = () => 0.5;
const d5 = () => { };
// In other places
const e1 = () => { };
const e2 = () => { };
const e3 = () => { const size = 1.0; return `${size}`; };
// A mapped type over another one, or with the properties of another type
const f1 = () => { };
const f2 = () => { };
const f3 = () => null;
const f4 = () => 0.5;
const f5 = () => 0.5;
// With `as`
const g1 = () => 0.5;
const g2 = () => 0.5;
// Another entry, or a value of another type
const h1 = () => { };
const h2 = (entry) => entry;
const h3 = () => "x";
export {};

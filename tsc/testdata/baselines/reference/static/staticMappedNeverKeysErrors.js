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

// A known key of a mapped type over `keyof T`, because `T` can be `never`
type Named = { name: string };
type Flags<T> = { [P in keyof T]: boolean };
const isValid = <T extends Named>(list: T[]): Flags<T>["name"] => true;
const noFlag: never = isValid([]);
const readName = <T extends Named>(form: { [P in keyof T]: { value: T[P] } }): { [P in keyof T]: { value: T[P] } }["name"] => form["name"];
const i1 = <T extends Named>(form: Form<T>): Form<T>["name"] => form.name;
const i2 = <T extends Named>(): { [P in keyof T]?: boolean }["name"] => true;
const i3 = <T extends Named>(): { [P in keyof T]?: boolean }["name"] => undefined;
const i4 = <T extends { name?: string }>(): { [P in keyof T]-?: boolean }["name"] => true;
const i5 = <T extends Named>(t: T): Required<T>["name"] => t.name;
const i6 = <T extends Named>(name: T["name"]): Form<T>["name"]["value"] => name;
const i7 = <T extends Named>(name: T["name"]): Form<Form<T>>["name"] => ({ value: { value: name, touched: false }, touched: false });
const i8 = <T extends Named>(): Flags<T & { age: bigint }>["age"] => true;
const i9 = <T extends Named>(): Flags<T>["name"] | string => true;
const i10 = <T extends Named>(): { flag: Flags<T>["name"] } => ({ flag: true });
const i11 = <T extends Named>(): { [P in keyof T]: double }["name"] => 1;
const i12 = <T extends Named>(form: Form<T>, other: Field<T["name"]>): Form<T>["name"] => form.name ?? other;
const i13 = <T extends { name: string; age: bigint }>(): Flags<T>["name" | "age"] => true;

// A union as the source, also `boolean`, which is `true | false`
type Switches = { a: boolean; b: boolean };
type Texts = { a: string | bigint; b: string | bigint };
const j1 = <T extends Named>(list: T[]): Flags<T>["name"] => list.length > 0;
const j2 = <T extends Named, K extends keyof T>(list: T[], k: K): Flags<T>[K] => list.length > 0;
const j3 = <K extends keyof Switches>(k: K, v: boolean): Switches[K] => v;
const j4 = <K extends Name>(v: boolean): Record<K, boolean>[K] => v;
const j5 = <K extends keyof Texts>(k: K, v: string | bigint): Texts[K] => v;
const j6 = <T extends Named>(v: Sizes | null): { [P in keyof T]: Sizes | null }["name"] => v;
const j7 = <T extends Named>(v: boolean): { flag: Flags<T>["name"] } => ({ flag: v });
const j8 = <T extends Named>(v: boolean, set: (flag: Flags<T>["name"]) => string): string => set(v);
const j9 = <T extends Named>(v: boolean | bigint): Flags<T>["name"] => v;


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
const isValid = (list) => true;
const noFlag = isValid([]);
const readName = (form) => __get_1(form, "name");
const i1 = (form) => __get_1(form, "name");
const i2 = () => true;
const i3 = () => undefined;
const i4 = () => true;
const i5 = (t) => t.name;
const i6 = (name) => name;
const i7 = (name) => ({ value: { value: name, touched: false }, touched: false });
const i8 = () => true;
const i9 = () => true;
const i10 = () => ({ flag: true });
const i11 = () => 1n;
const i12 = (form, other) => __convert_1(__get_1(form, "name")) ?? other;
const i13 = () => true;
const j1 = (list) => BigInt(list.length) > 0n;
const j2 = (list, k) => BigInt(list.length) > 0n;
const j3 = (k, v) => v;
const j4 = (v) => v;
const j5 = (k, v) => v;
const j6 = (v) => v;
const j7 = (v) => ({ flag: v });
const j8 = (v, set) => set(v);
const j9 = (v) => v;
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
function __convert_1(v) {
    return { value: v.value, touched: v.touched };
}
export {};

//// [tests/cases/static/staticNeverKeysErrors.ts] ////

//// [staticNeverKeysErrors.ts]
// `K` can be `never`, and then `Sizes[K]` has no values. So no new value converts to it, also if every property is a `double`.


export {};

type Sizes = { small: double; large: double };
type Shapes = { circle: { width: double }; square: { width: double } };
type Entries = { small: double; [name: string]: double };
const sizes: Sizes = { small: 1, large: 2 };

const zero = <K extends keyof Sizes>(keys: K[]): Sizes[K] => 0.0;
const nothing: never = zero([]);
const alsoNothing: never = zero<never>([]);

// Whole numbers would have to be converted.
const whole = <K extends keyof Sizes>(key: K): Sizes[K] => 0;
const parameter = <K extends keyof Sizes>(key: K, n: 5): Sizes[K] => n;
const exact = <K extends "a" | "b">(key: K): { a: decimal; b: decimal }[K] => 1;
const mixed = <K extends "a" | "b">(key: K): { a: double; b: decimal }[K] => 0;

// In other types
const a1 = <K extends keyof Sizes>(): { value: Sizes[K] } => ({ value: 0.0 });
const a2 = <K extends keyof Sizes>(): { value: Sizes[K] } => ({ value: 0 });
const a3 = <K extends keyof Sizes>(): Sizes[K] | string => 0.0;
const a4 = <K extends keyof Sizes>(): Sizes[K][] => [0];
const a5 = <K extends keyof Sizes>(): [Sizes[K], string] => [0.0, "x"];
const a6 = <K extends keyof Sizes>(): { [name: string]: Sizes[K] } => ({ a: 0.0 });
const a7 = <K extends keyof Sizes>(f: () => double): (() => Sizes[K]) => f;
const a8 = <I extends 0 | 1>(): [double, string][I] => 0.0;
const a9 = <K extends string>(): Entries[K] => 0.0;
const a10 = <K extends string>(): Entries[K] => undefined;
const a11 = <K extends keyof Shapes>(): Shapes[K]["width"] => 0.0;
const a12 = <K extends keyof Shapes>(): Shapes[K] => ({ width: 0.0 });
const a13 = <I extends 0 | 1>(): [double, double][I] => 0.0;

// In other places
const b1 = <K extends keyof Sizes>(f: (size: Sizes[K]) => string): string => f(0.0);
const b2 = <K extends keyof Sizes>(key: K): string => { const size: Sizes[K] = 1.0; return `${size}`; };
const b3 = <K extends keyof Sizes>(key: K): Sizes[K] => match(sizes[key], (n: double) => n);
const b4 = <K extends keyof Sizes>(saved: { [P in K]?: Sizes[P] }, key: K): Sizes[K] => saved[key] ?? 1.0;
const inner = <L extends keyof Sizes>(size: Sizes[L]): Sizes[L] => size;
const b5 = <K extends keyof Sizes>(): Sizes[K] => inner<K>(0.0);
const b6 = <K extends keyof Sizes>(): Sizes[K] => inner<"small">(0.0);

// A value that doesn't fit the properties
const c1 = <K extends keyof Sizes>(): Sizes[K] => "x";

// Other types without a value for `never`
const d1 = <T>(): T => 1;
const d2 = <T extends string>(): `x${T}` => "xa";
const d3 = <T extends { a: 1 }>(): T["a"] => 1;
const d4 = <T>(): [T] => [1];
const d5 = <K extends "a">(): { [P in K]: double } => ({ a: 1.0 });
const d6 = <T>(): Unmatched<T, null> => 1;
const d7 = <K extends "a" | "b">(): { kind: K } => ({ kind: "a" });
const d8 = <T>(): T extends string ? 1 : 2 => 1;


//// [staticNeverKeysErrors.js]
// `K` can be `never`, and then `Sizes[K]` has no values. So no new value converts to it, also if every property is a `double`.
const sizes = { small: 1, large: 2 };
const zero = (keys) => 0.0;
const nothing = zero([]);
const alsoNothing = zero([]);
// Whole numbers would have to be converted.
const whole = (key) => 0n;
const parameter = (key, n) => n;
const exact = (key) => 1n;
const mixed = (key) => 0n;
// In other types
const a1 = () => ({ value: 0.0 });
const a2 = () => ({ value: 0n });
const a3 = () => 0.0;
const a4 = () => [0n];
const a5 = () => [0.0, "x"];
const a6 = () => ({ a: 0.0 });
const a7 = (f) => f;
const a8 = () => 0.0;
const a9 = () => 0.0;
const a10 = () => undefined;
const a11 = () => 0.0;
const a12 = () => ({ width: 0.0 });
const a13 = () => 0.0;
// In other places
const b1 = (f) => f(0.0);
const b2 = (key) => { const size = 1.0; return `${size}`; };
const b3 = (key) => (v_1 => ((n) => n)(v_1))(sizes[key]);
const b4 = () => { };
const inner = (size) => size;
const b5 = () => inner(0.0);
const b6 = () => inner(0.0);
// A value that doesn't fit the properties
const c1 = () => "x";
// Other types without a value for `never`
const d1 = () => 1n;
const d2 = () => "xa";
const d3 = () => 1n;
const d4 = () => [1n];
const d5 = () => { };
const d6 = () => 1n;
const d7 = () => ({ kind: "a" });
const d8 = () => 1n;
export {};

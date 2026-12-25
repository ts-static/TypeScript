// An argument after a spread has to convert to every parameter that it can reach, in the same way.
const greet = (name?: string, age?: bigint): string | undefined => name;
const names: [string?] = [];
const ages: [bigint?] = [1];
const strings: string[] = [];
const bigints: bigint[] = [];
const a1 = greet(...names, ...ages);
const a2 = greet(...names, 1);
const a3 = greet(...strings);
const a4 = greet(...strings, 1);

class Person {
    name: string | undefined;
    constructor(name?: string, age?: bigint) { this.name = name; }
}
const b1 = new Person(...names, 1);
const b2 = new Person(...names, ...ages);

// Rest parameters
const rest = (first?: string, ...others: bigint[]): string | undefined => first;
const c1 = rest(...names, 1);
const c2 = rest(...names, ...bigints);
const all = <T extends (string | bigint | undefined)[]>(...values: T): T => values;
const c3: [string?, bigint?] = all(...names, ...ages);
const c4: string | undefined = all(...names, 1)[0];
const c5: [string | undefined] = all(...names);
const tuple = (...values: [string?, bigint?]): string | undefined => values[0];
const c6 = tuple(...names, ...ages);
const length = (...values: [string | undefined]): bigint => values.length;
const c7 = length(...names);

// A parameter can get no argument.
const both = (first: string | bigint | undefined, second: bigint): bigint => second;
const d1 = both(...names, 1);

// Generic code
const e1 = <X extends [string?]>(x: X) => greet(...x, 1);
const e2 = <X extends string[]>(x: X) => greet(...x);
const e3 = <X extends [string?], T extends bigint>(x: X, t: T) => greet(...x, t);
const e4 = <T>(a: [T?], t: string): T | undefined => ((first?: T, second?: string) => first)(...a, t);

// The conversions differ.
type Point = { x: bigint; y: bigint };
const p: Point = { x: 1, y: 2 };
const points: [Point?] = [];
const parts = (a?: { x: bigint }, b?: { y: bigint }): void => {};
parts(...points, p);
parts(...points, ...points);
const numbers = (a?: bigint, b?: double): void => {};
numbers(...ages, 1);
const f1 = <T extends Point>(t: T): void => parts(...points, t);
f1(p);
type F = () => string;
type G = () => bigint;
const orders = (a?: F | G, b?: G | F): void => {};
const functions: [F?] = [];
orders(...functions, () => 1);
type HasF = { f: (a?: { x: bigint }, b?: { x: bigint }) => void };
const f2 = <T extends HasF>(t: T): void => t.f(...points, p);

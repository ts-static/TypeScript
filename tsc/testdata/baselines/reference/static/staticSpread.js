//// [tests/cases/static/staticSpread.ts] ////

//// [staticSpread.ts]
type Point = { x: double; y?: string };

// Records.
const p: Point = { x: 1.5 };
const copy: Point = { ...p, y: "a" };
const maybe = (v: Point | undefined): Point => ({ x: 0.0, ...v });
const either = (v: { a: double } | { b: string }) => ({ ...v, c: true });
const nested = { ...{ xs: [1.5, 2.5] } };
const dictionary: { [name: string]: double } = { ...{ a: 1.5 }, b: 2.5 };
console.log(copy, maybe(undefined), maybe(p), either({ a: 1.5 }), either({ b: "b" }), nested.xs.length, dictionary);

// Arrays and tuples into an array.
const xs: double[] = [1.5];
const pair: readonly [double, string] = [2.5, "a"];
const all = [...xs, ...pair, ...[true]];
console.log(all, all.length, [...xs].length);


//// [staticSpread.js]
"use strict";
// Records.
const p = { x: 1.5 };
const copy = { ...p, y: "a" };
const maybe = (v) => ({ x: 0.0, ...v });
const either = (v) => ({ ...v, c: true });
const nested = { ...{ xs: [1.5, 2.5] } };
const dictionary = { ...{ a: 1.5 }, b: 2.5 };
console.log(copy, maybe(undefined), maybe(p), either({ a: 1.5 }), either({ b: "b" }), BigInt(nested.xs.length), dictionary);
// Arrays and tuples into an array.
const xs = [1.5];
const pair = [2.5, "a"];
const all = [...xs, ...pair, ...[true]];
console.log(all, BigInt(all.length), BigInt([...xs].length));

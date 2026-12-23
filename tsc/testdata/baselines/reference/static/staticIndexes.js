//// [tests/cases/static/staticIndexes.ts] ////

//// [staticIndexes.ts]
// Indexes and `length` are `bigint`, and plain numbers in the emitted code where possible.
const xs = ["a", "b", "c"];
const i: bigint = 1;
console.log(xs[0], xs[i], xs[i + 1], xs[xs.length - 1], xs[(xs.length) - (1 + 1)]);
console.log(xs[-1], xs[-i], xs[3], xs[9007199254740993], xs.length, xs.length === 3, xs["length"]);
const get = (values: string[], index: bigint): string | undefined => values[index];
console.log(get(xs, 2), get(xs, -1), get(xs, 9007199254740992 * 4096));

const text = "text";
console.log(text[0], text[text.length - 1], text[-1], text.length);

// A literal index gives the element type of a tuple.
const pair: [string, boolean] = ["a", true];
const first: string = pair[0];
const one = 1;
const second: boolean = pair[one];
const two: 2 = pair.length;
const asDouble: double = pair.length;
console.log(first, second, two, asDouble);
type First = (typeof pair)[0];
type Element = (typeof xs)[bigint];
const typed: [First, Element] = ["a", "b"];
console.log(typed);

const optional = (values?: string[]): bigint | undefined => values?.length;
const optionalElement = (values?: string[]): string | undefined => values?.[0];
console.log(optional(xs), optional(), optionalElement(xs), optionalElement());
const sizes = (v: string | string[]): bigint => v.length;
console.log(sizes("four"), sizes(xs));
const generic = <T extends string[]>(v: T, index: bigint): [bigint, string | undefined, string | undefined] => [v.length, v[0], v[index]];
console.log(generic(xs, 1));

// The length of a tuple tells the members of a union apart.
const byLength = (v: [string] | [string, bigint]): string => v.length === 2 ? `${v[0]} ${v[1]}` : v[0];
console.log(byLength(["a"]), byLength(["b", 5]));

// The elements are converted after the access.
const points: { x: double; y: double }[] = [{ x: 1, y: 2 }];
const point: { x: double } | undefined = points[points.length - 1];
console.log(point);

// Dictionaries with `double` keys.
const byDouble: { [key: double]: string } = { "1.5": "a", "2": "b" };
console.log(byDouble[1.5], byDouble[2]);

// An own property called `length` is an ordinary one.
const own = { length: 5 };
console.log(own.length);


//// [staticIndexes.js]
"use strict";
// Indexes and `length` are `bigint`, and plain numbers in the emitted code where possible.
const xs = ["a", "b", "c"];
const i = 1n;
console.log(xs[0], xs[Number(i)], xs[Number(i + 1n)], xs[xs.length - 1], xs[(xs.length) - (1 + 1)]);
console.log(xs[-1], xs[Number(-i)], xs[3], xs[9007199254740993], BigInt(xs.length), BigInt(xs.length) === 3n, BigInt(xs["length"]));
const get = (values, index) => values[Number(index)];
console.log(get(xs, 2n), get(xs, -1n), get(xs, 9007199254740992n * 4096n));
const text = "text";
console.log(text[0], text[text.length - 1], text[-1], BigInt(text.length));
// A literal index gives the element type of a tuple.
const pair = ["a", true];
const first = pair[0];
const one = 1n;
const second = pair[Number(one)];
const two = BigInt(pair.length);
const asDouble = pair.length;
console.log(first, second, two, asDouble);
const typed = ["a", "b"];
console.log(typed);
const optional = (values) => __convert_ca5a0994_1(values?.length);
const optionalElement = (values) => values?.[0];
console.log(optional(xs), optional(), optionalElement(xs), optionalElement());
const sizes = (v) => BigInt(v.length);
console.log(sizes("four"), sizes(xs));
const generic = (v, index) => [BigInt(v.length), v[0], v[Number(index)]];
console.log(generic(xs, 1n));
// The length of a tuple tells the members of a union apart.
const byLength = (v) => BigInt(v.length) === 2n ? `${v[0]} ${v[1]}` : v[0];
console.log(byLength(["a"]), byLength(["b", 5n]));
// The elements are converted after the access.
const points = [{ x: 1, y: 2 }];
const point = __convert_ca5a0994_2(points[points.length - 1]);
console.log(point);
// Dictionaries with `double` keys.
const byDouble = { "1.5": "a", "2": "b" };
console.log(byDouble[1.5], byDouble[2]);
// An own property called `length` is an ordinary one.
const own = { length: 5n };
console.log(own.length);
function __convert_ca5a0994_1(v) {
    return v === void 0 ? v : BigInt(v);
}
function __convert_ca5a0994_2(v) {
    return typeof v === "object" ? __convert_ca5a0994_3(v) : v;
}
function __convert_ca5a0994_3(v) {
    return { x: v.x };
}

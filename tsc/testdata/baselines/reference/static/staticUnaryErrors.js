//// [tests/cases/static/staticUnaryErrors.ts] ////

//// [staticUnaryErrors.ts]
// `+` and `-` before a value accept only numbers. JavaScript would turn everything else into a number, which is usually `NaN`.
type R = { a: double };
const plus = (s: string, b: boolean, r: R, e: Error, xs: double[], f: () => double, d: decimal, n: bigint) => [+s, +b, +r, +e, +xs, +f, +d, +n];
const minus = (s: string, b: boolean, r: R, e: Error, xs: double[], f: () => double, d: decimal) => [-s, -b, -r, -e, -xs, -f, -d];
const missing = (u: undefined, n: null, v: double | undefined, w: bigint | null) => [+u, -u, +n, -n, +v, -v, -w];
const literals = [+"1", -"1", +true, -false, +{}, -[], +undefined, -null, +1];
const generic = <T, S extends string, B extends bigint>(t: T, s: S, b: B) => [+t, -t, +s, -s, +b];

// The type of the result says `bigint`, but JavaScript would give `NaN` for a text.
const union = (v: string | bigint): bigint => -v;

// Numbers
const fine = <T extends double>(v: double, n: bigint, w: double | bigint, t: T): (double | bigint)[] => [+v, -v, -n, -w, +t, -t, +1.5, -1.5, -1];


//// [staticUnaryErrors.js]
const plus = (s, b, r, e, xs, f, d, n) => [+s, +b, +r, +e, +xs, +f, +d, +n];
const minus = (s, b, r, e, xs, f, d) => [-s, -b, -r, -e, -xs, -f, -d];
const missing = (u, n, v, w) => [+u, -u, +n, -n, +v, -v, -w];
const literals = [+"1", -"1", +true, -false, +{}, -[], +undefined, -null, +1n];
const generic = (t, s, b) => [+t, -t, +s, -s, +b];
// The type of the result says `bigint`, but JavaScript would give `NaN` for a text.
const union = (v) => -v;
// Numbers
const fine = (v, n, w, t) => [+v, -v, -n, -w, +t, -t, +1.5, -1.5, -1];
export {};

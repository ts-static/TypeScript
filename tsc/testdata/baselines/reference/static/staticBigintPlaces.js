//// [tests/cases/static/staticBigintPlaces.ts] ////

//// [staticBigintPlaces.ts]
// The places where a `bigint` literal meets an expected `double`.
const n = 3;
const args = [1, 2] as const;
const xs: double[] = [1, 2];

const defaults = (x: double = 3, { y = 4 }: { y?: double } = {}): double[] => [x, y];
const { a, b = 3 }: { a: double; b?: double } = { a: 3 };
const shorthand: { n: double } = { n };
console.log(defaults(), defaults(1, { y: 2 }), a, b, shorthand);

const add = (x: double, y: double): double => x + y;
const rest = (...values: double[]): bigint => values.length;
console.log(add(...args), add(1, n), rest(1, 2, 3), rest(...args), [...xs, 3, ...args] satisfies double[]);

const call = (f: (x: double) => double): double => f(2);
console.log(call(x => 3), call(x => x * 2), call(x => x > 1 ? 1 : x));

const orThree = (v?: double): double => v ?? 3;
const nonZero = (v: double): double => v || 3;
const satisfied: double = 3 satisfies double;
console.log(orThree(), orThree(2), nonZero(0), satisfied, (3 satisfies double) * 1.5);

// The numbers in a value of a type parameter depend on the type argument.
const open = <T extends 1 | 2>(v: T): double => v;
const openRecord = <T extends { x: 1 | 2 }>(v: T): { x: double } => v;
const openOperand = <T extends 1 | 2>(v: T): double => v * 1.5;
console.log(open(2), openRecord({ x: 1 }), openOperand(2));

// A `bigint` and a `double` can be told apart.
const kind = (v: double | bigint): string => match(v, (b: bigint) => `bigint ${b}`, d => `double ${d}`);
const whole: bigint = 5;
console.log(kind(whole), kind(1.5), match(3, b => b));

// The rest element of a tuple differs, although both have the same index signature.
const tail = (v: [bigint, double, ...2[]]): [bigint, double, ...double[]] => v;
console.log(tail([1, 1.5, 2, 2]));


//// [staticBigintPlaces.js]
"use strict";
// The places where a `bigint` literal meets an expected `double`.
const n = 3n;
const args = [1n, 2n];
const xs = [1, 2];
const defaults = (x = 3, { y = 4 } = {}) => [x, y];
const { a, b = 3 } = { a: 3 };
const shorthand = __convert_9dba3041_1({ n });
console.log(defaults(), defaults(1, { y: 2 }), a, b, shorthand);
const add = (x, y) => x + y;
const rest = (...values) => BigInt(values.length);
console.log(add(...__convert_9dba3041_2(args)), add(1, Number(n)), rest(1, 2, 3), rest(...__convert_9dba3041_2(args)), [...xs, 3, ...__convert_9dba3041_3(args)]);
const call = (f) => f(2);
console.log(call(__convert_9dba3041_4(x => 3n)), call(x => x * 2), call(__convert_9dba3041_5(x => x > 1n ? 1n : x)));
const orThree = (v) => v ?? 3;
const nonZero = (v) => v || 3;
const satisfied = 3;
console.log(orThree(), orThree(2), nonZero(0), satisfied, 3 * 1.5);
// The numbers in a value of a type parameter depend on the type argument.
const open = (v) => Number(v);
const openRecord = (v) => __convert_9dba3041_6(v);
const openOperand = (v) => Number(v) * 1.5;
console.log(open(2n), openRecord({ x: 1n }), openOperand(2n));
// A `bigint` and a `double` can be told apart.
const kind = (v) => typeof v === "bigint" ? ((b) => `bigint ${b}`)(v) : (d => `double ${d}`)(v);
const whole = 5n;
console.log(kind(whole), kind(1.5), (v_1 => (b => b)(v_1))(3n));
// The rest element of a tuple differs, although both have the same index signature.
const tail = (v) => __convert_9dba3041_7(v);
console.log(tail([1n, 1.5, 2n, 2n]));
function __convert_9dba3041_1(v) {
    return { n: Number(v.n) };
}
function __convert_9dba3041_2(v) {
    return v.map((e, i) => i === 0 ? Number(e) : i === 1 ? Number(e) : e);
}
function __convert_9dba3041_3(v) {
    return v.map((e, i) => i === 0 ? Number(e) : i === 1 ? Number(e) : e);
}
function __convert_9dba3041_4(f) {
    return a1 => Number(f(a1));
}
function __convert_9dba3041_5(f) {
    return a1 => Number(f(a1));
}
function __convert_9dba3041_6(v) {
    return { x: Number(v.x) };
}
function __convert_9dba3041_7(v) {
    return v.map((e, i) => i === 0 ? e : i === 1 ? e : Number(e));
}

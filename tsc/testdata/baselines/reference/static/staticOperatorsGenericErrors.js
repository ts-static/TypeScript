//// [tests/cases/static/staticOperatorsGenericErrors.ts] ////

//// [staticOperatorsGenericErrors.ts]
// An operator on a type parameter has the same errors as on a value of its constraint.

// The result can be a `bigint`.
const a1 = <T extends double | bigint>(a: T): double => -a;
const a2 = <T extends bigint>(a: T): double => -a;
const a3 = <T extends { n: bigint }, K extends "n">(a: T, k: K): double => -a[k];
const a4 = <T extends 3>(a: T, b: T): double => a + b;

// A `double` and a `bigint` don't mix.
const b1 = <T extends double | bigint>(a: T, b: T) => [a + b, a - b, a * b, a / b, a % b, a ** b];
const b2 = <T extends double | bigint>(a: T) => [a + 1, a * 1.5, a / 2];
const b3 = <T extends double, U extends bigint>(a: T, b: U) => [a + b, a * b, b / b, b / 2];
const b4 = <T extends 3, U extends double>(a: T, b: U): bigint => a * b;

// Without a constraint, a value can be anything, such as a `decimal`.
const c1 = <T>(a: T, b: T) => [-a, a + b, a * b, a < b, a >= b];
const c2 = <T extends Data>(a: T, b: T) => [-a, a + b, a * b, a < b, a >= b];
const c3 = <T>(a: T | double) => [-a, a * a, a < a];
const c4 = <T>(a: T) => match(a, (_: undefined | null) => 1.0, rest => -rest);
const c5 = <T>(a: T | undefined) => a === undefined ? 1.0 : -a;

// Only a `bigint` has bits.
const d1 = <T extends double>(a: T, b: T) => [~a, a & b, a | b, a ^ b, a << b, a >> b, a >>> b];
const d2 = <T extends double | bigint>(a: T, b: T) => [~a, a & b, a | b, a ^ b, a << b, a >> b, a >>> b];
const d3 = <T extends 1 | 1.5>(a: T, b: T) => [~a, a & b, a | b, a ^ b, a << b, a >> b, a >>> b];
const d4 = <T>(a: T, b: T) => [~a, a & b, a >>> b];


//// [staticOperatorsGenericErrors.js]
// An operator on a type parameter has the same errors as on a value of its constraint.
// The result can be a `bigint`.
const a1 = (a) => -a;
const a2 = (a) => -a;
const a3 = (a, k) => -a[k];
const a4 = (a, b) => a + b;
// A `double` and a `bigint` don't mix.
const b1 = (a, b) => [a + b, a - b, a * b, a / b, a % b, a ** b];
const b2 = (a) => [a + 1n, a * 1.5, a / 2n];
const b3 = (a, b) => [a + b, a * b, b / b, b / 2n];
const b4 = (a, b) => Number(a) * b;
// Without a constraint, a value can be anything, such as a `decimal`.
const c1 = (a, b) => [-a, a + b, a * b, a < b, a >= b];
const c2 = (a, b) => [-a, a + b, a * b, a < b, a >= b];
const c3 = (a) => [-a, a * a, a < a];
const c4 = (a) => a === void 0 || a === null ? ((_) => 1.0)(a) : (rest => -rest)(a);
const c5 = (a) => a === undefined ? 1.0 : -a;
// Only a `bigint` has bits.
const d1 = (a, b) => [~a, a & b, a | b, a ^ b, a << b, a >> b, a >>> b];
const d2 = (a, b) => [~a, a & b, a | b, a ^ b, a << b, a >> b, a >>> b];
const d3 = (a, b) => [~a, a & b, a | b, a ^ b, a << b, a >> b, a >>> b];
const d4 = (a, b) => [~a, a & b, a >>> b];
export {};

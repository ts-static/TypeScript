// An operator on a type parameter gives the same type as on a value of its constraint.
const kind = (v: double | bigint): string => match(v, (n: bigint) => `bigint ${n}`, (d: double) => `double ${d}`);
const kinds = (vs: (double | bigint)[]): string => vs.map(kind).join(", ");

// `bigint`
const ofBigint = <T extends bigint>(a: T, b: T): bigint[] => [a + b, a - b, a * b, a % b, a ** b, -a, a + 1, 2 * a];
const bitsOfBigint = <T extends bigint>(a: T, b: T): bigint[] => [a & b, a | b, a ^ b, a << b, a >> b, ~a, a & 1];
console.log(ofBigint(7, 2), bitsOfBigint(6, 3), ofBigint<bigint>(-7, 2));

// `double`, also next to a literal
const ofDouble = <T extends double>(a: T, b: T): double[] => [a + b, a - b, a * b, a / b, a % b, a ** b, -a, +a];
const withLiteral = <T extends double>(a: T): double[] => [a + 1, 1 - a, a * 2, a / 2, a % 2, a ** 2];
console.log(ofDouble(7.5, 2.0), withLiteral(1.5));

// Literals
const ofThree = <T extends 3>(a: T, b: T): bigint[] => [a + b, a - b, a * b, a % b, a ** b, -a, ~a, a & b];
const quotient = <T extends 3 | 4>(a: T, b: T): double[] => [a / b, a / 2, a * 1.5, 1.5 + a];
const ofHalf = <T extends 0.5 | 1.5>(a: T): double[] => [a + a, a * 2, -a];
console.log(ofThree(3, 3), quotient(3, 4), ofHalf(0.5));

// A union can be negated, and its literals become a `double` if one of them is.
const negated = <T extends double | bigint>(a: T): double | bigint => -a;
const mixed = <T extends 1 | 2.5>(a: T): double[] => [a + a, a - 1, a * a, a / 2, a * 2.0];
const negatedLiteral = <T extends 1 | 2.5>(a: T): double | bigint => -a;
console.log(kinds([negated<bigint>(1), negated(1.5), negated<double | bigint>(2)]));
console.log(kinds(mixed(1)), "|", kinds(mixed(2.5)), "|", kinds([negatedLiteral(1), negatedLiteral(2.5)]));

// Each member can be used after a `match`.
const twice = <T extends double | bigint>(a: T): double | bigint => match(a, (n: bigint) => n * 2, (d: double) => d * 2.0);
console.log(kinds([twice<bigint>(3), twice(1.5)]));

// Texts, comparisons and types that contain the parameter
const text = <T extends string>(a: T, n: bigint): string => a + a + n + "!";
const less = <T extends double | bigint, U extends bigint>(a: T, b: U): boolean => a < b && !(a >= b);
const lessText = <T extends "a", U extends "b">(a: T, b: U): boolean => a < b;
const property = <T extends { n: bigint; d: double }>(v: T): [bigint, double] => [-v["n"] * 2, -v.d * 2];
const byKey = <T extends { n: bigint; m: bigint }, K extends "n" | "m">(v: T, k: K): bigint => v[k] + ~v[k];
const defined = <T extends bigint>(a: T | undefined): bigint => a === undefined ? 0 : -a;
console.log(text("a", 1), less<bigint, bigint>(1, 2), less(2.5, 2), lessText("a", "b"));
console.log(property({ n: 1, d: 1.5 }), byKey({ n: 4, m: 5 }, "m"), defined(undefined), defined(3));

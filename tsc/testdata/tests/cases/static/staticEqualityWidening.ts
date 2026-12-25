// @static: true
// @module: esnext

// A literal type widens as in an assignment. Other values of different number types are different.

// @filename: one.ts
const isOneOr = <T extends Data>(v: T | 1, w: T): boolean => v === w;
export const isOne = <T extends Data>(w: T): boolean => isOneOr(1, w);
export const areOnes = <T extends Data>(v: { x: T | 1 }[], w: { x: T }[]): boolean => v === w;

// @filename: main.ts
import { areOnes, isOne } from "./one.js";

const one: bigint = 1;
const two: bigint = 2;
const three = 3;
const number = (n: double | bigint): double | bigint => n;
console.log("constant", number(3.0) === three, number(3) === three, number(3.0) === 3);

// Generic functions act as if they were written for each type argument.
console.log("generic", isOne(1.0), isOne(2.0), isOne(one), isOne("1"), isOne<decimal>(1), isOne<double | bigint>(one), isOne<double | bigint>(1.0));
console.log("part", areOnes<double>([{ x: 1 }], [{ x: 1.0 }]), areOnes<bigint>([{ x: 1 }], [{ x: one }]), areOnes<string>([{ x: 1 }], [{ x: "1" }]));

// In `w`, only a `double` comes from a literal.
const isPrice = (v: { x: decimal }, w: { x: 1.5 | bigint }): boolean => v === w;
console.log("literal and bigint", isPrice({ x: 1.5 }, { x: 1.5 }), isPrice({ x: 2 }, { x: two }));
const mixed = (v: 1 | decimal | string, w: 1 | 1.0 | boolean): boolean => v === w;
const several = (v: 2 | decimal | double, w: double): boolean => v === w;
console.log("both sides", mixed(1, 1.0), mixed("1", 1), several(2, 2.0));

// Recursive types
type Ones = { n: 1; next?: Ones } | { m: double; next?: Ones };
type Doubles = { n: double; next?: Doubles };
const areDoubles = (v: Ones, w: Doubles): boolean => v === w;
console.log("recursive", areDoubles({ n: 1, next: { n: 1 } }, { n: 1.0, next: { n: 1.0 } }), areDoubles({ n: 1, next: { n: 1 } }, { n: 1.0, next: { n: 2.0 } }), areDoubles({ n: 1 }, { n: 1.0, next: { n: 1.0 } }));

// `kind` tells the members apart, so `x` is a literal in only one of them.
type Left = { kind: "a"; x: 1 } | { kind: "b"; x: bigint };
type Right = { kind: "a"; x: double } | { kind: "b"; x: double | bigint };
const sameKind = (v: Left, w: Right): boolean => v === w;
console.log("kind", sameKind({ kind: "a", x: 1 }, { kind: "a", x: 1.0 }), sameKind({ kind: "a", x: 1 }, { kind: "a", x: 2.0 }), sameKind({ kind: "b", x: one }, { kind: "b", x: 1.0 }), sameKind({ kind: "b", x: one }, { kind: "b", x: one }));

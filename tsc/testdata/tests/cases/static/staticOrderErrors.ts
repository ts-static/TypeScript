// @static: true

// A `decimal` never becomes another number by itself, and no other number becomes a `decimal`, except for a literal.
const a1 = (a: decimal, b: double): boolean => a < b;
const a2 = (a: bigint, b: decimal): boolean => a > b;
const a3 = (a: decimal, b: double | 3): boolean => a <= b;
const a4 = (a: decimal | double, b: decimal): boolean => a >= b;
const a5 = (a: decimal | bigint, b: decimal | bigint): boolean => a < b;
const a6 = (a: decimal, b: string): boolean => a < b;
const a7 = (a: decimal): boolean => a < "1";
const a8 = <T extends decimal, U extends double>(a: T, b: U): boolean => a < b;
const a9 = (a: decimal | undefined): boolean => a < 1;

// Values that are neither numbers nor texts have no order.
class Meter {
    constructor(public length: double) {}
}
type Point = { x: bigint };
const b1 = (a: Point, b: Point): boolean => a < b;
const b2 = (a: double[], b: double[]): boolean => a > b;
const b3 = (a: [double], b: [double]): boolean => a <= b;
const b4 = (a: { [key: string]: double }, b: { [key: string]: double }): boolean => a >= b;
const b5 = (a: boolean, b: boolean): boolean => a < b;
const b6 = (a: Error, b: Error): boolean => a < b;
const b7 = (a: () => double, b: () => double): boolean => a < b;
const b8 = (a: Meter, b: Meter): boolean => a < b;
const b9 = (a: { price: decimal }, b: { price: decimal }): boolean => a < b;
const b10 = (): boolean => true < false;
const b11 = (a: {}, b: {}): boolean => a < b;
const b12 = (a: null, b: undefined): boolean => a < b;

// Both operands must be numbers, or both texts.
const c1 = (a: string, b: double): boolean => a < b;
const c2 = (a: string | double, b: string | double): boolean => a < b;
const c3 = (a: string | bigint, b: string): boolean => a > b;
const c4 = (a: Point | double, b: double): boolean => a < b;
const c5 = (a: boolean | double, b: double): boolean => a < b;
const c6 = (a: double | undefined, b: double): boolean => a < b;
const c7 = (a: "a" | 1): boolean => a < a;
const c8 = (a: Point | double[], b: Point | double[]): boolean => a < b;

// The constraint decides for a type parameter.
const d1 = <T extends string | double>(a: T, b: T): boolean => a < b;
const d2 = <T extends Point>(a: T, b: T): boolean => a < b;
const d3 = <T extends boolean>(a: T, b: T): boolean => a < b;
const d4 = <T extends decimal | double>(a: T, b: T): boolean => a < b;
const d5 = <T>(a: T, b: T): boolean => a < b;
const d6 = <T extends Data>(a: T, b: T): boolean => a < b;
const d7 = <T>(a: T | double, b: double): boolean => a < b;
const d8 = <T>(a: T[], b: T[]): boolean => a < b;
const d9 = <T extends string, U extends double>(a: T, b: U): boolean => a < b;
const d10 = <T extends { x: string | double }, K extends "x">(a: T, k: K): boolean => a[k] < a.x;

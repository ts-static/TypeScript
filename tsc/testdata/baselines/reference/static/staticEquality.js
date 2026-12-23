//// [tests/cases/static/staticEquality.ts] ////

//// [staticEquality.ts]
type Point = { x: double };

// An object never equals a primitive.
const isMissing = (v: Point | undefined): boolean => v === undefined;
const getX = (v: Point | null | undefined): double => v === undefined || null === v ? 0.0 : v.x;
const isText = (v: Point | string, text: string): boolean => v === text;
const isAbsent = <T>(v: T | undefined): boolean => v === undefined;
const call = (f: (() => string) | undefined): string => f === undefined ? "none" : f();
console.log(isMissing(undefined), isMissing({ x: 1.0 }), getX(null), getX({ x: 2.0 }), isText("a", "a"), isText({ x: 1.0 }, "a"));
console.log(isAbsent<string>(undefined), call(undefined), call(() => "called"));

// Primitives are compared by value.
const same = <T extends string>(v: T, w: T): boolean => v === w;
const sameKey = <T>(v: keyof T, w: keyof T): boolean => v === w;
const sameNumber = <T extends double | bigint>(v: T, w: T): boolean => v === w;
const either = (v: double | bigint, w: double | bigint): boolean => v === w;
const isThree = (v: double | bigint, three: double, whole: bigint): boolean[] => [v === 3.0, v === three, v === whole];
console.log(same("a", "a"), sameKey<Point>("x", "x"), sameNumber(1.5, 1.5), either(3, 3), isThree(3.0, 3, 3));

// Discriminants still narrow.
type Shape = { k: 1; a: string } | { k: 2.5; b: string } | { k: "c"; c: string };
const read = (v: Shape): string => v.k === 1 ? v.a : v.k === 2.5 ? v.b : v.c;
const isOne = (v: 1 | 2.5): boolean => v === 1;
console.log(read({ k: 1, a: "a" }), read({ k: 2.5, b: "b" }), read({ k: "c", c: "c" }), isOne(1), isOne(2.5));


//// [staticEquality.js]
"use strict";
// An object never equals a primitive.
const isMissing = (v) => v === undefined;
const getX = (v) => v === undefined || null === v ? 0.0 : v.x;
const isText = (v, text) => v === text;
const isAbsent = (v) => v === undefined;
const call = (f) => f === undefined ? "none" : f();
console.log(isMissing(undefined), isMissing({ x: 1.0 }), getX(null), getX({ x: 2.0 }), isText("a", "a"), isText({ x: 1.0 }, "a"));
console.log(isAbsent(undefined), call(undefined), call(() => "called"));
// Primitives are compared by value.
const same = (v, w) => v === w;
const sameKey = (v, w) => v === w;
const sameNumber = (v, w) => v === w;
const either = (v, w) => v === w;
const isThree = (v, three, whole) => [v === 3.0, v === three, v === whole];
console.log(same("a", "a"), sameKey("x", "x"), sameNumber(1.5, 1.5), either(3, 3), isThree(3.0, 3, 3n));
const read = (v) => v.k === 1n ? v.a : v.k === 2.5 ? v.b : v.c;
const isOne = (v) => v === 1n;
console.log(read({ k: 1n, a: "a" }), read({ k: 2.5, b: "b" }), read({ k: "c", c: "c" }), isOne(1n), isOne(2.5));

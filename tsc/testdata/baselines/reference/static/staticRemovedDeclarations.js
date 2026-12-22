//// [tests/cases/static/staticRemovedDeclarations.ts] ////

//// [declarations.ts]
export class Point { x = 1; }
const anonymous = class {};
abstract class Shape {}
enum Color { Red }
const enum Size { Small }
namespace Tools { export const a = 1; }
module Old.Nested { export const a = 1; }

// An overload can promise a result that the implementation doesn't return.
function wrong(x: string): string;
function wrong(x: number): number;
function wrong(x: string | number): string | number { return typeof x === "string" ? 1 : "s"; }

interface Methods {
    f(x: string): string;
    f(x: number): number;
}
interface Calls {
    (x: string): string;
    (x: number): number;
}
type Literal = { (x: string): string; (x: number): number };
interface One { (x: string): string; }
interface Merged { f(x: string): string; }
interface Merged { f(x: number): number; }
interface Inherited extends One { (x: number): number; }
type ToString = (x: string) => string;
type ToNumber = (x: number) => number;
type Both = ToString & ToNumber;
type Combine<A, B> = A & B;
const both = (f: Combine<ToString, ToNumber>) => f("s");

// A getter can return a different value on each read.
const counter = {
    get value() { return 1; },
    set value(v: number) {},
};
interface Getter {
    get value(): number;
    set value(v: number);
}

// `declare` claims a type or value without proof.
declare const claimed: number;
declare function claimedFunction(): string;
export declare const exported: string;
declare type Alias = string;
declare interface Claimed {}
declare class ClaimedClass {}
declare module "other" { export const a: number; }
declare global { interface String { foo: number; } }

// These are not overloads, and merging interfaces is fine.
interface Whole { a: number; }
interface Whole { b: string; f: (x: string) => string; }
interface Part extends Whole { c: number; }
type Objects = { a: number } & { b: string };


//// [declarations.js]
export class Point {
    x = 1;
}
const anonymous = class {
};
class Shape {
}
var Color;
(function (Color) {
    Color[Color["Red"] = 0] = "Red";
})(Color || (Color = {}));
var Tools;
(function (Tools) {
    Tools.a = 1;
})(Tools || (Tools = {}));
var Old;
(function (Old) {
    var Nested;
    (function (Nested) {
        Nested.a = 1;
    })(Nested = Old.Nested || (Old.Nested = {}));
})(Old || (Old = {}));
function wrong(x) { return typeof x === "string" ? 1 : "s"; }
const both = (f) => f("s");
// A getter can return a different value on each read.
const counter = {
    get value() { return 1; },
    set value(v) { },
};

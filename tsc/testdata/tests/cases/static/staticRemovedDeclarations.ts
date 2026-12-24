// Declarations that ts-static doesn't have.

// @filename: declarations.ts
export class Point { x = 1; }
const anonymous = class {};
abstract class Shape {}
enum Color { Red }
const enum Size { Small }
namespace Tools { export const a = 1; }
module Old.Nested { export const a = 1; }

// An overload can promise a result that the implementation doesn't return.
function wrong(x: string): string;
function wrong(x: double): double;
function wrong(x: string | double): string | double { return match(x, (s: string) => 1, d => "s"); }

type Methods = {
    f(x: string): string;
    f(x: double): double;
};
type Calls = {
    (x: string): string;
    (x: double): double;
};
type Literal = { (x: string): string; (x: double): double };
type One = { (x: string): string };
type Inherited = One & { (x: double): double };
type ToString = (x: string) => string;
type ToNumber = (x: double) => double;
type Both = ToString & ToNumber;
type Combine<A, B> = A & B;
const both = (f: Combine<ToString, ToNumber>) => f("s");

// A getter can return a different value on each read.
const counter = {
    get value() { return 1.0; },
    set value(v: double) {},
};
type Getter = {
    get value(): double;
    set value(v: double);
};

// `declare` claims a type or value without proof.
declare const claimed: double;
declare function claimedFunction(): string;
export declare const exported: string;
declare type Alias = string;
declare interface Claimed {}
declare class ClaimedClass {}
declare module "other" { export const a: double; }
declare global { interface String { foo: double; } }

// These are not overloads.
type Whole = { a: double; b: string; f: (x: string) => string };
type Part = Whole & { c: double };
type Objects = { a: double } & { b: string };

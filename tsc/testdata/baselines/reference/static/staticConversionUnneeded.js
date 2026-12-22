//// [tests/cases/static/staticConversionUnneeded.ts] ////

//// [staticConversionUnneeded.ts]
// Nothing is emitted when no property would be dropped.

interface Point {
    x: number;
    y?: number;
}

interface List {
    value: number;
    next: List | undefined;
}

interface SameList {
    value: number;
    next: SameList | undefined;
}

type Shape = { kind: "circle"; radius: number } | { kind: "square"; side: number };

const point: Point = { x: 1 };
const again: { x: number; y?: number; z?: string } = point;
const list: List = { value: 1, next: { value: 2, next: undefined } };
const same: SameList = list;
const shapes: Shape[] = [{ kind: "circle", radius: 1 }, { kind: "square", side: 2 }];
const maybe: Shape | undefined = shapes[0];
const animal: { name: string } | { name: string; bark: string } = { name: "Rex", bark: "woof" };
const none: string[] | number[] = [];

const identity = <T>(v: T): T => v;
const orElse = <T>(v: T | undefined, other: T): T => v ?? other;
const callback: (x: number, y: number) => void = (x: number) => undefined;
const total = (xs: number[], add: (a: number, b: number) => number): number => add(xs[0] ?? 0, xs[1] ?? 0);

callback(1, 2);
console.log(again, same, maybe, animal, none, identity(point), orElse(undefined, point), total([1, 2], (a, b) => a + b));


//// [staticConversionUnneeded.js]
"use strict";
// Nothing is emitted when no property would be dropped.
const point = { x: 1 };
const again = point;
const list = { value: 1, next: { value: 2, next: undefined } };
const same = list;
const shapes = [{ kind: "circle", radius: 1 }, { kind: "square", side: 2 }];
const maybe = shapes[0];
const animal = { name: "Rex", bark: "woof" };
const none = [];
const identity = (v) => v;
const orElse = (v, other) => v ?? other;
const callback = (x) => undefined;
const total = (xs, add) => add(xs[0] ?? 0, xs[1] ?? 0);
callback(1, 2);
console.log(again, same, maybe, animal, none, identity(point), orElse(undefined, point), total([1, 2], (a, b) => a + b));

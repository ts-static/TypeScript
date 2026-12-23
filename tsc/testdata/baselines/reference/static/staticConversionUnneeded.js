//// [tests/cases/static/staticConversionUnneeded.ts] ////

//// [staticConversionUnneeded.ts]
// Nothing is emitted when no property would be dropped.

interface Point {
    x: double;
    y?: double;
}

interface List {
    value: double;
    next: List | undefined;
}

interface SameList {
    value: double;
    next: SameList | undefined;
}

type Shape = { kind: "circle"; radius: double } | { kind: "square"; side: double };

const point: Point = { x: 1.0 };
const again: { x: double; y?: double; z?: string } = point;
const list: List = { value: 1.0, next: { value: 2.0, next: undefined } };
const same: SameList = list;
const shapes: Shape[] = [{ kind: "circle", radius: 1.0 }, { kind: "square", side: 2.0 }];
const maybe: Shape | undefined = shapes[0];
const animal: { name: string; bark: string } | { name: string } = { name: "Rex", bark: "woof" };
const none: string[] | double[] = [];

const identity = <T>(v: T): T => v;
const orElse = <T>(v: T | undefined, other: T): T => v ?? other;
const callback: (x: double, y: double) => void = (x: double) => undefined;
const total = (xs: double[], add: (a: double, b: double) => double): double => add(xs[0] ?? 0.0, xs[1] ?? 0.0);

callback(1.0, 2.0);
console.log(again, same, maybe, animal, none, identity(point), orElse(undefined, point), total([1.0, 2.0], (a, b) => a + b));


//// [staticConversionUnneeded.js]
"use strict";
// Nothing is emitted when no property would be dropped.
const point = { x: 1.0 };
const again = point;
const list = { value: 1.0, next: { value: 2.0, next: undefined } };
const same = list;
const shapes = [{ kind: "circle", radius: 1.0 }, { kind: "square", side: 2.0 }];
const maybe = shapes[0];
const animal = { name: "Rex", bark: "woof" };
const none = [];
const identity = (v) => v;
const orElse = (v, other) => v ?? other;
const callback = (x) => undefined;
const total = (xs, add) => add(xs[0] ?? 0.0, xs[1] ?? 0.0);
callback(1.0, 2.0);
console.log(again, same, maybe, animal, none, identity(point), orElse(undefined, point), total([1.0, 2.0], (a, b) => a + b));

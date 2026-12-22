//// [tests/cases/static/staticThis.ts] ////

//// [staticThis.ts]
// A conversion can remove the properties that `this` refers to, so ts-static has no `this`.

const counter = {
    n: 1,
    get() { return this.n; },
    byName() { return counter.n; },
};
const g: { get: () => number } = counter;
function f(this: { n: number }) { return this.n; }
const arrow = () => this;


//// [staticThis.js]
"use strict";
// A conversion can remove the properties that `this` refers to, so ts-static has no `this`.
const counter = {
    n: 1,
    get() { return this.n; },
    byName() { return counter.n; },
};
const g = __convert_cc923f70_1(counter);
function f() { return this.n; }
const arrow = () => this;
function __convert_cc923f70_1(v) {
    return { get: v.get };
}

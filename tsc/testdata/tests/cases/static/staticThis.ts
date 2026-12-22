// A conversion can remove the properties that `this` refers to, so ts-static has no `this`.

const counter = {
    n: 1,
    get() { return this.n; },
    byName() { return counter.n; },
};
const g: { get: () => number } = counter;
function f(this: { n: number }) { return this.n; }
const arrow = () => this;

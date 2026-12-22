// A conversion can remove the properties that `this` refers to, so ts-static has no `this`.

const counter = {
    n: 1.0,
    get() { return this.n; },
    byName() { return counter.n; },
};
const g: { get: () => double } = counter;
function f(this: { n: double }) { return this.n; }
const arrow = () => this;

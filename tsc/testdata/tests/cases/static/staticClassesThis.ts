// While a value is being created, `this` can only be used as `this.field`.

// @module: esnext
// @target: es2021,esnext

export {};

const len = (v: Uses) => v.b;
const run = <T>(f: () => T): T => f();

class Uses {
    b: string;
    constructor() {
        const early = this.b;
        this.size();
        const read = this.size;
        len(this);
        const self = this;
        const late = () => this.b;
        run(() => this.b);
        const { b } = this;
        const byKey = this["b"];
        const inHandler = match("a", s => this.b);
        const handler = function () { return this; };
        this.b = "b";
        // Also after all fields have a value
        len(this);
    }
    size(): string { return this.b; }
}

class Initializers {
    a = this.b;
    b: string = "b";
    c = this.b;
    d: string;
    e = this.d;
    f = this.size();
    g = len(this);
    h = () => this.b;
    i = this.last;
    constructor(public last: string) { this.d = "d"; }
    size(): bigint { return 1; }
}

class Parameters {
    a: string = "a";
    constructor(b: string = this.a) {}
}

class Elsewhere {
    a: string = "a";
    static s(): string { return this.a; }
    method(): string {
        const f = function () { return this.a; };
        function g() { return this.a; }
        const o = { a: "o", get() { return this.a; } };
        return this.a;
    }
    withThis(this: { a: string }): string { return this.a; }
}
console.log(this);

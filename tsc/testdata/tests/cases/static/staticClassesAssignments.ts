// The constructor assigns every field exactly once. Nothing else assigns one.

// @module: esnext

export {};

class Allowed {
    a: bigint;
    b: bigint;
    c?: bigint;
    constructor(v: bigint) {
        if (v === 1) {
            this.a = 1;
        } else if (v === 2) {
            this.a = 2;
            this.b = 3;
            return;
        } else {
            throw new Error("a");
        }
        this.b = 4;
        { this.c = 5; }
    }
}

class Twice {
    a: bigint;
    b: bigint = 1;
    c: bigint;
    d: bigint;
    e?: bigint;
    f?: bigint;
    constructor(public p: bigint, xs: bigint[]) {
        this.a = 1;
        this.a = 2;
        this.b = 2;
        this.p = 3;
        if (p === 1) {
            this.c = 1;
        }
        this.c = 2;
        this.d = 1;
        for (const x of xs) this.e = x;
        label: {
            if (p === 1) {
                this.f = 1;
                break label;
            }
        }
        this.f = 2;
    }
}

class Missing {
    a: bigint;
    b: bigint;
    constructor(v: bigint) {
        if (v === 1) return;
        this.a = 1;
    }
}

class Forms {
    a: bigint;
    b: bigint;
    c: bigint = 1;
    d: { x: bigint };
    e: { x: bigint };
    constructor(xs: bigint[], other: Forms) {
        this.a = this.b = 1;
        this.c += 1;
        this.c++;
        [this.c] = [1];
        ({ c: this.c } = { c: 1 });
        const v = (this.d = { x: 1 });
        this["e"] = { x: 1 };
        this.e = { x: 1 };
        this.e.x = 2;
        other.c = 2;
        this.f = () => 1;
        xs.map(x => { this.c = x; return x; });
    }
    f(): bigint {
        this.c = 2;
        return 1;
    }
}
const forms = (v: Forms) => { v.c = 2; };

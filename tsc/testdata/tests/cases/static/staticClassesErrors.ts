// The features of a class that ts-static doesn't have, and the places where it can't be declared.

// @module: esnext
// @target: esnext

export {};

class Base { x: bigint = 1; }
type HasX = { x: bigint };
class Extended extends Base {}
class Implemented implements HasX { x: bigint = 1; }
abstract class Abstract { abstract f(): void; }
class Protected {
    protected x: bigint = 1;
    constructor(protected y: bigint) {}
}
class Generic<T> { constructor(public v: T) {} }
class Accessors {
    get x(): bigint { return 1; }
    set x(v: bigint) {}
}
class AutoAccessor { accessor x: bigint = 1; }
class Static {
    static count: bigint = 0;
    static { console.log("runs"); }
}
class PrivateName {
    #text = "a";
    #show(): string { return "a"; }
}
class Computed {
    ["a" + "b"](): bigint { return 1; }
    ["c"]: bigint = 1;
    1: bigint = 1;
}
class Index { [key: string]: bigint; }
class Overloaded {
    constructor(x: string);
    constructor(x: bigint);
    constructor(x: string | bigint) {}
    f(x: string): string;
    f(x: bigint): bigint;
    f(x: string | bigint): string | bigint { return x; }
}
class OptionalMethod { f?(): void; }
class Asserted { x!: bigint; }
class Untyped {
    x;
    constructor() { this.x = 1; }
}
class Returned {
    constructor(v: Returned) { return v; }
}
class Inherited {
    toString: string = "a";
    valueOf?: bigint;
    __proto__(): bigint { return 1; }
    constructor(public hasOwnProperty: bigint) {}
}
class Overridden { override f(): void {} }
class Declared { declare x: bigint; }
const decorate = (v: Base): Base => v;
@decorate
class Decorated {}
class ReturnsThis {
    f(): this { return this; }
}
class Versions {
    // It would need several versions.
    isText<T>(v: T): boolean { return match(v, (_: { a: () => string }) => true, _ => false); }
}

const expression = class { x: bigint = 1; };
const nested = () => {
    class Inner { x: bigint = 1; }
    return 1;
};
{
    class InBlock {}
}

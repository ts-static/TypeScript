//// [tests/cases/static/staticBigint.ts] ////

//// [staticBigint.ts]
// A number without a decimal point or exponent is a `bigint`. Its literal type converts to `double`.
const n = 3;
const d: double = n;
const negative: double = -2;
const zero: double = -0;
const parentheses: double = (4);
console.log(n, d, negative, zero, parentheses, 0x10, 1_000, -5, 1.0, 1e3);

// Large values are exact.
const large = 9007199254740993;
const exact: double = 9007199254740992;
const same: 9007199254740993 = large;
console.log(large, exact, same, `${9007199254740993}`);

// Inside other values, a literal is a `double` from the start where possible.
const record: { x: double; y: { z: double }[] } = { x: 1, y: [{ z: 2 }, { z: 3.5 }] };
const tuple: [double, bigint, double?] = [1, 2, 3];
const list: double[] = [1, -2, 3.5, n];
const either = (b: boolean): double => b ? 1 : 2.5;
console.log(record, tuple, list, either(true), either(false));

// Otherwise the value is converted.
const literals = { x: 1, y: [1, 2] } as const;
const point: { x: double; y: double[] } = literals;
const make = (): 7 => 7;
const makeDouble: () => double = make;
const some = (v: 1 | 2 | "s" | undefined): double | string | undefined => v;
const byKey: { [key: string]: double } = literals.y[0] === 1 ? { a: 1, b: n } : {};
console.log(literals, point, makeDouble(), some(1), some("s"), some(undefined), byKey);

// In a union, a literal becomes the first member that it converts to.
const doubleFirst: double | bigint = 3;
const bigintFirst: bigint | double = 3;
const literalFirst = (v: 1 | 2): 2 | double => v;
const whole: bigint = 3;
const kept: double | bigint = whole;
const inRecord: { x: double } | { x: bigint } = { x: 3 };
const literalDouble: 1.0 | 2.0 = 1;
console.log(doubleFirst, bigintFirst, literalFirst(1), literalFirst(2), kept, inRecord, literalDouble);
console.log([1.5, 2]);

// Generic code uses a value as it is, so a type argument is a `double` where the constraint is one.
const half = <T extends double>(v: T): double => v / 2;
const doubleOrString = <T extends double | string>(v: T): T => v;
const isDouble = <T extends double | string>(v: T): boolean => match(v, (d: double) => true, rest => false);
const getX = <T extends { x: double }>(v: T): double => v.x * 1.5;
const identity = <T>(v: T): T => v;
const add = <T>(a: T, b: T): T[] => [a, b];
const identical: double = identity(3);
console.log(half(3), doubleOrString(3), isDouble(3), getX({ x: 3 }), getX(literals), identity(3), identical, add(1.5, 2));

// Operators convert literals next to a `double`, and division always computes with `double`.
const times = (x: double): double => x * 2 + 1 - n;
console.log(times(1.5), 1 / 2, n / 2, 7 - 3, 7 * n, 2 ** 3, 1 < 1.5, whole < 3.5, -n);
const compare = (x: double, m: 1 | 2): boolean[] => [x === 1, 1 === x, x !== 2, m === x, m === 1];
console.log(compare(1.0, 1), compare(2.0, 2));
const narrow = (v: { k: 1.0; a: string } | { k: 2.0; b: string } | { k: "s"; c: string }): string =>
    v.k === 1 ? v.a : v.k === 2 ? v.b : v.c;
console.log([narrow({ k: 1, a: "a" }), narrow({ k: 2, b: "b" }), narrow({ k: "s", c: "c" })]);
const compareUnion = (m: 1 | 2, x: double): 1 | 2 => m === x ? m : 1;
console.log(compareUnion(2, 2));

export const inferred = { n, d, whole, one: 1.0 as const, object: { x: 3 } };
export const constant = 3;
export const constantDouble = 3.0;


//// [staticBigint.js]
// A number without a decimal point or exponent is a `bigint`. Its literal type converts to `double`.
const n = 3n;
const d = Number(n);
const negative = -2;
const zero = 0;
const parentheses = (4);
console.log(n, d, negative, zero, parentheses, 0x10n, 1000n, -5n, 1.0, 1e3);
// Large values are exact.
const large = 9007199254740993n;
const exact = 9007199254740992;
const same = large;
console.log(large, exact, same, `${9007199254740993n}`);
// Inside other values, a literal is a `double` from the start where possible.
const record = { x: 1, y: [{ z: 2 }, { z: 3.5 }] };
const tuple = [1, 2n, 3];
const list = [1, -2, 3.5, Number(n)];
const either = (b) => b ? 1 : 2.5;
console.log(record, tuple, list, either(true), either(false));
// Otherwise the value is converted.
const literals = { x: 1n, y: [1n, 2n] };
const point = __convert_1(literals);
const make = () => 7n;
const makeDouble = __convert_3(make);
const some = (v) => __convert_4(v);
const byKey = literals.y[0] === 1n ? { a: 1, b: Number(n) } : {};
console.log(literals, point, makeDouble(), some(1n), some("s"), some(undefined), byKey);
// In a union, a literal becomes the first member that it converts to.
const doubleFirst = 3;
const bigintFirst = 3n;
const literalFirst = (v) => __convert_5(v);
const whole = 3n;
const kept = whole;
const inRecord = { x: 3 };
const literalDouble = 1;
console.log(doubleFirst, bigintFirst, literalFirst(1n), literalFirst(2n), kept, inRecord, literalDouble);
console.log([1.5, 2]);
// Generic code uses a value as it is, so a type argument is a `double` where the constraint is one.
const half = (v) => v / 2;
const doubleOrString = (v) => v;
const isDouble = (v) => typeof v === "number" ? ((d) => true)(v) : (rest => false)(v);
const getX = (v) => v.x * 1.5;
const identity = (v) => v;
const add = (a, b) => [a, b];
const identical = Number(identity(3n));
console.log(half(3), doubleOrString(3), isDouble(3), getX({ x: 3 }), getX(__convert_6(literals)), identity(3n), identical, add(1.5, 2));
// Operators convert literals next to a `double`, and division always computes with `double`.
const times = (x) => x * 2 + 1 - Number(n);
console.log(times(1.5), 1 / 2, Number(n) / 2, 7n - 3n, 7n * n, 2n ** 3n, 1n < 1.5, whole < 3.5, -n);
const compare = (x, m) => [x === 1, 1 === x, x !== 2, Number(m) === x, m === 1n];
console.log(compare(1.0, 1n), compare(2.0, 2n));
const narrow = (v) => v.k === 1 ? v.a : v.k === 2 ? v.b : v.c;
console.log([narrow({ k: 1, a: "a" }), narrow({ k: 2, b: "b" }), narrow({ k: "s", c: "c" })]);
const compareUnion = (m, x) => Number(m) === x ? m : 1n;
console.log(compareUnion(2n, 2));
export const inferred = { n, d, whole, one: 1.0, object: { x: 3n } };
export const constant = 3n;
export const constantDouble = 3.0;
function __convert_1(v) {
    return { x: Number(v.x), y: __convert_2(v.y) };
}
function __convert_2(v) {
    return v.map((e, i) => i === 0 ? Number(e) : i === 1 ? Number(e) : e);
}
function __convert_3(f) {
    return () => Number(f());
}
function __convert_4(v) {
    return typeof v === "bigint" ? Number(v) : v;
}
function __convert_5(v) {
    return v === 1n ? Number(v) : v;
}
function __convert_6(v) {
    return { x: Number(v.x) };
}


//// [staticBigint.d.ts]
export declare const inferred: {
    n: bigint;
    d: double;
    whole: bigint;
    one: 1.0;
    object: {
        x: bigint;
    };
};
export declare const constant = 3;
export declare const constantDouble = 3.0;


//// [DtsFileErrors]


error TS18192: File 'staticBigint.d.ts' cannot be used when option 'static' is enabled. The project can contain only its own TypeScript source files.
  The file is in the program because:
    Root file specified for compilation


!!! error TS18192: File 'staticBigint.d.ts' cannot be used when option 'static' is enabled. The project can contain only its own TypeScript source files.
!!! error TS18192:   The file is in the program because:
!!! error TS18192:     Root file specified for compilation
==== staticBigint.d.ts (0 errors) ====
    export declare const inferred: {
        n: bigint;
        d: double;
        whole: bigint;
        one: 1.0;
        object: {
            x: bigint;
        };
    };
    export declare const constant = 3;
    export declare const constantDouble = 3.0;
    
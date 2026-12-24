//// [tests/cases/static/staticDouble.ts] ////

//// [staticDouble.ts]
// `double` is the 64-bit float type.


const x: double = 1.5;
const xs: double[] = [1.5, -2.0, 1e3];
const byKey: { [key: double]: string } = { "1.5": "a" };
const half = (v: double): double => v / 2.0;
// A value can have the same name as the type.
const double = (v: double) => v * 2.0;
console.log(x, xs, byKey[1.5], half(x), double(x));

// `match` tells it from other primitives.
type Mixed = double | string | boolean | undefined;
const first = (v: Mixed): double => match(v, (d: double) => d, rest => -1.0);
const last = (v: Mixed): double => match(v, (other: string | boolean | undefined) => -1.0, d => d);
for (const test of [first, last]) {
    console.log(test(x), test("s"), test(true), test(undefined));
}
const combined = (v: Mixed, w: Mixed): double => match(v, (v: double) => match(w, (w: double) => v + w, rest => -1.0), rest => -1.0);
console.log(combined(1.5, 2.5), combined(1.5, "s"), combined("s", 1.5));

// The last handler has the remaining members.
const statement = (v: Mixed): string => match(v,
    (d: double) => {
        const inner: double = d;
        return `double ${inner}`;
    },
    (s: string) => s,
    other => {
        const rest: boolean | undefined = other;
        return `rest ${rest ?? "undefined"}`;
    });
console.log([statement(x), statement("text"), statement(false), statement(undefined)]);

// On properties, also of a discriminated union, and inside a value that is converted.
type Box = { value: double | string };
const property = (box: Box): double => match(box.value, (d: double) => d, rest => -1.0);
const discriminated = (v: { kind: 1.5; a: string } | { kind: "k"; b: string }): string =>
    match(v, ({ a }: { kind: double; a: string }) => a, ({ b }: { kind: "k"; b: string }) => b);
const converted: { found: boolean } = { found: match(property({ value: 1.5 }), (d: double) => true), ...{ other: x } };
const nested = (o?: Box): string => `${match(o?.value, (d: double) => `double ${d}`, rest => "other")}`;
const isDouble = <T extends Mixed>(v: T, result: boolean = match(v, (d: double) => true, rest => false)): boolean => result;
console.log(isDouble(x), isDouble("s"), nested({ value: x }), nested({ value: "s" }), nested());
const inside = (v: Mixed, w: Mixed): boolean => match(match(v, (d: double) => w, rest => "double"), (d: double) => true, rest => false);
console.log(inside(x, x), inside(x, "s"), inside("s", x));
console.log(property({ value: x }), property({ value: "s" }), discriminated({ kind: 1.5, a: "a" }), discriminated({ kind: "k", b: "b" }), converted);

// Inferred types are printed with the same name.
export const inferred = (v: double | undefined, ...rest: double[]) => ({ v, rest, pair: [x, "s"] as const, text: `${x}` });
export type Key = `${double}px`;
export const size: Key = "1.5px";


//// [staticDouble.js]
// `double` is the 64-bit float type.
const x = 1.5;
const xs = [1.5, -2.0, 1e3];
const byKey = { "1.5": "a" };
const half = (v) => v / 2.0;
// A value can have the same name as the type.
const double = (v) => v * 2.0;
console.log(x, xs, byKey[1.5], half(x), double(x));
const first = (v) => typeof v === "number" ? ((d) => d)(v) : (rest => -1.0)(v);
const last = (v) => v === void 0 || typeof v === "string" || typeof v === "boolean" ? ((other) => -1.0)(v) : (d => d)(v);
for (const test of [first, last]) {
    console.log(test(x), test("s"), test(true), test(undefined));
}
const combined = (v, w) => typeof v === "number" ? ((v) => typeof w === "number" ? ((w) => v + w)(w) : (rest => -1.0)(w))(v) : (rest => -1.0)(v);
console.log(combined(1.5, 2.5), combined(1.5, "s"), combined("s", 1.5));
// The last handler has the remaining members.
const statement = (v) => typeof v === "number" ? ((d) => {
    const inner = d;
    return `double ${inner}`;
})(v) : typeof v === "string" ? ((s) => s)(v) : (other => {
    const rest = other;
    return `rest ${rest ?? "undefined"}`;
})(v);
console.log([statement(x), statement("text"), statement(false), statement(undefined)]);
const property = (box) => (v_1 => typeof v_1 === "number" ? ((d) => d)(v_1) : (rest => -1.0)(v_1))(box.value);
const discriminated = (v) => typeof v.kind === "number" ? (({ a }) => a)(v) : (({ b }) => b)(v);
const converted = __convert_1({ found: (v_2 => ((d) => true)(v_2))(property({ value: 1.5 })), ...{ other: x } });
const nested = (o) => `${(v_3 => typeof v_3 === "number" ? ((d) => `double ${d}`)(v_3) : (rest => "other")(v_3))(o?.value)}`;
const isDouble = (v, result = typeof v === "number" ? ((d) => true)(v) : (rest => false)(v)) => result;
console.log(isDouble(x), isDouble("s"), nested({ value: x }), nested({ value: "s" }), nested());
const inside = (v, w) => (v_4 => typeof v_4 === "number" ? ((d) => true)(v_4) : (rest => false)(v_4))(typeof v === "number" ? ((d) => w)(v) : (rest => "double")(v));
console.log(inside(x, x), inside(x, "s"), inside("s", x));
console.log(property({ value: x }), property({ value: "s" }), discriminated({ kind: 1.5, a: "a" }), discriminated({ kind: "k", b: "b" }), converted);
// Inferred types are printed with the same name.
export const inferred = (v, ...rest) => ({ v, rest, pair: [x, "s"], text: `${x}` });
export const size = "1.5px";
function __convert_1(v) {
    return { found: v.found };
}


//// [staticDouble.d.ts]
export declare const inferred: (v: double | undefined, ...rest: double[]) => {
    v: double | undefined;
    rest: double[];
    pair: readonly [double, "s"];
    text: string;
};
export type Key = `${double}px`;
export declare const size: Key;


//// [DtsFileErrors]


error TS18192: File 'staticDouble.d.ts' cannot be used when option 'static' is enabled. The project can contain only its own TypeScript source files.
  The file is in the program because:
    Root file specified for compilation


!!! error TS18192: File 'staticDouble.d.ts' cannot be used when option 'static' is enabled. The project can contain only its own TypeScript source files.
!!! error TS18192:   The file is in the program because:
!!! error TS18192:     Root file specified for compilation
==== staticDouble.d.ts (0 errors) ====
    export declare const inferred: (v: double | undefined, ...rest: double[]) => {
        v: double | undefined;
        rest: double[];
        pair: readonly [double, "s"];
        text: string;
    };
    export type Key = `${double}px`;
    export declare const size: Key;
    
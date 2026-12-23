//// [tests/cases/static/staticDouble.ts] ////

//// [staticDouble.ts]
// `double` is the 64-bit float type. A kind test names it `"double"`, which is emitted as `"number"`.


const x: double = 1.5;
const xs: double[] = [1.5, -2.0, 1e3];
const byKey: { [key: double]: string } = { "1.5": "a" };
const half = (v: double): double => v / 2.0;
// A value can have the same name as the type.
const double = (v: double) => v * 2.0;
console.log(x, xs, byKey[1.5], half(x), double(x));

// In conditional expressions, on either side, negated, with parentheses and with other quotes.
type Mixed = double | string | boolean | undefined;
const conditional = (v: Mixed): double => typeof v === "double" ? v : -1.0;
const reversed = (v: Mixed): double => "double" === typeof v ? v : -1.0;
const negated = (v: Mixed): double => typeof v !== "double" ? -1.0 : v;
const parentheses = (v: Mixed): double => (typeof (v)) === ("double") ? v : -1.0;
const singleQuotes = (v: Mixed): double => typeof v === 'double' ? v : -1.0;
const template = (v: Mixed): double => typeof v === `double` ? v : -1.0;
const comments = (v: Mixed): double => typeof v === /* before */ "double" /* after */ ? v : -1.0;
const combined = (v: Mixed, w: Mixed): double => typeof v === "double" && typeof w === "double" ? v + w : -1.0;
for (const test of [conditional, reversed, negated, parentheses, singleQuotes, template, comments]) {
    console.log(test(x), test("s"), test(true), test(undefined));
}
console.log(combined(1.5, 2.5), combined(1.5, "s"));

// In `if`, where the other branch has the remaining members.
function statement(v: Mixed): string {
    if (typeof v === "double") {
        const inner: double = v;
        return `double ${inner}`;
    } else if (typeof v === "string") {
        return v;
    }
    const rest: boolean | undefined = v;
    return `rest ${rest}`;
}
console.log(statement(x), statement("text"), statement(false), statement(undefined));

// On properties, also of a discriminated union, and inside a value that is converted.
interface Box { value: double | string; }
const property = (box: Box): double => typeof box.value === "double" ? box.value : -1.0;
const discriminated = (v: { kind: 1.5; a: string } | { kind: "k"; b: string }): string =>
    typeof v.kind === "double" ? v.a : v.b;
const converted: { found: boolean } = { found: typeof property({ value: 1.5 }) === "double", ...{ other: x } };
const nested = (o?: Box): string => `${typeof o?.value === "double" ? `double ${o.value}` : "other"}`;
const isDouble = <T extends Mixed>(v: T, result: boolean = !(typeof v !== "double")): boolean => result;
console.log(nested({ value: x }), nested({ value: "s" }), nested(), isDouble(x), isDouble("s"));
const inside = (v: Mixed, w: Mixed): boolean => typeof (typeof v === "double" ? w : "double") === "double";
console.log(inside(x, x), inside(x, "s"), inside("s", x));
console.log(property({ value: x }), property({ value: "s" }), discriminated({ kind: 1.5, a: "a" }), discriminated({ kind: "k", b: "b" }), converted);

// Only a kind test is rewritten.
const word: string = "double";
const words = { double: "double", isDouble: word === "double" };
console.log(word, words, typeof word === "string" && word === "double");

// Inferred types are printed with the same name.
export const inferred = (v: double | undefined, ...rest: double[]) => ({ v, rest, pair: [x, "s"] as const, text: `${x}` });
export type Key = `${double}px`;
export const size: Key = "1.5px";


//// [staticDouble.js]
// `double` is the 64-bit float type. A kind test names it `"double"`, which is emitted as `"number"`.
const x = 1.5;
const xs = [1.5, -2.0, 1e3];
const byKey = { "1.5": "a" };
const half = (v) => v / 2.0;
// A value can have the same name as the type.
const double = (v) => v * 2.0;
console.log(x, xs, byKey[1.5], half(x), double(x));
const conditional = (v) => typeof v === "number" ? v : -1.0;
const reversed = (v) => "number" === typeof v ? v : -1.0;
const negated = (v) => typeof v !== "number" ? -1.0 : v;
const parentheses = (v) => (typeof (v)) === ("number") ? v : -1.0;
const singleQuotes = (v) => typeof v === 'number' ? v : -1.0;
const template = (v) => typeof v === "number" ? v : -1.0;
const comments = (v) => typeof v === /* before */ "number" /* after */ ? v : -1.0;
const combined = (v, w) => typeof v === "number" && typeof w === "number" ? v + w : -1.0;
for (const test of [conditional, reversed, negated, parentheses, singleQuotes, template, comments]) {
    console.log(test(x), test("s"), test(true), test(undefined));
}
console.log(combined(1.5, 2.5), combined(1.5, "s"));
// In `if`, where the other branch has the remaining members.
function statement(v) {
    if (typeof v === "number") {
        const inner = v;
        return `double ${inner}`;
    }
    else if (typeof v === "string") {
        return v;
    }
    const rest = v;
    return `rest ${rest}`;
}
console.log(statement(x), statement("text"), statement(false), statement(undefined));
const property = (box) => typeof box.value === "number" ? box.value : -1.0;
const discriminated = (v) => typeof v.kind === "number" ? v.a : v.b;
const converted = __convert_1({ found: typeof property({ value: 1.5 }) === "number", ...{ other: x } });
const nested = (o) => `${typeof o?.value === "number" ? `double ${o.value}` : "other"}`;
const isDouble = (v, result = !(typeof v !== "number")) => result;
console.log(nested({ value: x }), nested({ value: "s" }), nested(), isDouble(x), isDouble("s"));
const inside = (v, w) => typeof (typeof v === "number" ? w : "double") === "number";
console.log(inside(x, x), inside(x, "s"), inside("s", x));
console.log(property({ value: x }), property({ value: "s" }), discriminated({ kind: 1.5, a: "a" }), discriminated({ kind: "k", b: "b" }), converted);
// Only a kind test is rewritten.
const word = "double";
const words = { double: "double", isDouble: word === "double" };
console.log(word, words, typeof word === "string" && word === "double");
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
    
// `double` is the 64-bit float type. A kind test names it `"double"`, which is emitted as `"number"`.

// @declaration: true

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

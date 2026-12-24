// `double` is the 64-bit float type.

// @declaration: true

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

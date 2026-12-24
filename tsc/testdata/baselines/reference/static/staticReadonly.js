//// [tests/cases/static/staticReadonly.ts] ////

//// [staticReadonly.ts]
// `readonly` is accepted, but a type with it is the same type as without it.

type Equals<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;

const arrays: Equals<readonly double[], double[]> = true;
const arrayNames: Equals<ReadonlyArray<double>, Array<double>> = true;
const tuples: Equals<readonly [double, string], [double, string]> = true;
const properties: Equals<{ readonly x: double }, { x: double }> = true;
const indexes: Equals<{ readonly [key: string]: double }, { [key: string]: double }> = true;
const mapped: Equals<{ readonly [K in "x"]: double }, { -readonly [K in "x"]: double }> = true;

function sum(xs: double[]): string {
    return `${xs[0] ?? 0.0} ${xs[1] ?? 0.0}`;
}

const fixed = [1.0, 2.0] as const;
const frozen: readonly double[] = fixed;
const plain: double[] = frozen;
const pair: [double, double] = fixed;
console.log(arrays, arrayNames, tuples, properties, indexes, mapped, sum(plain), sum(pair));

// Properties never change, so a condition can be tested later, as with `readonly`.
type Box = {
    value: string | undefined;
};

function describe(box: Box): string {
    const isEmpty = box.value === undefined;
    console.log("checked");
    return isEmpty ? "empty" : box.value;
}

console.log(describe({ value: "full" }), describe({ value: undefined }));


//// [staticReadonly.js]
// `readonly` is accepted, but a type with it is the same type as without it.
const arrays = true;
const arrayNames = true;
const tuples = true;
const properties = true;
const indexes = true;
const mapped = true;
function sum(xs) {
    return `${xs[0] ?? 0.0} ${xs[1] ?? 0.0}`;
}
const fixed = [1.0, 2.0];
const frozen = fixed;
const plain = frozen;
const pair = fixed;
console.log(arrays, arrayNames, tuples, properties, indexes, mapped, sum(plain), sum(pair));
function describe(box) {
    const isEmpty = box.value === undefined;
    console.log("checked");
    return isEmpty ? "empty" : box.value;
}
console.log(describe({ value: "full" }), describe({ value: undefined }));
export {};

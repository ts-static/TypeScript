//// [tests/cases/static/staticReadonly.ts] ////

//// [staticReadonly.ts]
// `readonly` is accepted, but a type with it is the same type as without it.

type Equals<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;

const arrays: Equals<readonly number[], number[]> = true;
const arrayNames: Equals<ReadonlyArray<number>, Array<number>> = true;
const tuples: Equals<readonly [number, string], [number, string]> = true;
const properties: Equals<{ readonly x: number }, { x: number }> = true;
const indexes: Equals<{ readonly [key: string]: number }, { [key: string]: number }> = true;
const mapped: Equals<{ readonly [K in "x"]: number }, { -readonly [K in "x"]: number }> = true;

function sum(xs: number[]): string {
    return `${xs[0]} ${xs[1]}`;
}

const fixed = [1, 2] as const;
const frozen: readonly number[] = fixed;
const plain: number[] = frozen;
const pair: [number, number] = fixed;
console.log(arrays, arrayNames, tuples, properties, indexes, mapped, sum(plain), sum(pair));

// Properties never change, so a condition can be tested later, as with `readonly`.
interface Box {
    value: string | undefined;
}

function describe(box: Box): string {
    const isEmpty = box.value === undefined;
    console.log("checked");
    return isEmpty ? "empty" : box.value;
}

console.log(describe({ value: "full" }), describe({ value: undefined }));


//// [staticReadonly.js]
"use strict";
// `readonly` is accepted, but a type with it is the same type as without it.
const arrays = true;
const arrayNames = true;
const tuples = true;
const properties = true;
const indexes = true;
const mapped = true;
function sum(xs) {
    return `${xs[0]} ${xs[1]}`;
}
const fixed = [1, 2];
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

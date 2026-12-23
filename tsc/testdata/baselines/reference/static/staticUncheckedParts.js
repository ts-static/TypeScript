//// [tests/cases/static/staticUncheckedParts.ts] ////

//// [staticUncheckedParts.ts]
// Conversions that TypeScript allows although some values don't match the target.

// A value whose properties are declared by an index signature can have any of them, so all optional properties of the
// target must accept them.

type D<T> = { [key: string]: T };
const texts: D<string> = { x: "text" };

const wrong: { x?: double } = texts;
const wrongPart = (v: { a: string; [key: string]: string }): { a: string; x?: double } => v;
const wrongInside = (v: { d: D<string>[] }): { d: { x?: double }[] } => v;

const right: { x?: string; y?: string | double } = texts;
const member: { x?: double } | { x?: string } = texts;

const read = <T extends { x?: double }>(v: T): double | undefined => v.x;
read(texts);

// The elements of an array can be at any position of a tuple with a rest element.
const numbers: double[] = [1.0, 2.0];
const tuple: [double?, ...string[]] = numbers;
const longerTuple = (v: [string, ...double[]]): [string, double?, double?, ...string[]] => v;
const second = <T extends [double?, ...string[]]>(v: T): string | undefined => v[1];
second(numbers);

const rightTuple: [double?, (string | double)?, ...(double | string)[]] = numbers;

export {};


//// [staticUncheckedParts.js]
// Conversions that TypeScript allows although some values don't match the target.
const texts = { x: "text" };
const wrong = texts;
const wrongPart = (v) => v;
const wrongInside = (v) => v;
const right = __convert_1(texts);
const member = __convert_2(texts);
const read = (v) => v.x;
read(texts);
// The elements of an array can be at any position of a tuple with a rest element.
const numbers = [1.0, 2.0];
const tuple = numbers;
const longerTuple = (v) => v;
const second = (v) => v[1];
second(numbers);
const rightTuple = numbers;
function __convert_1(v) {
    return { ...(Object.hasOwn(v, "x") && { x: v.x }), ...(Object.hasOwn(v, "y") && { y: v.y }) };
}
function __convert_2(v) {
    return { ...(Object.hasOwn(v, "x") && { x: v.x }) };
}
export {};

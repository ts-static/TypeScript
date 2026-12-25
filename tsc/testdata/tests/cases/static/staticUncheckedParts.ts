// Conversions that TypeScript allows although some values don't match the target.

// A dictionary can have any key, so it converts to a record only if all properties of the record are known keys.

type D<T> = { [key: string]: T };
const texts: D<string> = { x: "text" };

const wrong: { x?: double } = texts;
const wrongPart = (v: { a: string; [key: string]: string }): { a: string; x?: double } => v;
const wrongInside = (v: { d: D<string>[] }): { d: { x?: double }[] } => v;

const known: { x: string; [key: string]: string } = { x: "text", y: "other" };
const right: { x?: string | double } = known;
const member: { x?: double } | { x?: string } = known;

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

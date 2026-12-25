//// [tests/cases/static/staticOptionalUndefinedErrors.ts] ////

//// [staticOptionalUndefinedErrors.ts]
// Where `undefined` and a missing property aren't accepted.

const forgotten: { note: string | undefined } = {};
const missing = (v: { y?: double }): { y: double | undefined } => v;
const wrong: { y?: double } = { y: "y" };
const wrongOrUndefined = (v: string | undefined): { y?: double } => ({ y: v });
const dictionary = (v: string | undefined): { [key: string]: double } => ({ a: undefined, b: v });

// Elements of arrays and tuples can't be left out.
const array: double[] = [undefined];
const tuple: [double?] = [undefined];

// The value of a type argument isn't converted, so it could contain `undefined`.
const spread = <T extends { y?: double }>(v: T): double => v.y ?? 1.5;
spread<{ y: double | undefined }>({ y: undefined });
const inferred = (v: { y: double | undefined }): double => spread(v);
const values = <T extends { [key: string]: double }>(v: T): T => v;
values<{ a: double | undefined }>({ a: undefined });

// The second member never gets a value.
type Lost = { y?: double } | { y: undefined };

// A handler for a missing property.
const never = (v: { x: double }) => match(v, (o: { y: undefined }) => o, rest => rest);

export {};


//// [staticOptionalUndefinedErrors.js]
// Where `undefined` and a missing property aren't accepted.
const forgotten = {};
const missing = (v) => v;
const wrong = { y: "y" };
const wrongOrUndefined = (v) => ({ y: v });
const dictionary = (v) => ({ a: undefined, b: v });
// Elements of arrays and tuples can't be left out.
const array = [undefined];
const tuple = [undefined];
// The value of a type argument isn't converted, so it could contain `undefined`.
const spread = (v) => v.y ?? 1.5;
spread({ y: undefined });
const inferred = (v) => spread(__convert_1(v));
const values = (v) => v;
values({ a: undefined });
// A handler for a missing property.
const never = (v) => match(v, (o) => o, rest => rest);
function __convert_1(v) {
    return { ...(v.y !== void 0 && { y: v.y }) };
}
export {};

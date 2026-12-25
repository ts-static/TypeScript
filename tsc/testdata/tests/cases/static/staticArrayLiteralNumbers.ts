// @static: true

// In an array literal, a whole number becomes what the declared type of the elements says, whatever the other elements are.
type Number = bigint | double;
type Entry = { a: Number };

const kind = (v: Number | decimal): string => match(v, (n: bigint) => `bigint ${n}`, (n: double) => `double ${n}`, (n: decimal) => `decimal ${n}`);
const kinds = (vs: (Number | decimal)[]): string => vs.map(kind).join(", ");
const kindsOf = (vs: Entry[]): string => vs.map(({ a }) => kind(a)).join(", ");
const same = <T>(v: T): T => v;
const half = same<double>(0.5);
const seven = same<bigint>(7);
const price = same<decimal>(2.5);
const one = 1;
const ones: 1[] = [1];
const record: { a: 1 } = { a: 1 };

// Literals with the same value
const afterDouble: Number[] = [1.0, 1];
const beforeDouble: Number[] = [1, 1.0];
const withDecimal: (bigint | decimal)[] = [1.0, 1];
const decimalFirst: (decimal | double)[] = [1.0, 1];
const doubleFirst: (double | bigint)[] = [1, 1.0, 1];
const onlyDouble: double[] = [1.0, 1, one];
console.log(kinds(afterDouble), "|", kinds(beforeDouble), "|", kinds(withDecimal), "|", kinds(decimalFirst), "|", kinds(doubleFirst), "|", kinds(onlyDouble));

// Other expressions
const variables: Number[] = [1.0, one, (1), ...ones, ...[1, 2]];
const afterVariable: Number[] = [half, 1];
const absorbed: Number[] = [half, seven, 1];
const absorbedDouble: (double | bigint)[] = [seven, half, 1];
const absorbedDecimal: (bigint | decimal)[] = [price, seven, 1];
const absorbedSpread: Number[] = [half, seven, ...ones];
console.log(kinds(variables), "|", kinds(afterVariable), "|", kinds(absorbed), "|", kinds(absorbedDouble), "|", kinds(absorbedDecimal), "|", kinds(absorbedSpread));

const afterDecimal: (Number | decimal)[] = [price, 1.5, 1];
const absorbedAfterDecimal: (double | decimal)[] = [price, half, 1.5, 1];
console.log(kinds(afterDecimal), "|", kinds(absorbedAfterDecimal));

// Records
const records: Entry[] = [{ a: 1.0 }, { a: 1 }, record, { a: one }];
const absorbedRecords: Entry[] = [{ a: half }, { a: seven }, { a: 1 }];
const separate: ({ a: bigint } | { a: double })[] = [{ a: 1.0 }, { a: 1 }];
const twoNumbers: { a: Number; b: double }[] = [{ a: 1.0, b: 1 }, { a: 1, b: 1.0 }, { a: 1, b: 1 }];
console.log(kindsOf(records), "|", kindsOf(absorbedRecords), "|", kindsOf(separate), "|", kindsOf(twoNumbers), "|", kinds(twoNumbers.map(({ b }) => b)));

// Functions with labels
type Handler = { a: Number; f: ((v: string) => string) | ((v: bigint) => bigint) };
const handlers: Handler[] = [{ a: 1.0, f: (v: string) => v }, { a: 1, f: (v: string) => v + "!" }, { a: 1, f: (v: bigint) => v + 1 }];
console.log(kindsOf(handlers), handlers.map(({ f }) => match(f, (g: (v: string) => string) => g("text"), (g: (v: bigint) => bigint) => `${g(1)}`)));

// Nested, and in other places
const nested: Number[][] = [[1.0], [1], [1.0, 1]];
const nestedDouble: (double | bigint)[][] = [[1.0], [1], [1.0, 1]];
const nestedRecords: { x: Entry }[][] = [[{ x: { a: 1.0 } }, { x: { a: 1 } }], [{ x: { a: 1 } }]];
const inRecord: { xs: Number[] } = { xs: [1.0, 1] };
const count = (...lists: Number[][]): string => lists.map(kinds).join("; ");
const generic = <T>(v: T): Entry[] => {
    const list: { v: T; a: Number }[] = [{ v, a: 1.0 }, { v, a: 1 }];
    return list;
};
const inferred: Number[] = same([1.0, 1]);
console.log(nested.map(kinds), nestedDouble.map(kinds), nestedRecords.map(v => kindsOf(v.map(({ x }) => x))), kinds(inRecord.xs), "|", count([1.0, 1], [1, 1.0]), "|", kindsOf(generic("x")), "|", kinds(inferred));

// `console.log` expects no type, and `satisfies` declares one.
console.log([1.5, 2], [[half, seven, 1]], [half, 3, ...ones] satisfies double[]);

// Without a declared type, the first member of the union takes the literal.
const list = [1.5, 2];
const listOfVariables = [half, seven, 1];
console.log(kinds(list), "|", kinds(listOfVariables));

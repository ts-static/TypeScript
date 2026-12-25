// @static: true

// In a conditional expression, `??`, `||` and `&&`, a literal becomes what the declared type says, whatever the other branch is.
type Number = bigint | double;
type Entry = { a: Number };

const kind = (v: Number | decimal): string => match(v, (n: bigint) => `bigint ${n}`, (n: double) => `double ${n}`, (n: decimal) => `decimal ${n}`);
const kinds = (vs: (Number | decimal)[]): string => vs.map(kind).join(", ");
const kindsOf = (vs: Entry[]): string => vs.map(({ a }) => kind(a)).join(", ");
const same = <T>(v: T): T => v;
const yes = same<boolean>(true);
const no = same<boolean>(false);
const half = same<double>(0.5);
const seven = same<bigint>(7);
const price = same<decimal>(2.5);
const one = 1;
const record: { a: 1 } = { a: 1 };

// Conditional expressions
const afterDouble: Number = no ? 1.0 : 1;
const beforeDouble: Number = yes ? 1 : 1.0;
const afterVariable: Number = no ? half : 1;
const constant: Number = no ? half : one;
const doubleFirst: double | bigint = no ? seven : 1;
const onlyDouble: double = no ? half : 1;
const nestedBranches: Number = no ? half : no ? 1.0 : (yes ? 1 : seven);
console.log(kinds([afterDouble, beforeDouble, afterVariable, constant]), "|", kinds([doubleFirst, onlyDouble]), "|", kind(nestedBranches));

const withDecimal: bigint | decimal = no ? price : 1;
const doubleOrDecimal: double | decimal = no ? price : 1.5;
const decimalFirst: decimal | double = no ? half : 1.5;
console.log(kinds([withDecimal, doubleOrDecimal, decimalFirst]));

// Records
const records: Entry = no ? { a: 1.0 } : { a: 1 };
const afterRecord: Entry = no ? { a: half } : { a: 1 };
const constantRecord: Entry = no ? { a: half } : record;
const separate: { a: bigint } | { a: double } = no ? { a: half } : { a: 1 };
const inRecord: Entry = { a: no ? half : 1 };
console.log(kindsOf([records, afterRecord, constantRecord, separate, inRecord]));

// Arrays
const elements: Number[] = [1.0, yes ? 1 : 2.0, no ? half : 1, no ? 2.0 : 1];
const lists: Number[] = no ? [half] : [1, 1.0];
const listOfRecords: Entry[] = [{ a: half }, no ? { a: half } : { a: 1 }];
const spread: Number[] = [half, ...no ? [half] : [1]];
console.log(kinds(elements), "|", kinds(lists), "|", kindsOf(listOfRecords), "|", kinds(spread));

// Other operators
const missing = same<double | undefined>(undefined);
const missingRecord = same<{ a: double } | undefined>(undefined);
const maybeOne = same<1 | undefined>(1);
const maybeRecord = same<{ a: 1 } | undefined>({ a: 1 });
const nullish: Number = missing ?? 1;
const nullishChain: Number = missing ?? missing ?? 1;
const nullishLeft: Number = maybeOne ?? half;
const nullishConditional: Number = missing ?? (no ? half : 1);
const or: Number = missing || 1;
const orLeft: Number = maybeOne || half;
const and: Number = half && 1;
const nullishRecord: Entry = missingRecord ?? { a: 1 };
const nullishRecordLeft: Entry = maybeRecord ?? { a: half };
const orRecord: Entry = missingRecord || { a: 1 };
console.log(kinds([nullish, nullishChain, nullishLeft, nullishConditional, or, orLeft, and]), "|", kindsOf([nullishRecord, nullishRecordLeft, orRecord]));

// Other places with a declared type
const argument = (v: Number): string => kind(v);
const result = (b: boolean): Number => b ? half : 1;
const block = (b: boolean): Number => {
    return b ? half : 1;
};
const parameter = (v: Number = no ? half : 1): string => kind(v);
const generic = <T>(v: T, b: boolean): { v: T; a: Number } => b ? { v, a: half } : { v, a: 1 };
const inferred: Number = same(no ? half : 1);
console.log(argument(no ? half : 1), "|", kinds([result(false), block(false)]), "|", parameter(), "|", kind(generic("x", false).a), "|", kind(inferred));

// Functions with labels
type Handler = { a: Number; f: ((v: string) => string) | ((v: bigint) => bigint) };
const handlers: Handler[] = [yes, no].map((b): Handler => b ? { a: half, f: (v: string) => v } : { a: 1, f: (v: bigint) => v + 1 });
console.log(kindsOf(handlers), handlers.map(({ f }) => match(f, (g: (v: string) => string) => g("text"), (g: (v: bigint) => bigint) => `${g(1)}`)));

// Without a declared type, the first member of the union takes the literal. `console.log` expects no type.
const literals = no ? 1.5 : 1;
const variable = no ? half : 1;
const withoutType = missing ?? 1;
console.log(kinds([literals, variable, withoutType]), no ? half : 1, missing ?? 1, { a: no ? half : 1 }, [no ? half : 1], same(no ? half : 1));

// The type of the left side isn't a declared type for the right one.
const maybeSeven = same<bigint | undefined>(undefined);
const maybeNumber = same<Number | undefined>(undefined);
const maybeEntry = same<{ a: bigint } | undefined>(undefined);
const afterBigint = maybeSeven ?? (no ? half : 1);
const afterNumber = maybeNumber ?? (no ? half : 1);
const afterEntry = maybeEntry ?? { a: no ? half : 1 };
const afterNumberDeclared: Number = maybeNumber ?? (no ? half : 1);
console.log(kinds([afterBigint, afterNumber, afterEntry.a]), "|", kind(afterNumberDeclared));

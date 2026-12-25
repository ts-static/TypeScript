// @static: true

// A value can reach its declared type through an inferred one: the return type of a function, the result of `match`, or a type
// argument. A literal then still becomes the number that the declared type asks for.
type Number = bigint | double;
type Entry = { a: Number };

const same = <T>(v: T): T => v;
const no = same<boolean>(false);
const half = same<double>(0.5);
const missing = same<double | undefined>(undefined);
const kind = (v: Number): string => match(v, (n: bigint) => `bigint ${n}`, (n: double) => `double ${n}`);
const kinds = (...vs: Number[]): string => vs.map(kind).join(", ");

// Return types
const block: () => Number = () => { if (no) { return half; } return 1; };
const literals: () => Number = () => { if (no) { return 1.0; } return 1; };
const records: () => Entry = () => { if (no) { return { a: half }; } return { a: 1 }; };
const arrays: () => Number[] = () => { if (no) { return [half]; } return [1]; };
const nested: () => () => Number = () => () => { if (no) { return half; } return 1; };
const property: { f: () => Number } = { f: () => { if (no) { return half; } return 1; } };
const method: { f(): Number } = { f() { if (no) { return half; } return 1; } };
const call = (f: () => Number): Number => f();
const immediate: Number = (() => { if (no) { return half; } return 1; })();
console.log(kinds(block(), literals(), records().a, ...arrays()), "|", kinds(nested()(), property.f(), method.f()), "|", kinds(call(() => { if (no) { return half; } return 1; }), immediate));

// `match`
const matched: Number = match(no, (v: true) => half, (v: false) => 1);
const matchedRecord: Entry = match(no, (v: true) => ({ a: half }), (v: false) => ({ a: 1 }));
const matchedBlock: Number = match(no, (v: true) => half, (v: false) => { if (no) { return half; } return 1; });
const matchedTwice: Number = match(no, (v: true) => half, (v: false) => match(no, (w: true) => half, (w: false) => 1));
const matchedLater: Number = missing ?? match(no, (v: true) => half, (v: false) => 1);
const matchedGeneric = <T>(v: T, w: T | string): { v: T; a: Number } => match(w, (s: string) => ({ v, a: half }), (t) => ({ v: t, a: 1 }));
console.log(kinds(matched, matchedRecord.a, matchedBlock, matchedTwice, matchedLater), "|", kinds(matchedGeneric(true, true).a));

// Type arguments
const wrap = <T>(v: T): { a: T } => ({ a: v });
const run = <T>(f: () => T): T => f();
const list = <T>(...vs: T[]): T[] => vs;
const argument: Number = same(no ? half : 1);
const inner: Number = same(same(no ? half : 1));
const wrapped: Entry = wrap(no ? half : 1);
const callback: Number = run(() => no ? half : 1);
const callbackBlock: Number = run(() => { if (no) { return half; } return 1; });
const mapped: Number[] = [1, 2].map(v => no ? half : 1);
const spread: Number[] = list(...[no ? half : 1]);
const passed = kinds(same(no ? half : 1));
console.log(kinds(argument, inner, wrapped.a, callback, callbackBlock), "|", kinds(...mapped), "|", kinds(...spread), "|", passed);

// Spreads
const spreadLiteral: Number[] = [half, ...[no ? half : 1]];
const spreadBranches: Number[] = [half, ...(no ? [half] : [half, 1])];
const spreadTuple: [double, ...Number[]] = [1, ...[half, 1]];
const spreadRecord: { a: Number; b: Number } = { a: half, ...(no ? { b: half } : { b: 1 }) };
const spreadCall: { a: Number; b: Number } = { a: half, ...same({ b: no ? half : 1 }) };
const spreadArguments = kinds(...[half, 1], ...[no ? half : 1]);
const spreadTwice: Number[] = list(half, ...[1.5, ...[half, 1]]);
console.log(kinds(...spreadLiteral), "|", kinds(...spreadBranches), "|", kinds(...spreadTuple), "|", kinds(spreadRecord.b, spreadCall.b), "|", spreadArguments, "|", kinds(...spreadTwice));

// If the type argument itself is `double`, so is the value.
const second = <T>(v: T, w: T): T => w;
const onlyDouble: Number = second(half, 1);
const explicit: Number = same<double>(1);
console.log(kinds(onlyDouble, explicit));

// Without a declared type, nothing changes.
const undeclaredBlock = () => { if (no) { return half; } return 1; };
const undeclaredMatch = match(no, (v: true) => half, (v: false) => 1);
const undeclaredArgument = same(no ? half : 1);
const undeclaredMapped = [1, 2].map(v => no ? half : 1);
console.log(kinds(undeclaredBlock(), undeclaredMatch, undeclaredArgument, ...undeclaredMapped));
console.log([...[half, 1]], [...[1.5, 1]], same([half, 1]));

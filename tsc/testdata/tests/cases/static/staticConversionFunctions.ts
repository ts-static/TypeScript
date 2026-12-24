// A converted function converts its arguments and its result, and passes on only the declared arguments.

type X = { x: double };

const o = { x: 1.0, y: "s" };

const make = () => o;
const makeX: () => X = make;
console.log(makeX(), { y: 5.0, ...makeX() });

const spreadInside: (v: { x: double; y: string }) => { y: double } = (v: X) => ({ y: 5.0, ...v });
console.log(spreadInside(o));

// Inside other values.
const table: { make: () => X; list: (() => X)[] } = { make, list: [make] };
console.log(table.make(), table.list[0]?.());

// Callbacks convert in the other direction.
const withCallback = (f: (v: X) => void): void => f(o);
const callsBack: (f: (v: { x: double }) => void) => void = (f: (v: { x: double; y?: string }) => void) => f(o);
withCallback(v => console.log(v));
callsBack(v => console.log(v));

// An optional parameter that was dropped can't come back with another type.
const optional = (x: double, y?: string): string | undefined => y;
const without: (x: double) => string | undefined = optional;
const wrong: (x: double, y: double) => string | undefined = without;
console.log(wrong(1.0, 2.0));
const variadic = (...values: string[]): bigint => values.length;
const single: (value: string) => bigint = variadic;
const extra: (value: string, other: double) => bigint = single;
console.log(extra("a", 1.0));

// Rest parameters.
const rest: (...values: { x: double; y: string }[]) => X[] = (...values: X[]) => values;
console.log(rest(o, o));

// `void` is always undefined.
const e: () => void = () => "s";
console.log(match(e(), (u: undefined) => u));
const discard = (f: () => void): void => f();
console.log(match(discard(() => 1.0), (u: undefined) => u));

// Generic functions.
const identity = <T>(v: T): T => v;
const onX: (v: { x: double; y: string }) => X = identity;
const wrap = <T>(v: T): { value: T; more: string } => ({ value: v, more: "more" });
const less: <T>(v: T) => { value: T } = wrap;
console.log(onX(o), less(o));

// Recursive function types.
type Stream = { head: X; tail: () => Stream | undefined };
type LongStream = { head: { x: double; y: string }; tail: () => LongStream | undefined };
const long: LongStream = { head: o, tail: () => ({ head: o, tail: () => undefined }) };
const stream: Stream = long;
console.log(stream.head, stream.tail()?.head);

export {};

// A converted function converts its arguments and its result, and passes on only the declared arguments.

interface X { x: number; }

const o = { x: 1, y: "s" };

const make = () => o;
const makeX: () => X = make;
console.log(makeX(), { y: 5, ...makeX() });

const spreadInside: (v: { x: number; y: string }) => { y: number } = (v: X) => ({ y: 5, ...v });
console.log(spreadInside(o));

// Inside other values.
const table: { make: () => X; list: (() => X)[] } = { make, list: [make] };
console.log(table.make(), table.list[0]?.());

// Callbacks convert in the other direction.
const withCallback = (f: (v: X) => void): void => f(o);
const callsBack: (f: (v: { x: number }) => void) => void = (f: (v: { x: number; y?: string }) => void) => f(o);
withCallback(v => console.log(v));
callsBack(v => console.log(v));

// An optional parameter that was dropped can't come back with another type.
const optional = (x: number, y?: string): string | undefined => y;
const without: (x: number) => string | undefined = optional;
const wrong: (x: number, y: number) => string | undefined = without;
console.log(wrong(1, 2));
const variadic = (...values: string[]): number => values.length;
const single: (value: string) => number = variadic;
const extra: (value: string, other: number) => number = single;
console.log(extra("a", 1));

// Rest parameters.
const rest: (...values: { x: number; y: string }[]) => X[] = (...values: X[]) => values;
console.log(rest(o, o));

// `void` is always undefined.
const e: () => void = () => "s";
console.log(e());
const discard = (f: () => void): void => f();
console.log(discard(() => 1));

// Generic functions.
const identity = <T>(v: T): T => v;
const onX: (v: { x: number; y: string }) => X = identity;
const wrap = <T>(v: T): { value: T; more: string } => ({ value: v, more: "more" });
const less: <T>(v: T) => { value: T } = wrap;
console.log(onX(o), less(o));

// Recursive function types.
interface Stream { head: X; tail: () => Stream | undefined; }
interface LongStream { head: { x: number; y: string }; tail: () => LongStream | undefined; }
const long: LongStream = { head: o, tail: () => ({ head: o, tail: () => undefined }) };
const stream: Stream = long;
console.log(stream.head, stream.tail()?.head);

export {};

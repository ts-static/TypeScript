//// [tests/cases/static/staticConversionFunctions.ts] ////

//// [staticConversionFunctions.ts]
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


//// [staticConversionFunctions.js]
// A converted function converts its arguments and its result, and passes on only the declared arguments.
const o = { x: 1.0, y: "s" };
const make = () => o;
const makeX = __convert_1(make);
console.log(makeX(), { y: 5.0, ...makeX() });
const spreadInside = __convert_3((v) => ({ y: 5.0, ...v }));
console.log(spreadInside(o));
// Inside other values.
const table = __convert_6({ make, list: [make] });
console.log(table.make(), table.list[0]?.());
// Callbacks convert in the other direction.
const withCallback = (f) => f(__convert_2(o));
const callsBack = __convert_10((f) => f(o));
withCallback(v => console.log(v));
callsBack(v => console.log(v));
// An optional parameter that was dropped can't come back with another type.
const optional = (x, y) => y;
const without = __convert_13(optional);
const wrong = without;
console.log(wrong(1.0, 2.0));
const variadic = (...values) => BigInt(values.length);
const single = __convert_14(variadic);
const extra = single;
console.log(extra("a", 1.0));
// Rest parameters.
const rest = __convert_15((...values) => values);
console.log(rest(o, o));
// `void` is always undefined.
const e = __convert_17(() => "s");
console.log((v_1 => ((u) => u)(v_1))(e()));
const discard = (f) => f();
console.log((v_2 => ((u) => u)(v_2))(discard(__convert_18(() => 1.0))));
// Generic functions.
const identity = (v) => v;
const onX = __convert_19(identity);
const wrap = (v) => ({ value: v, more: "more" });
const less = __convert_21(wrap);
console.log(onX(o), less(o));
const long = { head: o, tail: () => ({ head: o, tail: () => undefined }) };
const stream = __convert_23(long);
console.log(stream.head, stream.tail()?.head);
function __convert_1(f) {
    return () => __convert_2(f());
}
function __convert_2(v) {
    return { x: v.x };
}
function __convert_3(f) {
    return a1 => __convert_5(f(__convert_4(a1)));
}
function __convert_4(v) {
    return { x: v.x };
}
function __convert_5(v) {
    return { y: v.y };
}
function __convert_6(v) {
    return { make: __convert_7(v.make), list: __convert_8(v.list) };
}
function __convert_7(f) {
    return () => __convert_2(f());
}
function __convert_8(v) {
    return v.map(__convert_9);
}
function __convert_9(f) {
    return () => __convert_2(f());
}
function __convert_10(f) {
    return a1 => f(__convert_11(a1));
}
function __convert_11(f) {
    return a1 => f(__convert_12(a1));
}
function __convert_12(v) {
    return { x: v.x };
}
function __convert_13(f) {
    return a1 => f(a1);
}
function __convert_14(f) {
    return a1 => f(a1);
}
function __convert_15(f) {
    return (...r) => f(...r.map(__convert_16));
}
function __convert_16(v) {
    return { x: v.x };
}
function __convert_17(f) {
    return () => { f(); };
}
function __convert_18(f) {
    return () => { f(); };
}
function __convert_19(f) {
    return a1 => __convert_20(f(a1));
}
function __convert_20(v) {
    return { x: v.x };
}
function __convert_21(f) {
    return a1 => __convert_22(f(a1));
}
function __convert_22(v) {
    return { value: v.value };
}
function __convert_23(v) {
    return { head: __convert_24(v.head), tail: __convert_25(v.tail) };
}
function __convert_24(v) {
    return { x: v.x };
}
function __convert_25(f) {
    return () => __convert_26(f());
}
function __convert_26(v) {
    return typeof v === "object" ? __convert_23(v) : v;
}
export {};

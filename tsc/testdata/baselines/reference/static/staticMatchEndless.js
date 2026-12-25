//// [tests/cases/static/staticMatchEndless.ts] ////

//// [staticMatchEndless.ts]
// The parts of these types never end. If the compiler can't find out which values fit, it must say so, and never emit a call of
// `match`, which doesn't exist at runtime.

// Every level of a conversion from `M` to `N` needs other code.
type Nested<T> = { v: T; n?: Nested<T[]> };
type N<T> = Nested<{ p: T }>;
type M<T> = Nested<{ p: T; more: bigint }>;

const other = (x: M<double> | string) => match(x, (m: N<double>) => "m", rest => "rest");
const inRecord = (x: { a: M<double> } | { a: string }) => match(x, (m: { a: N<double> }) => "m", rest => "rest");

// The last handler might cover what is left, which can't be found out.
const undecided = (x: M<double> | string) => match(x, (s: string) => "s", (m: N<double>) => "m");
const undecidedGeneric = <T>(x: M<T> | string) => match(x, (s: string) => "s", (m: N<T>) => "m");
// Nothing covers `null` in any case.
const uncovered = (x: M<double> | string | null) => match(x, (s: string) => "s", (m: N<double>) => "m");

// The type parameter has nothing to do with it, so this is an error without a use.
export const unrelated = <T>(x: M<double> | string, y: T) => match(x, (m: N<double>) => y, rest => y);

// With a type argument, the error is at the use.
const generic = <T>(x: { a: M<T> } | { a: string }) => match(x, (m: { a: N<T> }) => "m", rest => "rest");
generic<double>({ a: "" });

// Nothing uses this function, but it is emitted.
export const caller = <T>(y: T) => { generic<string>({ a: "" }); return y; };

// Only the labels of the functions tell these apart, which would have to be known in all parts.
type F<T> = { f: () => T; n?: F<T[]> };
type G = { f: () => string };
const byLabel = (x: F<double> | G) => match(x, (m: F<double>) => "F", rest => "G");

export {};


//// [staticMatchEndless.js]
// The parts of these types never end. If the compiler can't find out which values fit, it must say so, and never emit a call of
// `match`, which doesn't exist at runtime.
const other = (x) => match(x, (m) => "m", rest => "rest");
const inRecord = (x) => match(x, (m) => "m", rest => "rest");
// The last handler might cover what is left, which can't be found out.
const undecided = (x) => match(x, (s) => "s", (m) => "m");
const undecidedGeneric = (x) => match(x, (s) => "s", (m) => "m");
// Nothing covers `null` in any case.
const uncovered = (x) => match(x, (s) => "s", (m) => "m");
// The type parameter has nothing to do with it, so this is an error without a use.
export const unrelated = (x, y) => match(x, (m) => y, rest => y);
// With a type argument, the error is at the use.
const generic = (x) => match(x, (m) => "m", rest => "rest");
generic({ a: "" });
// Nothing uses this function, but it is emitted.
export const caller = (y) => { generic({ a: "" }); return y; };
const byLabel = (x) => match(x, (m) => "F", rest => "G");

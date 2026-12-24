// With `A = [double]`, the type of `all` mentions one argument, but it would return every argument that it gets. So it gets
// a wrapper when it becomes a value of a type with one parameter, because a later type can have more.

// @module: esnext

export {};

type One = (v: double) => [double];
type Two = (v: double, s: string) => [double];

const all = <A extends readonly double[]>(...values: A): A => values;
const callWithTwo = (f: One): [double] => { const g: Two = f; return g(1.5, "hidden"); };

const f: One = all;
const instantiated = all<[double]>;
console.log(callWithTwo(f), callWithTwo(all), callWithTwo((all)), callWithTwo(all<[double]>), callWithTwo(instantiated));

// Inside other values
const record: { f: One } = { f: all };
const inferred = { f: instantiated };
const fromInferred: { f: One } = inferred;
const list: One[] = [all, instantiated];
console.log(callWithTwo(record.f), callWithTwo(fromInferred.f), list.map(callWithTwo));

// Through generic functions
const identity = <T,>(v: T): T => v;
console.log(callWithTwo(identity<One>(all)), callWithTwo(identity(instantiated)), callWithTwo(identity<{ f: One }>({ f: all }).f));
const callGeneric = <T,>(v: T, f: (v: T) => [T]): [T] => { const g: (v: T, s: string) => [T] = f; return g(v, "hidden"); };
console.log(callGeneric(1.5, all), callGeneric(1.5, instantiated));
const others = <A extends readonly double[]>(first: double, ...values: A): A => values;
const noOthers: (v: double) => [] = others;
const noOthersWithTwo: (v: double, s: string) => [] = noOthers;
console.log(noOthersWithTwo(1.5, "hidden"));

// No wrapper is needed as long as the function stays generic.
const same: <A extends readonly double[]>(...values: A) => A = all;
const variadic: (...values: double[]) => double[] = all;
console.log(all(1.5, 2.5), same(1.5, 2.5), variadic(1.5, 2.5));

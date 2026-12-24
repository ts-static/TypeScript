//// [tests/cases/static/staticHiddenArguments.ts] ////

//// [staticHiddenArguments.ts]
// With `A = [double]`, the type of `all` mentions one argument, but it would return every argument that it gets. So it gets
// a wrapper when it becomes a value of a type with one parameter, because a later type can have more.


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


//// [staticHiddenArguments.js]
// With `A = [double]`, the type of `all` mentions one argument, but it would return every argument that it gets. So it gets
// a wrapper when it becomes a value of a type with one parameter, because a later type can have more.
const all = (...values) => values;
const callWithTwo = (f) => { const g = f; return g(1.5, "hidden"); };
const f = __convert_1(all);
const instantiated = all;
console.log(callWithTwo(f), callWithTwo(__convert_1(all)), callWithTwo(__convert_1((all))), callWithTwo(__convert_2(all)), callWithTwo(__convert_3(instantiated)));
// Inside other values
const record = __convert_4({ f: all });
const inferred = { f: instantiated };
const fromInferred = __convert_6(inferred);
const list = __convert_7([__label_1(all, 0), __label_1(instantiated, 1)]);
console.log(callWithTwo(record.f), callWithTwo(fromInferred.f), list.map(callWithTwo));
// Through generic functions
const identity = (v) => v;
console.log(callWithTwo(identity(__convert_1(all))), callWithTwo(__convert_3(identity(instantiated))), callWithTwo(identity(__convert_9({ f: all })).f));
const callGeneric = (v, f) => { const g = f; return g(v, "hidden"); };
console.log(callGeneric(1.5, __convert_10(all)), callGeneric(1.5, __convert_11(instantiated)));
const others = (first, ...values) => values;
const noOthers = __convert_12(others);
const noOthersWithTwo = noOthers;
console.log(noOthersWithTwo(1.5, "hidden"));
// No wrapper is needed as long as the function stays generic.
const same = all;
const variadic = all;
console.log(all(1.5, 2.5), same(1.5, 2.5), variadic(1.5, 2.5));
function __convert_1(f) {
    return a1 => f(a1);
}
function __convert_2(f) {
    return a1 => f(a1);
}
function __convert_3(f) {
    return a1 => f(a1);
}
function __convert_4(v) {
    return { f: __convert_5(v.f) };
}
function __convert_5(f) {
    return a1 => f(a1);
}
function __convert_6(v) {
    return { f: __convert_3(v.f) };
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_7(v) {
    return v.map(__convert_8);
}
function __convert_8(f) {
    return a1 => f(a1);
}
function __convert_9(v) {
    return { f: __convert_5(v.f) };
}
function __convert_10(f) {
    return a1 => f(a1);
}
function __convert_11(f) {
    return a1 => f(a1);
}
function __convert_12(f) {
    return a1 => f(a1);
}
export {};

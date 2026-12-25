//// [tests/cases/static/staticVersionTypeofLabels.ts] ////

//// [staticVersionTypeofLabels.ts]
// `typeof get<T>` in a type whose parts never end. In `lift`, the result of `get` can need another label for some type arguments, so
// the function needs a version for them, as if the type of the function were written out.

const get = <V>(): V | null => null;
type Get<V> = typeof get<V>;
type Written<V> = () => V | null;
type Chain<T> = { next: Chain<T[]> | null; get: Get<(() => string) | T> };
type WrittenChain<T> = { next: WrittenChain<T[]> | null; get: Written<(() => string) | T> };

const lift = <T>(value: { next: null; get: () => T }): Chain<T> => value;
const liftWritten = <T>(value: { next: null; get: () => T }): WrittenChain<T> => value;

// The labels of these functions have the opposite order in the chains.
type Either = (() => bigint) | (() => string);
const getBigint: () => Either = () => () => 1n;
const show = (found: (() => string) | (() => bigint) | null): string =>
    match(found, (f: () => string) => "string " + f(), (f: () => bigint) => `bigint ${f()}`, _ => "null");
console.log(show(lift<Either>({ next: null, get: getBigint }).get()));
console.log(show(liftWritten<Either>({ next: null, get: getBigint }).get()));


//// [staticVersionTypeofLabels.js]
// `typeof get<T>` in a type whose parts never end. In `lift`, the result of `get` can need another label for some type arguments, so
// the function needs a version for them, as if the type of the function were written out.
const get = () => null;
const lift = (value) => value;
const lift_1 = (value) => __convert_1(value);
const liftWritten = (value) => value;
const liftWritten_1 = (value) => __convert_4(value);
const getBigint = __convert_7(() => () => 1n);
const show = (found) => typeof found === "function" && found.label === 0 ? ((f) => "string " + f())(found) : typeof found === "function" ? ((f) => `bigint ${f()}`)(found) : (_ => "null")(found);
console.log(show(lift_1({ next: null, get: getBigint }).get()));
console.log(show(liftWritten_1({ next: null, get: getBigint }).get()));
function __convert_1(v) {
    return { next: v.next, get: __convert_2(v.get) };
}
function __convert_2(f) {
    return () => __convert_3(f());
}
function __convert_3(v) {
    return v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_4(v) {
    return { next: v.next, get: __convert_5(v.get) };
}
function __convert_5(f) {
    return () => __convert_6(f());
}
function __convert_6(v) {
    return v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
function __convert_7(f) {
    return () => __label_1(f(), 0);
}
export {};

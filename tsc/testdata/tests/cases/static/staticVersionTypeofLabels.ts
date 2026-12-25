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

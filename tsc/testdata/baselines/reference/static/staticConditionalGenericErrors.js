//// [tests/cases/static/staticConditionalGenericErrors.ts] ////

//// [staticConditionalGenericErrors.ts]
// A conditional type that is distributed over the members of `T` has no values if `T` is `never`.
type Each<T> = T extends string ? 1 : 2;
const a1 = <T>(): T extends string ? 1 : 1 => 1;
const a2 = <T extends string>(): Each<T> => 1;
const a3 = <T>(v: { a: 1 }): { a: T extends string ? 1 : 1 } => v;

// Two conditions about different types can have different answers
type IsText<T> = [T] extends [string] ? 1 : 2;
const b1 = <T, U extends T>(x: IsText<T>): IsText<U> => x;
const b2 = <T, U extends T>(x: IsText<U>): IsText<T> => x;
const b3 = <T, U extends T>(x: Each<T>): Each<U> => x;

// Only one of them is distributed
type OfA<X extends { a: string | bigint }> = X["a"] extends string ? 1 : 2;
const c1 = <T extends string | bigint>(x: OfA<{ a: T }>): Each<T> => x;
const c2 = <T extends string | bigint>(x: Each<T>): OfA<{ a: T }> => x;


//// [staticConditionalGenericErrors.js]
const a1 = () => 1n;
const a2 = () => 1n;
const a3 = (v) => v;
const b1 = (x) => x;
const b2 = (x) => x;
const b3 = (x) => x;
const c1 = (x) => x;
const c2 = (x) => x;
export {};

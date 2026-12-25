//// [tests/cases/static/staticConditionalGeneric.ts] ////

//// [staticConditionalGeneric.ts]
// Values of conditional types that depend on a type parameter.
type IsText<T> = [T] extends [string] ? 1 : 2;
type Each<T> = T extends string ? 1 : 2;

const same = <T>(x: IsText<T>): IsText<T> => x;
const sameEach = <T>(x: Each<T>): Each<T> => x;
console.log(same<string>(1), sameEach<string | bigint>(2));
const wider = <T>(x: IsText<T>): 1 | 2 => x;
const widerEach = <T>(x: Each<T>): 1 | 2 => x;
console.log(wider<bigint>(2), widerEach<bigint>(2));
const results = <T>(x: Each<T>): T extends string ? 1 | 3 : 2 | 4 => x;
console.log(results<string>(1));
const both = <T>(): [T] extends [string] ? 1 : 1 => 1;
console.log(both<never>());

// With type arguments, the results are known
type Kind<T> = { v: T extends string ? "s" : "n"; w: T };
const convert = (x: Kind<"a">): Kind<string> => x;
console.log(convert({ v: "s", w: "a" }));


//// [staticConditionalGeneric.js]
const same = (x) => x;
const sameEach = (x) => x;
console.log(same(1n), sameEach(2n));
const wider = (x) => x;
const widerEach = (x) => x;
console.log(wider(2n), widerEach(2n));
const results = (x) => x;
console.log(results(1n));
const both = () => 1n;
console.log(both());
const convert = (x) => x;
console.log(convert({ v: "s", w: "a" }));
export {};

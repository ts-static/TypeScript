//// [tests/cases/static/staticSymbolErrors.ts] ////

//// [staticSymbolErrors.ts]
// The iterator of an array or string changes with every call of `next`, but values never change. So a program can't get one.

const makeCounter = (): () => bigint | undefined => {
    const iterator = [1, 2, 3][Symbol.iterator]();
    return () => iterator.next().value;
};
const letters = "abc"[Symbol.iterator]();

// Other ways to the same symbol
const S = Symbol;
const { iterator } = Symbol;
const record = { Symbol };
const { [Symbol.iterator]: method } = [1];
type Key = typeof Symbol.iterator;
const viaGlobal = globalThis.Symbol;

// An iterable of the program's own
const own = { [Symbol.iterator]: () => 1 };
interface Own { [Symbol.iterator]: () => bigint; }

// The name itself is free.
const shadowed = (Symbol: { iterator: string }): string => Symbol.iterator;
const property = { Symbol: "p" }.Symbol;

export {};


//// [staticSymbolErrors.js]
// The iterator of an array or string changes with every call of `next`, but values never change. So a program can't get one.
const makeCounter = () => {
    const iterator = [1n, 2n, 3n][Symbol.iterator]();
    return () => iterator.next().value;
};
const letters = "abc"[Symbol.iterator]();
// Other ways to the same symbol
const S = Symbol;
const { iterator } = Symbol;
const record = { Symbol };
const { [Symbol.iterator]: method } = [1n];
const viaGlobal = globalThis.Symbol;
// An iterable of the program's own
const own = { [Symbol.iterator]: () => 1n };
// The name itself is free.
const shadowed = (Symbol) => Symbol.iterator;
const property = { Symbol: "p" }.Symbol;
export {};

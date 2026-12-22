// A file that isn't a module can't add to the library's types, or define types that the compiler looks up.

// @module: esnext

// @filename: script.ts
interface String { foo: number; }
interface Array<T> { first: T; }
interface ImportMeta { foo: number; }
interface Own { a: number; }

// @filename: main.ts
interface Number { ownNumber: number; }
const n: Number = { ownNumber: 1 };
const own: Own = { a: 1 };
console.log("a".foo, [1].first, import.meta.foo, n, own);
export {};

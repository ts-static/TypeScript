// A file that isn't a module can't add to the library's types, or define types that the compiler looks up.

// @module: esnext

// @filename: script.ts
interface String { foo: double; }
interface Array<T> { first: T; }
interface ImportMeta { foo: double; }
interface Own { a: double; }

// @filename: main.ts
interface Number { ownNumber: double; }
const n: Number = { ownNumber: 1.0 };
const own: Own = { a: 1.0 };
console.log("a".foo, [1].first, import.meta.foo, n, own);
export {};

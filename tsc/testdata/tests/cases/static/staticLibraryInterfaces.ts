// A program can't add to the library's types, or define types that the compiler looks up.

// @module: esnext

// @filename: other.ts
interface String { foo: double; }
interface Array<T> { first: T; }
interface Error { code: string; }
interface Own { a: double; }

// @filename: global.ts
declare global {
    interface ImportMeta { foo: double; }
}

// @filename: main.ts
interface Number { ownNumber: double; }
interface Error { message: string; }
const n: Number = { ownNumber: 1.0 };
const e: Error = { message: "a record" };
const own: Own = { a: 1.0 };
console.log("a".foo, [1].first, import.meta.foo, n, e, own);

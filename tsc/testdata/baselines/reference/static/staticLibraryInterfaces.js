//// [tests/cases/static/staticLibraryInterfaces.ts] ////

//// [script.ts]
interface String { foo: number; }
interface Array<T> { first: T; }
interface ImportMeta { foo: number; }
interface Own { a: number; }

//// [main.ts]
interface Number { ownNumber: number; }
const n: Number = { ownNumber: 1 };
const own: Own = { a: 1 };
console.log("a".foo, [1].first, import.meta.foo, n, own);
export {};


//// [script.js]
"use strict";
//// [main.js]
const n = { ownNumber: 1 };
const own = { a: 1 };
console.log("a".foo, [1].first, import.meta.foo, n, own);
export {};

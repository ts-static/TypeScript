//// [tests/cases/static/staticLibraryInterfaces.ts] ////

//// [script.ts]
interface String { foo: double; }
interface Array<T> { first: T; }
interface ImportMeta { foo: double; }
interface Own { a: double; }

//// [main.ts]
interface Number { ownNumber: double; }
const n: Number = { ownNumber: 1.0 };
const own: Own = { a: 1.0 };
console.log("a".foo, [1].first, import.meta.foo, n, own);
export {};


//// [script.js]
"use strict";
//// [main.js]
const n = { ownNumber: 1.0 };
const own = { a: 1.0 };
console.log("a".foo, [1n].first, import.meta.foo, n, own);
export {};

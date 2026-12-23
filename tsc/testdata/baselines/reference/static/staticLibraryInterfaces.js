//// [tests/cases/static/staticLibraryInterfaces.ts] ////

//// [other.ts]
interface String { foo: double; }
interface Array<T> { first: T; }
interface Error { code: string; }
interface Own { a: double; }

//// [global.ts]
declare global {
    interface ImportMeta { foo: double; }
}

//// [main.ts]
interface Number { ownNumber: double; }
interface Error { message: string; }
const n: Number = { ownNumber: 1.0 };
const e: Error = { message: "a record" };
const own: Own = { a: 1.0 };
console.log("a".foo, [1].first, import.meta.foo, n, e, own);


//// [other.js]
export {};
//// [global.js]
export {};
//// [main.js]
const n = { ownNumber: 1.0 };
const e = { message: "a record" };
const own = { a: 1.0 };
console.log("a".foo, [1n].first, import.meta.foo, n, e, own);
export {};

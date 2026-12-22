//// [tests/cases/static/staticForeignFiles.ts] ////

//// [package.json]
{ "name": "pkg", "version": "1.0.0", "types": "index.d.ts" }

//// [index.d.ts]
export declare const fromPackage: string;

//// [declared.d.ts]
export declare const declared: string;

//// [data.json]
{ "value": 1 }

//// [own.ts]
export const own = "own";

//// [main.ts]
/// <reference lib="dom" />
import { fromPackage } from "pkg";
import { declared } from "./declared.js";
import data from "./data.json";
import { own } from "./own.js";

console.log(fromPackage, declared, data.value, own);


//// [own.js]
export const own = "own";
//// [main.js]
/// <reference lib="dom" />
import { fromPackage } from "pkg";
import { declared } from "./declared.js";
import data from "./data.json";
import { own } from "./own.js";
console.log(fromPackage, declared, data.value, own);

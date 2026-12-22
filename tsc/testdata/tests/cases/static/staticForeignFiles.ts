// @moduleResolution: bundler
// @resolveJsonModule: true
// @noImplicitReferences: true

// @filename: /.src/node_modules/pkg/package.json
{ "name": "pkg", "version": "1.0.0", "types": "index.d.ts" }

// @filename: /.src/node_modules/pkg/index.d.ts
export declare const fromPackage: string;

// @filename: /.src/declared.d.ts
export declare const declared: string;

// @filename: /.src/data.json
{ "value": 1 }

// @filename: /.src/own.ts
export const own = "own";

// @filename: /.src/main.ts
/// <reference lib="dom" />
import { fromPackage } from "pkg";
import { declared } from "./declared.js";
import data from "./data.json";
import { own } from "./own.js";

console.log(fromPackage, declared, data.value, own);

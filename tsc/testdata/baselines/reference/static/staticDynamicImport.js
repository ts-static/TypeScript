//// [tests/cases/static/staticDynamicImport.ts] ////

//// [other.ts]
export const a = 1;

//// [main.ts]
import("./other.js");
import.defer("./other.js");
export {};


//// [other.js]
export const a = 1n;
//// [main.js]
import("./other.js");
import.defer("./other.js");
export {};

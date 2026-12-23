//// [tests/cases/static/staticTypeError.ts] ////

//// [staticTypeError.ts]
// A program with errors is not run, so this has no program output.
const text: string = 1;
console.log(text);


//// [staticTypeError.js]
"use strict";
// A program with errors is not run, so this has no program output.
const text = 1n;
console.log(text);

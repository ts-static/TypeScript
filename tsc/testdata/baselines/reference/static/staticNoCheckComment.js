//// [tests/cases/static/staticNoCheckComment.ts] ////

//// [staticNoCheckComment.ts]
// @ts-nocheck
const a: number = "s";
console.log(a);


//// [staticNoCheckComment.js]
"use strict";
// @ts-nocheck
const a = "s";
console.log(a);

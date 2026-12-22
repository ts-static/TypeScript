//// [tests/cases/static/staticPanic.ts] ////

//// [staticPanic.ts]
// A program that stops itself records what it printed and how it ended.
console.log("before");
throw "stopped";


//// [staticPanic.js]
"use strict";
// A program that stops itself records what it printed and how it ended.
console.log("before");
throw "stopped";

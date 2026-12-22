//// [tests/cases/static/staticImpliesStrictOptions.ts] ////

//// [staticImpliesStrictOptions.ts]
// "static" turns on noUncheckedIndexedAccess and exactOptionalPropertyTypes, which "strict" does not.
const xs = ["a"];
const first: string = xs[0];

const optional: { readonly name?: string } = { name: undefined };

console.log(first, optional);


//// [staticImpliesStrictOptions.js]
"use strict";
// "static" turns on noUncheckedIndexedAccess and exactOptionalPropertyTypes, which "strict" does not.
const xs = ["a"];
const first = xs[0];
const optional = { name: undefined };
console.log(first, optional);

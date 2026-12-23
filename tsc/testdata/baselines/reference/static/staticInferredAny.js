//// [tests/cases/static/staticInferredAny.ts] ////

//// [implicit.ts]
const f = (x) => x;
const g = [];
const h = g[0];
const i = () => i();
const { missing } = {};
const j = 1;
j();
({ x: 1 })();
new j();

// A type parameter that can't be inferred.
//// [parameters.ts]
const none = <T>(v?: T): T | undefined => v;
const list = <T>(): T[] => [];
const callback = <T>(f: (x: T) => void): double => 1;
const pair = <A, B>(a: A, b?: B): [A, B | undefined] => [a, b];
const unused = <T>(): double => 1;
none();
const a = list();
callback(x => { const y = x; });
pair(1);
console.log(unused());

const text: string[] = list();
const constrained = <T extends { x: double }>(v?: T): T | undefined => v;
const withDefault = <T = string>(v?: T): T | undefined => v;
console.log(none(1), none<string>(), list<double>(), callback((x: double) => {}), pair(1, "s"), text);
console.log(constrained(), withDefault());

// Inside another type. Nothing else reports this one.
//// [nested.ts]
function rest({ prop = {}, ...others }) { return prop; }
export const viaRest = rest({ prop: {} });

// `any` in another file is reported only there.
//// [imported.ts]
export const missingName = notDefined;
//// [importing.ts]
import { missingName } from "./imported.js";
console.log(missingName, missingName.x, [missingName]);

// `unknown` from the library.
//// [library.ts]
type Parameters<F> = F extends (...values: infer A) => infer R ? A : never;
const values: Parameters<typeof console.log> = [1];
const first = values[0];
const print = console.log;
print(1);
export {};


//// [implicit.js]
"use strict";
const f = (x) => x;
const g = [];
const h = g[0];
const i = () => i();
const { missing } = {};
const j = 1n;
j();
({ x: 1n })();
new j();
// A type parameter that can't be inferred.
//// [parameters.js]
"use strict";
const none = (v) => v;
const list = () => [];
const callback = (f) => 1;
const pair = (a, b) => [a, b];
const unused = () => 1;
none();
const a = list();
callback(x => { const y = x; });
pair(1n);
console.log(unused());
const text = list();
const constrained = (v) => v;
const withDefault = (v) => v;
console.log(none(1n), none(), list(), callback((x) => { }), pair(1n, "s"), text);
console.log(constrained(), withDefault());
// Inside another type. Nothing else reports this one.
//// [nested.js]
function rest({ prop = {}, ...others }) { return prop; }
export const viaRest = rest({ prop: {} });
// `any` in another file is reported only there.
//// [imported.js]
export const missingName = notDefined;
//// [importing.js]
import { missingName } from "./imported.js";
console.log(missingName, missingName.x, [missingName]);
// `unknown` from the library.
//// [library.js]
const values = [1n];
const first = values[0];
const print = console.log;
print(1n);
export {};

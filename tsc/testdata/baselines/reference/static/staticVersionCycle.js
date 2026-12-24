//// [tests/cases/static/staticVersionCycle.ts] ////

//// [even.ts]
import { odd } from "./odd.js";
export const name = "even";
export const even = <T>(v: T, n: bigint): string => n === 0 ? match(v, (f: () => string) => name + f(), rest => name) : odd(v, n - 1);

//// [odd.ts]
import { even } from "./even.js";
export const name = "odd";
export const odd = <T>(v: T, n: bigint): string => n === 0 ? match(v, (f: () => string) => name + f(), rest => name) : even(v, n - 1);

//// [main.ts]
import { even } from "./even.js";
import { odd } from "./odd.js";
console.log(even(() => "f", 1), odd(() => "f", 1), even("s", 2), odd(1.5, 2));


//// [odd.js]
import { even } from "./even.js";
export const name = "odd";
export const odd = () => { };
export { even as __even };
//// [even.js]
import { odd } from "./odd.js";
export const name = "even";
export const even = () => { };
export { odd as __odd };
//// [main.js]
import { even } from "./even.js";
import { odd } from "./odd.js";
import { name as name_1 } from "./even.js";
import { name as name_2 } from "./odd.js";
console.log(even_1(() => "f", 1n), odd_1(() => "f", 1n), even_2("s", 2n), odd_2(1.5, 2n));
function even_1(v, n) { return n === 0n ? (f => name_1 + f())(v) : odd_1(v, n - 1n); }
function odd_1(v, n) { return n === 0n ? (f => name_2 + f())(v) : even_1(v, n - 1n); }
function even_2(v, n) { return n === 0n ? (rest => name_1)(v) : odd_2(v, n - 1n); }
function odd_2(v, n) { return n === 0n ? (rest => name_2)(v) : even_2(v, n - 1n); }

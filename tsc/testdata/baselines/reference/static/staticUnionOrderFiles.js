//// [tests/cases/static/staticUnionOrderFiles.ts] ////

//// [types.ts]
export type A = { n: double };
export type B = { n: bigint };
export type AB = A | B;
export type BA = B | A;
export const o: { n: 1 } = { n: 1 }; // Belongs to both
export const pick = (b: boolean, v: A, w: B) => b ? w : v;

//// [one.ts]
import { A, B, BA, AB, o } from "./types.js";
export const ba: BA = o;
export const ab: AB = o;
export const direct: (B | A)[] = [o];

//// [two.ts]
import { A, B, AB, BA, o } from "./types.js";
export const ab: AB = o;
export const ba: BA = o;
export const direct: (A | B)[] = [o];

//// [main.ts]
import * as one from "./one.js";
import * as two from "./two.js";
import { pick, o } from "./types.js";
const picked: typeof pick extends (...args: infer P) => infer R ? R : string = o;
console.log(one.ab, one.ba, one.direct, two.ab, two.ba, two.direct, picked);


//// [types.js]
export const o = { n: 1n }; // Belongs to both
export const pick = (b, v, w) => b ? w : v;
//// [one.js]
import { o } from "./types.js";
export const ba = o;
export const ab = __convert_1(o);
export const direct = [o];
function __convert_1(v) {
    return { n: Number(v.n) };
}
//// [two.js]
import { o } from "./types.js";
export const ab = __convert_1(o);
export const ba = o;
export const direct = [__convert_1(o)];
function __convert_1(v) {
    return { n: Number(v.n) };
}
//// [main.js]
import * as one from "./one.js";
import * as two from "./two.js";
import { o } from "./types.js";
const picked = o;
console.log(one.ab, one.ba, one.direct, two.ab, two.ba, two.direct, picked);

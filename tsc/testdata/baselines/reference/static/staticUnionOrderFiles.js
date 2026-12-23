//// [tests/cases/static/staticUnionOrderFiles.ts] ////

//// [types.ts]
export interface A { x: double; }
export interface B { y: string; }
export type AB = A | B;
export type BA = B | A;
export const o = { x: 1.0, y: "s" };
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
export const o = { x: 1.0, y: "s" };
export const pick = (b, v, w) => b ? w : v;
//// [one.js]
import { o } from "./types.js";
export const ba = __convert_1(o);
export const ab = __convert_2(o);
export const direct = __convert_3([o]);
function __convert_1(v) {
    return { y: v.y };
}
function __convert_2(v) {
    return { x: v.x };
}
function __convert_3(v) {
    return v.map(__convert_1);
}
//// [two.js]
import { o } from "./types.js";
export const ab = __convert_1(o);
export const ba = __convert_2(o);
export const direct = __convert_3([o]);
function __convert_1(v) {
    return { x: v.x };
}
function __convert_2(v) {
    return { y: v.y };
}
function __convert_3(v) {
    return v.map(__convert_1);
}
//// [main.js]
import * as one from "./one.js";
import * as two from "./two.js";
import { o } from "./types.js";
const picked = __convert_1(o);
console.log(one.ab, one.ba, one.direct, two.ab, two.ba, two.direct, picked);
function __convert_1(v) {
    return { y: v.y };
}

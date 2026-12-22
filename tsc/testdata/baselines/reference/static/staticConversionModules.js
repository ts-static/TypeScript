//// [tests/cases/static/staticConversionModules.ts] ////

//// [shapes.ts]
import { origin } from "./main.js";
export interface Point { x: double; y: double; }
export interface Named extends Point { name: string; }
export const start: Named = { x: 1.0, y: 2.0, name: "start" };
export const toPoint = (): Point => start;
export const later = (): Point => origin();

//// [main.ts]
import { start, toPoint, later, type Named, type Point } from "./shapes.js";
import * as shapes from "./shapes.js";
const local: Point = start;
export function origin(): Named { return { x: 0.0, y: 0.0, name: "origin" }; }
const list: Point[] = [start, shapes.start];
const holder: { start: Point } = { start };
export default local;
console.log(local, toPoint(), later(), list, holder);


//// [main.js]
import { start, toPoint, later } from "./shapes.js";
import * as shapes from "./shapes.js";
const local = __convert_1(start);
export function origin() { return { x: 0.0, y: 0.0, name: "origin" }; }
const list = __convert_2([start, shapes.start]);
const holder = __convert_3({ start });
export default local;
console.log(local, toPoint(), later(), list, holder);
function __convert_1(v) {
    return { x: v.x, y: v.y };
}
function __convert_2(v) {
    return v.map(__convert_1);
}
function __convert_3(v) {
    return { start: __convert_1(v.start) };
}
//// [shapes.js]
import { origin } from "./main.js";
export const start = { x: 1.0, y: 2.0, name: "start" };
export const toPoint = () => __convert_1(start);
export const later = () => __convert_1(origin());
function __convert_1(v) {
    return { x: v.x, y: v.y };
}

// Conversions of imported values, and of values that are used before the end of their file has run.

// @filename: shapes.ts
import { origin } from "./main.js";
export interface Point { x: double; y: double; }
export interface Named extends Point { name: string; }
export const start: Named = { x: 1.0, y: 2.0, name: "start" };
export const toPoint = (): Point => start;
export const later = (): Point => origin();

// @filename: main.ts
import { start, toPoint, later, type Named, type Point } from "./shapes.js";
import * as shapes from "./shapes.js";
const local: Point = start;
export function origin(): Named { return { x: 0.0, y: 0.0, name: "origin" }; }
const list: Point[] = [start, shapes.start];
const holder: { start: Point } = { start };
export default local;
console.log(local, toPoint(), later(), list, holder);

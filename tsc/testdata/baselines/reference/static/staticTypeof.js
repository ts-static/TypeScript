//// [tests/cases/static/staticTypeof.ts] ////

//// [errors.ts]
const value: double | string = "s";
const show = (v: string) => v;

const kind = typeof value;
typeof value;
typeof value === "string";
"string" !== typeof value;
(typeof (value)) === ("string");
typeof value === `string`;
typeof value === kind;
typeof value === typeof kind;
typeof typeof value;
typeof value + "s";
show(typeof value);
const inValues = { kind: typeof value, list: [typeof value], text: `${typeof value}` };
const byDefault = (v: double, k = typeof v) => k;
const generic = <T>(v: T) => typeof v;
if (typeof value === "string" && value === "s") show(value);
switch (typeof value) {
    case "string": break;
}
match(typeof value, (s: string) => typeof s);
typeof missing;

// The names of the kinds are those of JavaScript.
const old = (v: double | string): double => typeof v === "number" ? v : 1.0;
const double = (v: double | string) => typeof v === "double";
export {};

//// [types.ts]
export const point = { x: 1.0, tags: ["a"] };
export const add = (p: typeof point, x: typeof point.x): typeof point => ({ ...p, x: p.x + x });

//// [uses.ts]
import { add, point } from "./types.js";
type Add = typeof add;
type Tags = (typeof point)["tags"];
type Module = typeof import("./types.js");
type Key = keyof typeof point;
const other: Add = add;
const tags: Tags = point.tags;
const key: Key = "x";
const x: Module["point"]["x"] = other(point, 1.5).x;
const matched = (v: typeof point | string) => match(v, (p: typeof point) => p.x, s => s);
export const result = { tags, key, x, matched: matched(point) };


//// [errors.js]
const value = "s";
const show = (v) => v;
const kind = typeof value;
typeof value;
typeof value === "string";
"string" !== typeof value;
(typeof (value)) === ("string");
typeof value === `string`;
typeof value === kind;
typeof value === typeof kind;
typeof typeof value;
typeof value + "s";
show(typeof value);
const inValues = { kind: typeof value, list: [typeof value], text: `${typeof value}` };
const byDefault = (v, k = typeof v) => k;
const generic = (v) => typeof v;
if (typeof value === "string" && value === "s")
    show(value);
switch (typeof value) {
    case "string": break;
}
(v_1 => ((s) => typeof s)(v_1))(typeof value);
typeof missing;
// The names of the kinds are those of JavaScript.
const old = (v) => typeof v === "number" ? v : 1.0;
const double = (v) => typeof v === "double";
export {};
//// [types.js]
export const point = { x: 1.0, tags: ["a"] };
export const add = (p, x) => ({ ...p, x: p.x + x });
//// [uses.js]
import { add, point } from "./types.js";
const other = add;
const tags = point.tags;
const key = "x";
const x = other(point, 1.5).x;
const matched = (v) => typeof v === "object" ? ((p) => p.x)(v) : (s => s)(v);
export const result = { tags, key, x, matched: matched(point) };

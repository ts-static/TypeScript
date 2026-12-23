// `match` is the only way to test the kind of a value, so there is no `typeof v`. As a type, `typeof x` stays.

// @filename: errors.ts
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

// @filename: types.ts
export const point = { x: 1.0, tags: ["a"] };
export const add = (p: typeof point, x: typeof point.x): typeof point => ({ ...p, x: p.x + x });

// @filename: uses.ts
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

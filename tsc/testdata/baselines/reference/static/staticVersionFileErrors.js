//// [tests/cases/static/staticVersionFileErrors.ts] ////

//// [a.ts]
export const show = <T>(v: T): string => match(v, (f: () => string) => f(), rest => "other");
export const once = <T>(v: T): string => match(v, (s: string) => s, rest => "other");
export const isT = <T>(v: string, w: T): string => match(v, (t: T) => "T", rest => "rest");
export const count = <T>(j: Json, n: bigint): bigint => match(j, (x: T) => n, rest => count<{ inner: T }>(rest, n + 1));

//// [harmless.ts]
export const once = <T>(v: T): string => match(v, (s: string) => s, rest => "other");

//// [outer.ts]
export * as inner from "./a.js";

//// [b.ts]
import { show, once, isT, count } from "./a.js";
import * as a from "./a.js";
import * as harmless from "./harmless.js";
import * as outer from "./outer.js";

// Stored while still generic.
const tools = { show, once };
const stored = a.show;

// A module that is used as a value stores its functions.
const { show: taken } = a;
const all = a;
console.log(a["show"]("s"));
const inner = outer.inner;
const nested = outer;
const { once: fine } = harmless;
console.log(fine("s"), outer.inner.show("s"));

// There is no test for this type argument.
console.log(isT<`a${string}`>("s", "a"), isT("s", "a"));

// The file of `count` has the error.
console.log(count<string>("s", 0));
const through = <T>(j: Json): bigint => count<T>(j, 0);

//// [ping.ts]
import { pong } from "./pong.js";
export const ping = <T>(j: Json): string => match(j, (x: T) => "ping", rest => pong<T[]>(rest));

//// [pong.ts]
import { ping } from "./ping.js";
export const pong = <T>(j: Json): string => match(j, (x: T) => "pong", rest => ping<{ inner: T }>(rest));


//// [a.js]
export const show = () => { };
export const once = (v) => typeof v === "string" ? ((s) => s)(v) : (rest => "other")(v);
export const isT = () => { };
export const count = () => { };
//// [harmless.js]
export const once = (v) => typeof v === "string" ? ((s) => s)(v) : (rest => "other")(v);
//// [outer.js]
import * as inner_1 from "./a.js";
export { inner_1 as inner };
//// [b.js]
import { show, once, isT, count } from "./a.js";
import * as a from "./a.js";
import * as harmless from "./harmless.js";
import * as outer from "./outer.js";
import { count as count_2 } from "./a.js";
// Stored while still generic.
const tools = { show, once };
const stored = a.show;
// A module that is used as a value stores its functions.
const { show: taken } = a;
const all = a;
console.log(a["show"]("s"));
const inner = outer.inner;
const nested = outer;
const { once: fine } = harmless;
console.log(fine("s"), show_1("s"));
// There is no test for this type argument.
console.log(isT_1("s", "a"), isT_2("s", "a"));
// The file of `count` has the error.
console.log(count_1("s", 0n));
const through = () => { };
function show_1(v) { return (rest => "other")(v); }
function isT_1(v, w) { return /^a[^]*$/.test(v) ? (t => "T")(v) : (rest => "rest")(v); }
function isT_2(v, w) { return (t => "T")(v); }
function count_1(j, n) { return match(j, x => n, rest => count_2(rest, n + 1n)); }
//// [pong.js]
import { ping } from "./ping.js";
export const pong = () => { };
export { ping as __ping };
//// [ping.js]
import { pong } from "./pong.js";
export const ping = () => { };
export { pong as __pong };

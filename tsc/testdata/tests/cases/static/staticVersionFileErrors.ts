// The errors of versions that cross files.

// @filename: a.ts
export const show = <T>(v: T): string => match(v, (f: () => string) => f(), rest => "other");
export const once = <T>(v: T): string => match(v, (s: string) => s, rest => "other");
export const isT = <T>(v: string, w: T): string => match(v, (t: T) => "T", rest => "rest");
export const count = <T>(j: Json, n: bigint): bigint => match(j, (x: T) => n, rest => count<{ inner: T }>(rest, n + 1));

// @filename: harmless.ts
export const once = <T>(v: T): string => match(v, (s: string) => s, rest => "other");

// @filename: outer.ts
export * as inner from "./a.js";

// @filename: b.ts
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

// @filename: ping.ts
import { pong } from "./pong.js";
export const ping = <T>(j: Json): string => match(j, (x: T) => "ping", rest => pong<T[]>(rest));

// @filename: pong.ts
import { ping } from "./ping.js";
export const pong = <T>(j: Json): string => match(j, (x: T) => "pong", rest => ping<{ inner: T }>(rest));

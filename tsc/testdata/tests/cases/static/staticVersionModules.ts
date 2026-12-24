// The copies in and from CommonJS modules, and in another directory.
// @module: nodenext

// @filename: lib/first.mts
const prefix = "first ";
const plain = (): string => prefix;
export const first = <T,>(v: T): string => match(v, (f: () => string) => plain() + prefix + f(), rest => plain());

// @filename: second.cts
import { first } from "./lib/first.mjs";
import * as all from "./lib/first.mjs";
const prefix = "second ";
function hoisted(): string { return prefix; }
export const second = <T,>(v: T): string => match(v, (f: () => string) => hoisted() + prefix + f() + first(v), rest => prefix + all.first(v));
console.log(first(() => "f"), all.first("s"));

// @filename: main.mts
import { second } from "./second.cjs";
console.log(second(() => "f"), second("s"));

// @filename: main.cts
import "./main.mjs";
import { second } from "./second.cjs";
console.log(second(() => "f"), second("s"));

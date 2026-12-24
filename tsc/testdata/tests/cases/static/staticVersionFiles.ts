// A file emits its own copy of the versions that it needs of a function from another file.

// @filename: format.ts
const quote = "'";
const quote_ = "\"";
export const __quote = "taken", __quote_ = "taken";
export const mark = (s: string): string => quote + s + quote;
export const show = <T>(v: T): string => match(v, (s: string) => mark(s), (f: () => string) => quote + f() + quote_, rest => "other");
export default function byDefault<T>(v: T): string { return match(v, (f: () => string) => f(), rest => "default"); }

// @filename: a.ts
import byDefault, { mark as show_1, show } from "./format.js";
import * as format from "./format.js";
const prefix = "> ";
const helper = <T>(v: T): string => match(v, (f: () => string) => prefix + f(), rest => prefix + "other");
const settled = <T>(v: T): T => v;
export const once = <T>(v: T): string => match(v, (s: string) => s, rest => "other");
export const nest = <T>(v: T, n: bigint): string => n === 0 ? format.show(v) : nest({ inner: v }, n - 1);
export function declared<T>(v: T, other: string = show(v)): string {
    const console = { prefix };
    return helper(settled(v)) + show_1("a") + format.mark("b") + other + console.prefix + byDefault(v);
}
export const log = <T>(v: T): void => { console.log(helper(v), new Error("e").message); };
type F = () => string;
const f: F = () => "f";
export const orF = <T>(v: T, b: boolean): T | F => b ? v : f;
const local = <T>(v: T): string => { const inner = <U>(w: U): string => match(w, (t: T) => prefix, rest => "rest"); return inner(v) + inner("s"); };
export { local as renamed, show as shown };
export default show;
console.log(helper("s"), helper(f));

// @filename: b.ts
import other, { once, nest, declared as d, log, orF, renamed, shown } from "./a.js";
import * as a from "./a.js";
export { shown } from "./a.js";
export * from "./a.js";
type F = () => string;
type G = () => double;
const f: F = () => "f";
const g: G = () => 1.5;
const prefix = "wrong", __prefix = "wrong", helper = "wrong", helper_1 = "wrong";
console.log(shown("s"), shown(f), shown(g), other(f), a.shown(f), a.default(1.5));
console.log(once("s"), a.once(1.5));
console.log(nest(f, 0), nest(f, 2), nest("s", 0));
console.log(d(f), d(g), d("s"));
log(f);
log(g);
const call = (v: F | G): string => match(v, (f: F) => `F ${f()}`, (g: G) => `G ${g()}`);
const flip = (v: G | F): string => match(v, (g: G) => `G ${g()}`, (f: F) => `F ${f()}`);
console.log(flip(orF(g, true)), flip(orF(g, false)), call(orF(f, false)), match(orF("s", true), (s: string) => s, f => f()));
console.log(renamed("s"), renamed(1.5));
const nested = <T>(v: T): string => shown(v);
const record = <T>(v: T): string => shown({ v });
const map = <T, U>(xs: T[], convert: (v: T) => U): U[] => match(xs, (e: []) => [], ([first, ...rest]: [T, ...T[]]) => [convert(first), ...map(rest, convert)]);
console.log(nested(f), nested(g), record(f), map([f], shown), map([g], a.shown));
console.log(prefix, __prefix, helper, helper_1);

// @filename: shadows.ts
// The copy of `log` still uses the global `console`.
import { log } from "./a.js";
const real = console;
export const print = (s: string): void => real.log(s);

// @filename: global.ts
import "./b.js";
import { log } from "./a.js";
import { print } from "./shadows.js";
const console = { log: (s: string): void => print("wrong " + s) };
log(() => "f");
console.log("local");

//// [tests/cases/static/staticVersionFiles.ts] ////

//// [a.ts]
export const show = <T>(v: T): string => match(v, (f: () => string) => f(), rest => "other");
export const once = <T>(v: T): string => match(v, (s: string) => s, rest => "other");
export function declared<T>(v: T): string { return show(v); }
export const unused = <T>(v: T): string => match(v, (f: () => string) => f(), rest => "other");
export default show;
console.log(show(() => "s"), show("s"), declared(1.5));

//// [b.ts]
import other, { show, once, declared as renamed } from "./a.js";
import * as a from "./a.js";
export { show } from "./a.js";
console.log(show("s"), renamed("s"), a.show("s"), other("s"));
console.log(once("s"), a.once(1.5));
const nested = <T>(v: T) => show(v);
const record = <T>(v: T) => show({ v });


//// [a.js]
export const show = (v) => ((f) => f())(v);
const show_1 = (v) => (rest => "other")(v);
export const once = (v) => typeof v === "string" ? ((s) => s)(v) : (rest => "other")(v);
export function declared(v) { return show_1(v); }
export const unused = () => { };
export default show;
console.log(show(() => "s"), show_1("s"), declared(1.5));
//// [b.js]
import other, { show, once, declared as renamed } from "./a.js";
import * as a from "./a.js";
export { show } from "./a.js";
console.log(show("s"), renamed("s"), a.show("s"), other("s"));
console.log(once("s"), a.once(1.5));
const nested = () => { };
const record = (v) => show({ v });
